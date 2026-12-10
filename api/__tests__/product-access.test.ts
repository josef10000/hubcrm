import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';

const { records, updates, mockAsaas, rateLimit } = vi.hoisted(() => ({
  records: new Map<string, Record<string, unknown>>(),
  updates: vi.fn(),
  mockAsaas: vi.fn(),
  rateLimit: vi.fn(),
}));
vi.mock('../_utils/firebase.js', () => {
  const reference = (path: string): unknown => ({
    collection: (name: string) => reference(path + '/' + name),
    doc: (id: string) => reference(path + '/' + id),
    get: async () => ({ data: () => records.get(path) }),
    update: updates,
  });
  return { db: { collection: (name: string) => reference(name) } };
});
vi.mock('../_utils/authMiddleware.js', () => ({ checkRateLimit: rateLimit }));
vi.mock('../_utils/asaas.js', () => ({
  asaasRequest: mockAsaas,
  safeErrorResponse: (res: any) => res.status(500).json({ error: 'Falha temporária' }),
}));
import { productAccess, withProductAccessToken } from '../_checkout/productAccess.js';

const token = 'a'.repeat(64);
const org = 'organizations/org';
function response() {
  const res: any = { statusCode: 200, body: null, setHeader: vi.fn() };
  res.status = (code: number) => { res.statusCode = code; return res; };
  res.json = (body: unknown) => { res.body = body; return res; };
  return res;
}
const request = () => ({ body: { orgId: 'org', clientId: 'client', paymentId: 'pay_1', token } }) as any;

describe('protected product delivery', () => {
  beforeEach(() => {
    records.clear(); vi.clearAllMocks(); rateLimit.mockResolvedValue(true);
    records.set(org + '/clients/client', {
      asaasCustomerId: 'cus_1',
      productAccessTokenHash: createHash('sha256').update(token).digest('hex'),
      productAccessPaymentId: 'pay_1',
      productAccessExpiresAt: Date.now() + 60000,
    });
    records.set(org + '/orders/pay_1', { clientId: 'client', paymentId: 'pay_1', offerId: 'offer' });
    records.set(org + '/offers/offer', { productConfig: {
      deliveryMethod: 'link', deliveryUrl: 'https://example.com/private-product',
      instructions: 'Seu acesso', appUrl: 'javascript:alert(1)', integrationKey: 'private-key',
      materials: [{ title: 'Private source code', url: 'https://example.com/source' }],
    } });
    mockAsaas.mockResolvedValue({ id: 'pay_1', customer: 'cus_1', status: 'CONFIRMED' });
  });
  it('requires a valid buyer token before consulting the payment provider', async () => {
    const req = request(); req.body.token = 'b'.repeat(64);
    const res = response(); await productAccess(req, res);
    expect(res.statusCode).toBe(403); expect(mockAsaas).not.toHaveBeenCalled();
  });
  it('does not return delivery links for pending payment or a different customer', async () => {
    mockAsaas.mockResolvedValueOnce({ id: 'pay_1', customer: 'cus_1', status: 'PENDING' });
    const pending = response(); await productAccess(request(), pending);
    expect(pending.statusCode).toBe(409); expect(pending.body.url).toBeUndefined();
    mockAsaas.mockResolvedValueOnce({ id: 'pay_1', customer: 'cus_other', status: 'CONFIRMED' });
    const other = response(); await productAccess(request(), other);
    expect(other.statusCode).toBe(403); expect(other.body.url).toBeUndefined();
  });
  it('rejects a provider response for a different payment and applies the public rate limit', async () => {
    mockAsaas.mockResolvedValueOnce({ id: 'pay_other', customer: 'cus_1', status: 'CONFIRMED' });
    const mismatch = response(); await productAccess(request(), mismatch);
    expect(mismatch.statusCode).toBe(403);
    rateLimit.mockResolvedValueOnce(false);
    const limited = response(); await productAccess(request(), limited);
    expect(limited.statusCode).toBe(429); expect(limited.setHeader).toHaveBeenCalledWith('Retry-After', '60');
  });
  it('returns only buyer-facing data after verified payment', async () => {
    const res = response(); await productAccess(request(), res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toMatchObject({ status: 'ready', url: 'https://example.com/private-product', appUrl: '' });
    expect(res.body.integrationKey).toBeUndefined(); expect(res.body.materials).toBeUndefined();
  });
  it('keeps API and invitation provisioning pending for manual configuration', async () => {
    records.set(org + '/offers/offer', { productConfig: { deliveryMethod: 'api', deliveryUrl: 'https://example.com/private' } });
    const res = response(); await productAccess(request(), res);
    expect(res.body).toMatchObject({ status: 'manual', url: '' });
  });
  it('stores a token hash and expiry rather than the buyer token', async () => {
    updates.mockResolvedValue(undefined);
    const result = await withProductAccessToken('org', { clientId: 'client', paymentId: 'pay_1' }, true);
    expect(result.accessToken).toMatch(/^[a-f0-9]{64}$/);
    const payload = updates.mock.calls[0][0];
    expect(payload.productAccessTokenHash).toBe(createHash('sha256').update(result.accessToken!).digest('hex'));
    expect(JSON.stringify(payload)).not.toContain(result.accessToken);
  });
  it('rejects expired tokens and wrong order bindings', async () => {
    records.set(org + '/orders/pay_1', { clientId: 'other', paymentId: 'pay_1', offerId: 'offer' });
    const mismatch = response(); await productAccess(request(), mismatch);
    expect(mismatch.statusCode).toBe(403); expect(mockAsaas).not.toHaveBeenCalled();
    records.set(org + '/clients/client', { ...records.get(org + '/clients/client'), productAccessExpiresAt: Date.now() - 1 });
    const expired = response(); await productAccess(request(), expired);
    expect(expired.statusCode).toBe(403);
  });
});
