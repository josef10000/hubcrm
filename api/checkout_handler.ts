import type { VercelRequest, VercelResponse } from '@vercel/node';
import { productAccess } from './_checkout/productAccess.js';
import { db } from './_utils/firebase.js';
import { asaasRequest, AsaasApiError, safeErrorResponse } from './_utils/asaas.js';

type CheckoutAction = 'checkout_info' | 'checkout_pay' | 'checkout_pix' | 'checkout_boleto' | 'checkout_status' | 'product_access';

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function requestValue(req: VercelRequest, key: string): string | undefined {
  const value = req.method === 'POST' ? req.body?.[key] : req.query[key];
  return typeof value === 'string' ? value.trim() : undefined;
}

async function validateCheckoutAccess(req: VercelRequest) {
  const orgId = requestValue(req, 'orgId');
  const clientId = requestValue(req, 'clientId');
  const paymentId = requestValue(req, 'paymentId');
  const token = requestValue(req, 'token');

  if (!orgId || orgId.length > 128 || !clientId || clientId.length > 128 ||
      !paymentId || paymentId.length > 128 || !token || token.length < 32 || token.length > 256) {
    throw new AsaasApiError(400, 'Missing security parameters', 'Parâmetros de segurança ausentes');
  }

  const clientSnapshot = await db.collection('organizations').doc(orgId)
    .collection('clients').doc(clientId).get();
  if (!clientSnapshot.exists) {
    throw new AsaasApiError(404, 'Client not found in CRM', 'Cliente não cadastrado');
  }

  const clientData = clientSnapshot.data();
  if (!clientData?.publicToken || clientData.publicToken !== token) {
    throw new AsaasApiError(403, 'Invalid publicToken', 'Acesso não autorizado ou link expirado');
  }
  if (!clientData.asaasCustomerId) {
    throw new AsaasApiError(404, 'No Asaas customer ID', 'Cliente sem configuração financeira no Asaas');
  }

  let payment: any;
  if (paymentId === 'latest') {
    const pending = await asaasRequest(`/payments?customer=${encodeURIComponent(clientData.asaasCustomerId)}&status=PENDING&limit=1`, 'GET');
    payment = pending.data?.[0];

    if (!payment) {
      const overdue = await asaasRequest(`/payments?customer=${encodeURIComponent(clientData.asaasCustomerId)}&status=OVERDUE&limit=1`, 'GET');
      payment = overdue.data?.[0];
    }

    if (!payment) {
      const latest = await asaasRequest(`/payments?customer=${encodeURIComponent(clientData.asaasCustomerId)}&limit=1`, 'GET');
      payment = latest.data?.[0];
    }
  } else if (paymentId.startsWith('sub_')) {
    const subscriptionPayments = await asaasRequest(`/subscriptions/${encodeURIComponent(paymentId)}/payments`, 'GET');
    payment = subscriptionPayments.data?.find((item: any) => ['PENDING', 'OVERDUE'].includes(item.status))
      || subscriptionPayments.data?.[0];
  } else {
    payment = await asaasRequest(`/payments/${encodeURIComponent(paymentId)}`, 'GET');
  }

  if (!payment) {
    throw new AsaasApiError(404, 'Payment not found in Asaas', 'Fatura não encontrada');
  }
  if (payment.customer !== clientData.asaasCustomerId) {
    throw new AsaasApiError(403, 'Payment does not belong to this customer', 'Acesso não autorizado para esta fatura');
  }

  return { clientData, payment };
}

async function checkoutStatus(req: VercelRequest, res: VercelResponse) {
  const orgId = requestValue(req, 'orgId');
  const clientId = requestValue(req, 'clientId');
  const paymentId = requestValue(req, 'paymentId');
  const token = requestValue(req, 'token');
  const documentId = /^[A-Za-z0-9_-]{1,128}$/;
  if (!orgId || !documentId.test(orgId) || !clientId || !documentId.test(clientId) ||
      !paymentId || !documentId.test(paymentId) || !token || !/^[a-f0-9]{64}$/.test(token)) {
    return res.status(400).json({ error: 'Dados de confirmação inválidos' });
  }

  try {
    const client = (await db.collection('organizations').doc(orgId).collection('clients').doc(clientId).get()).data();
    if (!client || client.checkoutStatusToken !== token || client.checkoutPaymentId !== paymentId) {
      return res.status(403).json({ error: 'Acesso não autorizado para esta cobrança' });
    }
    const payment = await asaasRequest(`/payments/${encodeURIComponent(paymentId)}`, 'GET');
    if (payment.customer !== client.asaasCustomerId) {
      return res.status(403).json({ error: 'Acesso não autorizado para esta cobrança' });
    }
    return res.status(200).json({ status: payment.status });
  } catch (error) {
    return safeErrorResponse(res, error, 'Erro ao consultar confirmação do pagamento');
  }
}

