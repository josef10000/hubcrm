import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import syncPayments from '../_logic/asaas/sync-payments';

const mocks = vi.hoisted(() => ({
  provider: vi.fn(), verify: vi.fn(), load: vi.fn(), update: vi.fn(),
}));
vi.mock('../_utils/asaas.js', () => ({ asaasRequest: mocks.provider, AsaasApiError: class extends Error {} }));
vi.mock('../_utils/authMiddleware.js', () => ({ verifyHubOwner: mocks.verify }));
vi.mock('../_utils/firebase.js', () => {
  const node = { collection: () => node, doc: () => node, get: async () => ({ data: () => ({ orgId: 'org' }) }), getAll: mocks.load };
  return { db: node };
});

const invoice = { id: 'pay_1', customer: 'cus_1', dueDate: '2026-12-10', status: 'OVERDUE' };
const call = async (orgId = 'org') => {
  const res = { setHeader: vi.fn(), status: vi.fn().mockReturnThis(), end: vi.fn(), json: vi.fn() };
  await syncPayments({ method: 'POST', body: { orgId, ids: ['client'] } } as unknown as VercelRequest, res as unknown as VercelResponse);
  return res;
};

describe('Asaas CRM reconciliation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.verify.mockResolvedValue('owner');
    mocks.load.mockResolvedValue([{ id: 'client', ref: { update: mocks.update }, updateTime: 33,
      data: () => ({ asaasCustomerId: 'cus_1', currentPaymentId: 'pay_1' }) }]);
    mocks.provider.mockResolvedValue(invoice);
  });
  it('denies another organization before consulting the provider', async () => {
    expect((await call('other')).status).toHaveBeenCalledWith(403);
    expect(mocks.provider).not.toHaveBeenCalled();
  });
  it('reads the exact payment and protects concurrent webhook changes', async () => {
    const response = await call();
    expect(mocks.provider).toHaveBeenCalledWith('/payments/pay_1', 'GET');
    expect(mocks.update).toHaveBeenCalledWith({ paymentStatus: 'OVERDUE', status: 'Inadimplente', nextDueDate: invoice.dueDate }, { lastUpdateTime: 33 });
    expect(response.json).toHaveBeenCalledWith({ results: [{ id: 'client', status: 'updated' }] });
  });
  it('does not apply a charge for another customer', async () => {
    mocks.provider.mockResolvedValue({ ...invoice, customer: 'other' });
    expect((await call()).json).toHaveBeenCalledWith({ results: [{ id: 'client', status: 'review' }] });
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it('returns failure when Firestore rejects a concurrent update', async () => {
    mocks.update.mockRejectedValueOnce(new Error('conflict'));
    expect((await call()).json).toHaveBeenCalledWith({ results: [{ id: 'client', status: 'failed' }] });
  });
});
