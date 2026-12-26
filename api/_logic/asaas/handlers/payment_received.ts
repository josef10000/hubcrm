import { ledger40 } from '../ledger40.js';
import { emit20 } from '../../../_operations/events20.js';
import { db } from '../../../_utils/firebase.js';
import { sendPagamentoRecebidoEmail } from '../../../../src/services/emailService.js';
import { logEmailHistory } from '../../../_utils/emailLogger.js';
import type { WebhookPayment } from '../webhookPayload.js';
import { getBrazilStateRegion } from './brazilRegion.js';

export async function handlePaymentReceived(
  doc: FirebaseFirestore.QueryDocumentSnapshot,
  clientData: FirebaseFirestore.DocumentData,
  paymentData: WebhookPayment,
) {
  const updates: FirebaseFirestore.UpdateData<FirebaseFirestore.DocumentData> = {
    paymentStatus: 'RECEIVED',
    status: 'Ativo',
  };

  // --- ATUALIZAÇÃO DO ARRAY PLANS ---
  if (Array.isArray(clientData.plans) && clientData.plans.length > 0) {
    const planId = paymentData.subscription || paymentData.id;
    const planIndex = clientData.plans.findIndex(
      (p: any) => p.id === planId || p.asaasSubscriptionId === planId || p.asaasPaymentId === planId,
    );

    if (planIndex !== -1) {
      const updatedPlans = [...clientData.plans];
      updatedPlans[planIndex].status = 'Ativo';
      if (paymentData.dueDate) updatedPlans[planIndex].nextDueDate = paymentData.dueDate;
      updates.plans = updatedPlans;
    }
  }

  // Se for uma assinatura, podemos tentar prever a próxima data de vencimento
  // O Asaas costuma enviar o dueDate da fatura paga.
  if (paymentData.dueDate && clientData.billingCycle) {
    const lastDate = new Date(paymentData.dueDate);
    if (clientData.billingCycle === 'YEARLY') {
      lastDate.setFullYear(lastDate.getFullYear() + 1);
    } else {
      lastDate.setMonth(lastDate.getMonth() + 1);
    }
    updates.nextDueDate = lastDate.toISOString().split('T')[0];
  }

  // --- REGISTRO DE TRANSAÇÃO FINANCEIRA ---
  const orgId = doc.ref.parent.parent?.id;
  if (orgId) {
    const transactionId = `asaas_${paymentData.id}`;
    const amount = paymentData.value ?? 0;
    const netAmount = paymentData.netValue ?? amount;
    const gatewayFee = Number((amount - netAmount).toFixed(2));
    const pDesc = paymentData.description || 'Fatura Hub Symples';
    const updatedAt = Date.now();
    const paidOn = paymentData.paymentDate || paymentData.confirmedDate;
    const paidAt = paidOn ? Date.parse(`${paidOn}T12:00:00-03:00`) : updatedAt;
    const region = getBrazilStateRegion(clientData.estado);

    const order = db.collection(`organizations/${orgId}/orders`).doc(paymentData.id);
    const accepted = await db.runTransaction(async (t) => {
      const prior = await t.get(order);
      if (prior.get('refundCents') || ['refunded', 'returned', 'chargeback'].includes(prior.get('status')))
        return false;
      if (prior.exists && prior.get('clientId') && prior.get('clientId') !== doc.id)
        throw Error('Pedido divergente');
      if (prior.get('status') === 'paid' && prior.get('ledger40')) {
        if (prior.get('amount') !== amount) throw Error('Valor divergente');
        if (paymentData.netValue != null)
          t.update(db.collection(`organizations/${orgId}/transactions`).doc(transactionId), {
            netAmount,
            gatewayFee,
          });
        return false;
      }
      const recorded =
        prior.get('ledger40') ||
        ledger40(t, doc.ref.parent.parent!, clientData.offerId, paidAt, Math.round(amount * 100), 0, 1);
      t.update(doc.ref, updates);
      t.set(db.collection(`organizations/${orgId}/transactions`).doc(transactionId), {
        id: transactionId,
        description: pDesc || `Pagamento Asaas - ${clientData.name}`,
        amount,
        netAmount,
        gatewayFee,
        date: paidAt,
        paymentDate: paidAt,
        type: 'INCOME',
        status: 'PAID',
        clientId: doc.id,
        paymentId: paymentData.id,
        offerId: clientData.offerId || '',
        attribution: clientData.attribution || {},
        categoryName: paymentData.subscription ? 'Assinatura' : 'Venda de produto',
      });

      t.set(
        order,
        {
          id: String(paymentData.id),
          paymentId: paymentData.id,
          clientId: doc.id,
          offerId: clientData.offerId || '',
          productName: clientData.plan || 'Produto digital',
          amount,
          ledger40: recorded,
          currency: 'BRL',
          status: 'paid',
          paidAt,
          updatedAt,
          ...(region ? { regionName: region.name, regionLat: region.lat, regionLon: region.lon } : {}),
          attribution: clientData.attribution || {},
        },
        { merge: true },
      );
      return true;
    });
    if (!accepted) return;
    const attribution = clientData.attribution || {};
    await emit20(orgId, {
      id: transactionId,
      type: 'payment_confirmed',
      source: 'asaas',
      occurredAt: paidAt,
      correlation:
        attribution.journeySiteId && attribution.sessionId
          ? JSON.stringify([attribution.journeySiteId, attribution.sessionId])
          : transactionId,
      product: clientData.offerId,
      channel: attribution.utmSource || attribution.source,
      campaign: attribution.utmCampaign || attribution.campaign,
      amountCents: Math.round(amount * 100),
      currency: 'BRL',
    });
  }

  // --- ENVIO DE E-MAIL ---
  const pValue = paymentData.value || 0;
  const pDate = (
    paymentData.paymentDate ||
    paymentData.confirmedDate ||
    new Date().toISOString().split('T')[0]
  )
    .split('-')
    .reverse()
    .join('/');
  const pDesc = paymentData.description || 'Fatura Hub Symples';

  await sendPagamentoRecebidoEmail(clientData.email, clientData.name || 'Cliente', pValue, pDate, pDesc)
    .then(async () => {
      const orgId = doc.ref.parent.parent?.id;
      if (orgId)
        await logEmailHistory(orgId, doc.id, {
          type: 'RECEIPT',
          status: 'sent',
          sentAt: Date.now(),
          recipient: clientData.email,
          subject: 'Pagamento Recebido - Hub Central',
        });
    })
    .catch((e) => console.error('Erro e-mail recebimento:', e));
}