async function checkoutInfo(req: VercelRequest, res: VercelResponse) {
  try {
    const { payment, clientData } = await validateCheckoutAccess(req);
    let allowedMethods = ['PIX', 'CREDIT_CARD', 'BOLETO'];
    if (['PIX', 'CREDIT_CARD', 'BOLETO'].includes(clientData.billingType)) {
      allowedMethods = [clientData.billingType];
    }

    return res.status(200).json({
      paymentId: payment.id,
      value: payment.value,
      dueDate: payment.dueDate,
      description: payment.description || 'Fatura Hub Central',
      billingType: payment.billingType,
      clientName: clientData.name,
      status: payment.status,
      allowedMethods,
    });
  } catch (error) {
    return safeErrorResponse(res, error, 'Erro ao carregar dados do checkout');
  }
}

async function checkoutPay(req: VercelRequest, res: VercelResponse) {
  try {
    const { payment } = await validateCheckoutAccess(req);
    if (['RECEIVED', 'CONFIRMED'].includes(payment.status)) {
      return res.status(400).json({ error: 'Esta fatura já está paga.' });
    }

    const { creditCard, creditCardHolderInfo } = req.body || {};
    if (!creditCard || !creditCardHolderInfo) {
      return res.status(400).json({ error: 'Dados do cartão de crédito obrigatórios.' });
    }

    const rawIp = req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || req.socket.remoteAddress || '127.0.0.1';
    const remoteIp = String(rawIp).split(',')[0].trim();
    const response = await asaasRequest(`/payments/${encodeURIComponent(payment.id)}/payWithCreditCard`, 'POST', {
      creditCard,
      creditCardHolderInfo,
      remoteIp,
    });

    return res.status(200).json({ success: true, status: response.status, paymentId: response.id });
  } catch (error) {
    return safeErrorResponse(res, error, 'Erro ao pagar com cartão de crédito');
  }
}

async function checkoutPix(req: VercelRequest, res: VercelResponse) {
  try {
    const { payment } = await validateCheckoutAccess(req);
    if (['RECEIVED', 'CONFIRMED'].includes(payment.status)) {
      return res.status(400).json({ error: 'Esta fatura já está paga.' });
    }
    const pix = await asaasRequest(`/payments/${encodeURIComponent(payment.id)}/pixQrCode`, 'GET');
    return res.status(200).json({ encodedImage: pix.encodedImage, payload: pix.payload, expirationDate: pix.expirationDate });
  } catch (error) {
    return safeErrorResponse(res, error, 'Erro ao obter Pix QR Code');
  }
}

async function checkoutBoleto(req: VercelRequest, res: VercelResponse) {
  try {
    const { payment } = await validateCheckoutAccess(req);
    if (['RECEIVED', 'CONFIRMED'].includes(payment.status)) {
      return res.status(400).json({ error: 'Esta fatura já está paga.' });
    }
    const boleto = await asaasRequest(`/payments/${encodeURIComponent(payment.id)}/identificationField`, 'GET');
    return res.status(200).json({
      identificationField: boleto.identificationField,
      nossoNumero: boleto.nossoNumero,
      barCode: boleto.barCode,
      bankSlipUrl: payment.bankSlipUrl || payment.invoiceUrl || '',
    });
  } catch (error) {
    return safeErrorResponse(res, error, 'Erro ao carregar boleto');
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') return res.status(204).end();

  const action = first(req.query.action) as CheckoutAction | undefined;
  if (req.method === 'GET') {
    if (action === 'checkout_info') return checkoutInfo(req, res);
    if (action === 'checkout_pix') return checkoutPix(req, res);
    if (action === 'checkout_boleto') return checkoutBoleto(req, res);
  }
  if (req.method === 'POST' && action === 'product_access') return productAccess(req, res);
  if (req.method === 'POST' && action === 'checkout_status') {
    res.setHeader('Cache-Control', 'no-store');
    return checkoutStatus(req, res);
  }
  if (req.method === 'POST' && action === 'checkout_pay') return checkoutPay(req, res);

  res.setHeader('Cache-Control', 'no-store');
  return res.status(410).json({ error: 'Ação de checkout não disponível.' });
}
