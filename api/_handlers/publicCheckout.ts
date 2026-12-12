import { withProductAccessToken } from '../_checkout/productAccess.js';
import { keyOf } from '../_growth/journeyKeys.js';
import { createHash, randomUUID } from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db } from '../_utils/firebase.js';
import { AsaasApiError, asaasRequest } from '../_utils/asaas.js';
import { sendFaturaEmitidaEmail } from '../../src/services/emailService.js';
import { generatePublicToken } from '../_utils/tokens.js';

type CheckoutAttempt = {
  fingerprint: string;
  preparationId?: string | null;
  preparingUntil?: number;
  reference?: string;
  offer: FirebaseFirestore.DocumentData;
  attribution: Record<string, string>;
  createdAt: number;
  clientId: string;
  paymentId?: string;
  subscriptionId?: string;
  checkoutUrl?: string;
  customerId?: string;
  cardRejected?: boolean;
  result?: FirebaseFirestore.DocumentData;
};

const sellsAtCheckout = (offer: FirebaseFirestore.DocumentData) =>
  offer.active === true && ['CHECKOUT', 'BOTH'].includes(offer.displayContext);

const paid = (status: unknown) => ['RECEIVED', 'CONFIRMED', 'PAID'].includes(String(status).toUpperCase());
const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const review = (res: VercelResponse, isCard: boolean) => res.status(503).json(isCard ? {
  code: 'CARD_REVIEW',
  error: 'Ainda não foi possível confirmar o cartão. Verifique este mesmo pagamento antes de pagar de outra forma.',
} : {
  code: 'PAYMENT_REVIEW',
  error: 'Cobrança em verificação. Consulte a mesma tentativa antes de pagar novamente.',
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  res.setHeader('Cache-Control', 'no-store');
  const billingType = req.body?.paymentMethod;
  const isCard = billingType === 'CREDIT_CARD';
  const preparationId = randomUUID();
  let preparing: FirebaseFirestore.DocumentReference | undefined;
  try {
    const { orgId, clientData, briefingAnswers, selectedBumpIds } = req.body ?? {};

    if (typeof orgId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(orgId)) {
      return res.status(400).json({ error: 'ID da organização inválido' });
    }
    if (!clientData || typeof clientData.email !== 'string' || !clientData.email.trim() ||
        typeof clientData.offerId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(clientData.offerId)) {
      return res.status(400).json({ error: 'Dados do cliente incompletos' });
    }

    const rawAttribution = req.body.attribution && typeof req.body.attribution === 'object' ? req.body.attribution : {};
    const attribution = Object.fromEntries(['utmSource', 'utmMedium', 'utmCampaign', 'utmContent', 'utmTerm', 'fbclid', 'gclid', 'referrer', 'landingPage', 'visitorId', 'sessionId', 'journeySiteId'].map(key => {
      const value = rawAttribution[key];
      return [key, typeof value === 'string' ? value.trim().slice(0, key === 'referrer' || key === 'landingPage' ? 500 : 180) : ''];
    }));

    if ([clientData.name, clientData.email, clientData.whatsapp, clientData.cpfCnpj]
      .some(value => typeof value !== 'string' || !value.trim())) {
      return res.status(400).json({ error: 'Preencha todos os dados pessoais obrigatórios.' });
    }

    const { attemptId } = req.body;
    if (!['PIX', 'BOLETO', 'CREDIT_CARD'].includes(billingType) || typeof attemptId !== 'string' || !uuidV4.test(attemptId)) {
      return res.status(400).json({ error: 'Atualize a página antes de pagar.' });
    }

    const orgRef = db.collection('organizations').doc(orgId);
    // Admin-only document. Never persist card number, expiry date or security code.
    // Keep the existing collection and card fingerprints so in-flight cards remain recoverable.
    const attemptRef = orgRef.collection('cardCheckoutAttempts').doc(attemptId);
    const cleanCpfCnpj = typeof clientData.cpfCnpj === 'string' ? clientData.cpfCnpj.replace(/\D/g, '') : '';
    const fingerprint = createHash('sha256').update(JSON.stringify([
      ...(isCard ? [] : [billingType]),
      clientData.offerId, String(clientData.email).trim().toLowerCase(),
      cleanCpfCnpj, clientData.billingCycle === 'YEARLY' ? 'YEARLY' : 'MONTHLY',
      Array.isArray(selectedBumpIds) ? [...new Set(selectedBumpIds.filter(id => typeof id === 'string'))].sort() : [],
    ])).digest('hex');
    const offerRef = orgRef.collection('offers').doc(clientData.offerId);
    const clients = orgRef.collection('clients');
    const attempt = await db.runTransaction(async tx => {
      const existing = (await tx.get(attemptRef)).data() as CheckoutAttempt | undefined;
      if (existing) {
        if (existing.fingerprint !== fingerprint) return { conflict: true } as const;
        if (existing.result) return { result: existing.result } as const;
        if (existing.preparationId) {
          if ((existing.preparingUntil ?? 0) > Date.now()) return { busy: true } as const;
          if (isCard && !req.body.creditCard) return { missing: true } as const;
          tx.update(attemptRef, { preparationId, preparingUntil: Date.now() + 90_000 });
          return { state: existing, owner: true, retryCard: false } as const;
        }
        const retryCard = isCard && existing.cardRejected === true && Boolean(req.body.creditCard);
        if (retryCard) tx.update(attemptRef, { cardRejected: false });
        return { state: existing, owner: false, retryCard } as const;
      }
      // A status-only request with no matching attempt must not start a charge.
      if (isCard && !req.body.creditCard) return { missing: true } as const;
      const offer = (await tx.get(offerRef)).data();
      if (!offer) return { notFound: true } as const;
      if (!sellsAtCheckout(offer)) return { inactive: true } as const;
      const state: CheckoutAttempt = {
        fingerprint, preparationId, preparingUntil: Date.now() + 90_000,
        reference: 'hubcheckout-' + keyOf(orgId, attemptId),
        offer: {
          id: offerRef.id, active: true, name: offer.name || 'Produto digital',
          type: offer.type || 'SINGLE', price: offer.price || 0, setupPrice: offer.setupPrice || 0,
          orderBumps: offer.orderBumps || [],
          ...(offer.productConfig && { productConfig: offer.productConfig }),
        },
        attribution, createdAt: Date.now(), clientId: clients.doc().id,
      };
      tx.create(attemptRef, state);
      return { state, owner: true, retryCard: false } as const;
    });

    if ('busy' in attempt) return review(res, isCard);
    if ('conflict' in attempt) {
      return res.status(409).json({
        code: isCard ? 'CARD_REVIEW' : 'PAYMENT_REVIEW',
        error: 'Use os mesmos dados e itens da tentativa original para verificar o pagamento.',
      });
    }
    if ('result' in attempt && attempt.result) {
      const existingOffer = (await offerRef.get()).data();
      return res.status(200).json(await withProductAccessToken(orgId, attempt.result, Boolean(existingOffer?.productConfig)));
    }
    if ('missing' in attempt) return res.status(404).json({
      code: 'CARD_NOT_STARTED', error: 'Não encontramos uma tentativa anterior. Confira o cartão antes de enviar.',
    });
    if ('inactive' in attempt) return res.status(400).json({ error: 'Esta oferta não está mais disponível' });
    if (!('state' in attempt) || !attempt.state) return res.status(404).json({ error: 'Oferta não encontrada ou inativa' });
    const state = attempt.state;
    const offer = state.offer;
    let asaasCustomer: { id: string } | undefined;
    const resuming = !attempt.owner;
    const recoveryReference = state.reference || `hubcheckout-${attemptId}`;

    // 3. Calculate Final Price com Order Bumps
    let bumpsTotal = 0;
    const selectedBumpNames: string[] = [];

    if (Array.isArray(selectedBumpIds) && selectedBumpIds.length > 0 && Array.isArray(offer.orderBumps)) {
      offer.orderBumps.forEach((b: any) => {
        if (selectedBumpIds.includes(b.id) && b.active !== false) {
          bumpsTotal += (b.price || 0);
          selectedBumpNames.push(b.title || 'Bump Extra');
        }
      });
    }

    const configuredInterval = offer.productConfig?.billingInterval;
    const hasFixedInterval = configuredInterval === 'monthly' || configuredInterval === 'yearly';
    const isYearly = !hasFixedInterval && clientData.billingCycle === 'YEARLY' && offer.type === 'SUBSCRIPTION';
    let value = (offer.price || 0) + bumpsTotal;
    const cycle = configuredInterval === 'yearly' ? 'YEARLY' : 'MONTHLY';

    if (isYearly) {
      value = (offer.price * 12 * 0.85) + bumpsTotal;
    }

    const setupPrice = offer.setupPrice || 0;
    const total = (offer.type === 'SUBSCRIPTION' && !isYearly) ? value : (value + setupPrice);
    const bumpsDescriptionText = selectedBumpNames.length > 0 ? ` (Bumps inclusos: ${selectedBumpNames.join(', ')})` : '';

    // 4. Create Charge in Asaas
    let checkoutUrl = '';
    let currentPaymentId = '';
    let currentSubscriptionId = '';
    let pixData: any = null;
    let boletoData: any = null;
    let paymentStatusResult = 'PENDING';

    const dueDate = new Date((state?.createdAt ?? Date.now()) + 86400000).toISOString().split('T')[0];

    if (resuming) {
      currentPaymentId = state?.paymentId || '';
      currentSubscriptionId = state?.subscriptionId || '';
      if (currentPaymentId) {
        const payment = await asaasRequest(`/payments/${currentPaymentId}`, 'GET');
        checkoutUrl = payment.invoiceUrl || state?.checkoutUrl || '';
        paymentStatusResult = payment.status || 'PENDING';
        asaasCustomer = { id: state?.customerId || payment.customer };
      } else if (offer.type === 'SUBSCRIPTION' && !isYearly) {
        const subscriptions = currentSubscriptionId ? null : await asaasRequest(
          `/subscriptions?externalReference=${recoveryReference}`, 'GET'
        );
        if (!currentSubscriptionId && subscriptions?.data?.length === 1) {
          currentSubscriptionId = subscriptions.data[0].id;
        }
        if (!currentSubscriptionId) return review(res, isCard);
        const payments = await asaasRequest(`/subscriptions/${currentSubscriptionId}/payments`, 'GET');
        // Without a saved ID, accept only an unambiguous first payment.
        if (payments.data?.length !== 1) return review(res, isCard);
        const payment = payments.data[0];
        currentPaymentId = payment.id;
        checkoutUrl = payment.invoiceUrl || '';
        paymentStatusResult = payment.status || 'PENDING';
        asaasCustomer = { id: state?.customerId || payment.customer };
      } else {
        const payments = await asaasRequest(`/payments?externalReference=${recoveryReference}`, 'GET');
        if (payments.data?.length !== 1) return review(res, isCard);
        const payment = payments.data[0];
        currentPaymentId = payment.id;
        checkoutUrl = payment.invoiceUrl || '';
        paymentStatusResult = payment.status || 'PENDING';
        asaasCustomer = { id: state?.customerId || payment.customer };
      }
    } else {
      preparing = attemptRef;
      if (cleanCpfCnpj && (cleanCpfCnpj.length === 11 || cleanCpfCnpj.length === 14)) {
        const existing = await asaasRequest(`/customers?cpfCnpj=${cleanCpfCnpj}`, "GET");
        if (existing.data && existing.data.length > 0) {
          asaasCustomer = existing.data[0];
        }
      }

      if (!asaasCustomer) {
        asaasCustomer = await asaasRequest("/customers", "POST", {
          name: clientData.name,
          email: clientData.email,
          mobilePhone: clientData.whatsapp ? clientData.whatsapp.replace(/\D/g, '') : undefined,
          cpfCnpj: cleanCpfCnpj || undefined,
          observations: `Lead vindo do Checkout Público. CRM Org: ${orgId}`
        });
      }

      if (!asaasCustomer?.id) throw new Error('Customer unavailable');
      const preparedCustomerId = asaasCustomer.id;
      // Fence concurrent workers before the first money-moving request. After this point
      // a retry can only look up the provider reference, never create another payment.
      const mayCharge = await db.runTransaction(async tx => {
        const claim = (await tx.get(attemptRef)).data();
        if (claim?.preparationId !== preparationId) return false;
        tx.update(attemptRef, { preparationId: null, customerId: preparedCustomerId });
        return true;
      });
      preparing = undefined;
      if (!mayCharge) return review(res, isCard);

      // Products with a configured interval recur on that interval; legacy annual prepayment stays supported.
      if (offer.type === 'SUBSCRIPTION' && !isYearly) {
        const subscription = await asaasRequest("/subscriptions", "POST", {
          customer: asaasCustomer.id,
          billingType: billingType,
          externalReference: recoveryReference,
          value: value,
          nextDueDate: dueDate,
          cycle: cycle,
          description: `Assinatura: ${offer.name}${bumpsDescriptionText}`,
          observations: `Referência: ${offer.id}`
        });
        currentSubscriptionId = subscription.id || '';
        if (currentSubscriptionId) {
          await attemptRef.update({ subscriptionId: currentSubscriptionId, customerId: asaasCustomer.id });
        }

        const payments = await asaasRequest(`/subscriptions/${subscription.id}/payments`, "GET");
        if (payments.data && payments.data.length > 0) {
          checkoutUrl = payments.data[0].invoiceUrl || '';
          currentPaymentId = payments.data[0].id;
          paymentStatusResult = payments.data[0].status || 'PENDING';
        } else {
          checkoutUrl = subscription.paymentLink || '';
        }
      } else {
        // Single Payment OR Yearly One-Time Payment
        const payment = await asaasRequest("/payments", "POST", {
          customer: asaasCustomer.id,
          billingType: billingType,
          externalReference: recoveryReference,
          value: total,
          dueDate,
          description: isYearly ? `Plano Anual: ${offer.name}${bumpsDescriptionText}` : `Compra: ${offer.name}${bumpsDescriptionText}`,
          observations: isYearly ? `Pagamento Único Anual com 15% de desconto. CRM Org: ${orgId}` : `Checkout Público`
        });
        checkoutUrl = payment.invoiceUrl || '';
        currentPaymentId = payment.id;
        paymentStatusResult = payment.status || 'PENDING';
      }
    }

    if (!currentPaymentId || !asaasCustomer?.id) return review(res, isCard);
    if (!resuming || !state.paymentId) {
      await attemptRef.update({
        paymentId: currentPaymentId, subscriptionId: currentSubscriptionId,
        checkoutUrl, customerId: asaasCustomer.id,
      });
    }

    // 4.1 Processar PIX se selecionado
    if (billingType === 'PIX' && currentPaymentId) {
      try {
        const pixRes = await asaasRequest(`/payments/${currentPaymentId}/pixQrCode`, "GET");
        if (pixRes && pixRes.encodedImage && pixRes.payload) {
          pixData = {
            encodedImage: pixRes.encodedImage,
            payload: pixRes.payload,
            expirationDate: pixRes.expirationDate ?? null
          };
        }
      } catch (pixErr) {
        console.error('[PublicCheckout] Erro ao obter PIX QR Code:', pixErr);
      }
    }

    // 4.2 Processar CARTÃO DE CRÉDITO se dados informados
    if (isCard && !paid(paymentStatusResult)) {
      // Rechecking an ambiguous payment is read-only; a definite rejection can
      // allow another explicit submission against this same provider charge.
      if ((resuming && !(attempt && 'retryCard' in attempt && attempt.retryCard))
        || !['PENDING', 'OVERDUE'].includes(paymentStatusResult)) {
        if (state?.cardRejected && !req.body.creditCard) {
          return res.status(422).json({ code: 'CARD_REJECTED', error: 'Cartão recusado. Confira os dados do cartão.' });
        }
        return review(res, isCard);
      }
      try {
        const cardRes = await asaasRequest(`/payments/${currentPaymentId}/payWithCreditCard`, "POST", {
          creditCard: req.body.creditCard,
          creditCardHolderInfo: {
            name: clientData.name,
            email: clientData.email,
            cpfCnpj: cleanCpfCnpj,
            mobilePhone: clientData.whatsapp ? clientData.whatsapp.replace(/\D/g, '') : undefined,
            postalCode: req.body.creditCard.postalCode || '00000000',
            addressNumber: req.body.creditCard.addressNumber || '0'
          }
        });
        if (cardRes && cardRes.status) {
          paymentStatusResult = cardRes.status;
        }
      } catch (cardErr) {
        if (cardErr instanceof AsaasApiError && cardErr.status === 400) {
          const current = await asaasRequest(`/payments/${currentPaymentId}`, 'GET');
          if (paid(current.status)) {
            paymentStatusResult = current.status;
          } else if (['PENDING', 'OVERDUE'].includes(current.status)) {
            await attemptRef.update({ cardRejected: true });
            return res.status(422).json({
              code: 'CARD_REJECTED', error: 'Cartão recusado. Confira os dados e tente novamente.',
            });
          }
        }
        if (!paid(paymentStatusResult)) return review(res, isCard);
      }
      if (!paid(paymentStatusResult)) return review(res, isCard);
    }

    // 4.3 Processar BOLETO se selecionado
    if (billingType === 'BOLETO' && currentPaymentId) {
      try {
        const boletoRes = await asaasRequest(`/payments/${currentPaymentId}/identificationField`, "GET");
        if (boletoRes && boletoRes.identificationField) {
          boletoData = {
            identificationField: boletoRes.identificationField,
            barCode: boletoRes.barCode ?? null,
            bankSlipUrl: checkoutUrl
          };
        }
      } catch (bolErr) {
        console.error('[PublicCheckout] Erro ao obter linha digitável do boleto:', bolErr);
      }
    }

    // 5. Register Lead in CRM
    const clientRef = clients.doc(state.clientId);
    const annualNote = isYearly ? "\n[OBS: Plano Anual - Validade: 12 meses (Renovação Manual)]" : "";

    const isSingleSale = offer.type === 'SINGLE';

    const statusToken = currentPaymentId && !paid(paymentStatusResult) ? generatePublicToken() : null;
    const clientRecord = {
      id: clientRef.id,
      name: clientData.name,
      email: clientData.email,
      whatsapp: clientData.whatsapp,
      asaasCustomerId: asaasCustomer.id,
      publicToken: generatePublicToken(),
      ...(statusToken && { checkoutStatusToken: statusToken, checkoutPaymentId: currentPaymentId }),
      status: isSingleSale ? 'Ativo' : 'Em Desenvolvimento',
      paymentStatus: paymentStatusResult,
      plan: offer.name + (isYearly ? ' (Anual)' : ''),
      offerId: clientData.offerId,
      isAvulso: isSingleSale,
      productType: 'digital_product',
      onboardingAnswers: briefingAnswers || {},
      contracts: req.body.contract?.accepted ? [{
        id: `signed_${Date.now()}`,
        type: 'text',
        content: req.body.contract.content || "",
        status: 'signed',
        createdAt: Date.now(),
        signedAt: Date.now(),
        signatureName: req.body.contract.signatureName
      }] : [],
      notes: "Venda digital via checkout próprio" +
             (selectedBumpNames.length > 0 ? `\n[ORDER BUMPS ADQUIRIDOS: ${selectedBumpNames.join(', ')}]` : "") +
             annualNote,
      onboardingCompleted: true,
      createdAt: Date.now(),
      lastUpdate: Date.now(),
      convertedVia: 'Pagamento Transparente',
      attribution: state?.attribution ?? attribution,
      billingCycle: hasFixedInterval ? cycle : clientData.billingCycle || 'MONTHLY',
      invoiceUrl: checkoutUrl,
      currentPaymentId: currentPaymentId || '',
      currentSubscriptionId,
      nextDueDate: dueDate
    };

    const orderId = currentPaymentId || clientRef.id;
    const orderRef = orgRef.collection('orders').doc(orderId);
    const orderStatus = paid(paymentStatusResult) ? 'paid' : 'pending';
    const orderRecord = {
      id: orderId,
      paymentId: currentPaymentId || '',
      clientId: clientRef.id,
      clientName: clientData.name,
      clientEmail: clientData.email,
      offerId: offer.id || clientData.offerId,
      productName: offer.name,
      amount: total,
      currency: 'BRL',
      status: orderStatus,
      paidAt: paid(orderStatus) ? Date.now() : null,
      fulfillmentStatus: 'needs_review',
      paymentMethod: billingType,
      bumpNames: selectedBumpNames,
      attribution: state?.attribution ?? attribution,
      createdAt: state?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
    };
    const result = {
      success: true,
      checkoutUrl,
      paymentId: currentPaymentId,
      clientId: clientRef.id,
      statusToken,
      amount: total,
      pixData,
      boletoData,
      paymentStatus: paymentStatusResult,
    };

    const journeyJob = state.attribution.visitorId && /^[A-Za-z0-9_-]{1,128}$/.test(state.attribution.journeySiteId)
      ? db.collection('checkoutJourneyJobs').doc(keyOf(orgId, orderId)) : null;
    const previous = await db.runTransaction(async tx => {
      const existing = (await tx.get(attemptRef)).data();
      if (existing?.result) return existing.result;
      const existingOrder = (await tx.get(orderRef)).data();
      if (existingOrder?.clientId && existingOrder.clientId !== clientRef.id) throw new Error('Order already associated');
      tx.create(clientRef, clientRecord);
      tx.set(orderRef, {
        ...orderRecord,
        ...(existingOrder?.status === 'paid' && { status: 'paid', paidAt: existingOrder.paidAt ?? Date.now() }),
        fulfillmentStatus: existingOrder?.fulfillmentStatus ?? orderRecord.fulfillmentStatus,
      }, { merge: true });
      tx.update(attemptRef, { result, completedAt: Date.now() });
      if (journeyJob) tx.create(journeyJob, { orgId, orderId, nextAt: Date.now() + 60_000, retries: 0 });
      return null;
    });
    if (previous) return res.status(200).json(await withProductAccessToken(orgId, previous, Boolean(offer.productConfig)));

    if (journeyJob) {
      try {
        const { bindCheckoutJourney } = await import('../_growth/checkoutJourney.js');
        await bindCheckoutJourney(orgId, clientRef.id, orderId, state.attribution, journeyJob);
      } catch { console.warn('[Checkout] Journey association queued.'); }
    }

    // 6. Send Email Automation
    try {
      const vencimento = dueDate.split('-').reverse().join('/');
      await sendFaturaEmitidaEmail(
        clientData.email,
        clientData.name,
        total,
        vencimento,
        checkoutUrl,
        `Plano ${offer.name}`,
        `Sua fatura está pronta - ${offer.name}`
      );

      if (currentPaymentId) {
        const eventKey = `PAYMENT_CREATED_${currentPaymentId}`;
        await clientRef.update({
          sentEvents: [eventKey],
          welcomeEmailSent: true
        });
      }
    } catch (emailErr) {
      console.error('[PublicCheckout] Email Automation Error:', emailErr);
    }

    return res.status(200).json(await withProductAccessToken(orgId, result, Boolean(offer.productConfig)));
  } catch {
    if (preparing) {
      const ref = preparing;
      // The provider charge was never submitted. A retry may safely resume preparation.
      await db.runTransaction(async tx => {
        if ((await tx.get(ref)).data()?.preparationId === preparationId) tx.update(ref, { preparingUntil: 0 });
      }).catch(() => undefined);
    }
    console.error('[PublicCheckout] Não foi possível concluir a tentativa.');
    return review(res, isCard);
  }
}
