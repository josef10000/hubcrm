import { createHash, timingSafeEqual } from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db } from '../_utils/firebase.js';
import { asaasRequest, safeErrorResponse } from '../_utils/asaas.js';
import { checkRateLimit } from '../_utils/authMiddleware.js';
import { generatePublicToken } from '../_utils/tokens.js';

const documentId = /^[A-Za-z0-9_-]{1,128}$/;
const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');

function safeUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

export async function withProductAccessToken<T extends { clientId?: string; paymentId?: string }>(
  orgId: string,
  result: T,
  hasConfiguration: boolean,
): Promise<T & { accessToken?: string }> {
  if (!hasConfiguration || !result.clientId || !result.paymentId) return result;
  const token = generatePublicToken();
  try {
    await db.collection('organizations').doc(orgId).collection('clients').doc(result.clientId).update({
      productAccessTokenHash: tokenHash(token),
      productAccessPaymentId: result.paymentId,
      productAccessExpiresAt: Date.now() + 7 * 86_400_000,
    });
    return { ...result, accessToken: token };
  } catch {
    // A completed payment must stay successful even if access needs manual recovery.
    console.error('[ProductAccess] Não foi possível preparar o acesso deste pedido.');
    return result;
  }
}

export async function productAccess(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  const { orgId, clientId, paymentId, token } = req.body || {};
  if (![orgId, clientId, paymentId].every(value => typeof value === 'string' && documentId.test(value)) ||
      typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    return res.status(400).json({ error: 'Dados de acesso inválidos.' });
  }
  const forwarded = req.headers?.['x-forwarded-for'];
  const ip = (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.socket?.remoteAddress) || 'unknown';
  if (!await checkRateLimit('product-access:' + ip)) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({ error: 'Muitas consultas. Aguarde um minuto antes de tentar novamente.' });
  }
  try {
    const org = db.collection('organizations').doc(orgId);
    const client = (await org.collection('clients').doc(clientId).get()).data();
    const actualHash = tokenHash(token);
    const expectedHash = client?.productAccessTokenHash;
    if (!client || typeof expectedHash !== 'string' || !/^[a-f0-9]{64}$/.test(expectedHash) ||
        !timingSafeEqual(Buffer.from(actualHash, 'hex'), Buffer.from(expectedHash, 'hex')) ||
        client?.productAccessPaymentId !== paymentId || !(client.productAccessExpiresAt > Date.now())) {
      return res.status(403).json({ error: 'Este acesso expirou ou não está autorizado.' });
    }
    const order = (await org.collection('orders').doc(paymentId).get()).data();
    if (!order || ['chargeback','refunded','returned'].includes(order.status) || order.clientId !== clientId || order.paymentId !== paymentId ||
        typeof order.offerId !== 'string' || !documentId.test(order.offerId)) {
      return res.status(403).json({ error: 'Pedido não autorizado.' });
    }
    const payment = await asaasRequest(`/payments/${encodeURIComponent(paymentId)}`, 'GET');
    if (payment.id !== paymentId || payment.customer !== client.asaasCustomerId || payment.deleted === true) {
      return res.status(403).json({ error: 'Pedido não autorizado.' });
    }
    if (!['RECEIVED', 'CONFIRMED', 'PAID'].includes(payment.status)) {
      return res.status(409).json({ error: 'Aguardando confirmação do pagamento.' });
    }
    const offer = (await org.collection('offers').doc(order.offerId).get()).data();
    const config = offer?.productConfig;
    if (!config || typeof config !== 'object') {
      return res.status(200).json({ status: 'manual', instructions: 'Entre em contato com o vendedor para receber o produto.' });
    }
    const directUrl = config.deliveryMethod === 'link' ? safeUrl(config.deliveryUrl) : '';
    return res.status(200).json({
      status: directUrl ? 'ready' : 'manual',
      method: config.deliveryMethod,
      url: directUrl,
      appUrl: safeUrl(config.appUrl),
      thankYouUrl: safeUrl(config.thankYouUrl),
      supportUrl: safeUrl(config.supportUrl),
      instructions: typeof config.instructions === 'string' ? config.instructions.slice(0, 10000) : '',

    });
  } catch (error) {
    return safeErrorResponse(res, error, 'Não foi possível consultar a entrega. Tente novamente.');
  }
}
