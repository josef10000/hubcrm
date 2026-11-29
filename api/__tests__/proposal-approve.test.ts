import type { VercelRequest, VercelResponse } from '@vercel/node';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { proposal, approval, lead, provider, transaction } = vi.hoisted(() => ({
  proposal: vi.fn(), approval: vi.fn(), lead: vi.fn(), provider: vi.fn(),
  transaction: vi.fn(),
}));
vi.mock('../_utils/firebase.js', () => {
  const ref = (read: () => unknown) => ({ get: async () => ({ exists: true, data: read }) });
  return {
    db: {
      collection(name: string) {
        if (name === 'proposals') return { doc: () => ref(proposal) };
        if (name === 'proposalApprovals') return { doc: () => ref(approval) };
        return { doc: () => ({ collection: () => ({ doc: () => ref(lead) }) }) };
      },
      runTransaction: transaction,
    },
  };
});
vi.mock('../_utils/asaas.js', () => ({ asaasRequest: provider }));
import handler from '../_handlers/approveProposal';

function request(selectedItems: string[] = []) {
  return {
    method: 'POST',
    headers: {},
    body: { proposalId: 'proposal-demo', selectedItems },
  } as unknown as VercelRequest;
}

function response() {
  const state = { status: 0, data: undefined as unknown };
  const res = {
    status(code: number) { state.status = code; return res; },
    json(data: unknown) { state.data = data; return res; },
  };
  return { state, res: res as unknown as VercelResponse };
}

describe('Public proposal approval', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    proposal.mockReturnValue({
      status: 'sent', orgId: 'org-a', leadId: 'lead-a', title: 'Oferta',
      items: [{ id: 'base', name: 'Base', price: 10.25, quantity: 2 }],
    });
    lead.mockReturnValue({ name: 'Buyer', email: 'buyer@example.test', cpfCnpj: '52998224725' });
    transaction.mockImplementation(async run => run({
      get: (ref: { get: () => Promise<unknown> }) => ref.get(),
      create: vi.fn(), set: vi.fn(), update: vi.fn(),
    }));
  });

  it('rejects expired and draft proposals before contacting the payment provider', async () => {
    proposal.mockReturnValueOnce({ status: 'sent', expiresAt: Date.now() - 1 })
      .mockReturnValueOnce({ status: 'draft' });
    for (let i = 0; i < 2; i++) {
      const { state, res } = response();
      await handler(request(), res);
      expect(state.status).toBe(404);
    }
    expect(provider).not.toHaveBeenCalled();
  });

  it('recovers the original reference after an ambiguous charge without posting another payment', async () => {
    approval.mockReturnValue({ selectionKey: '[]', totalAmount: 20.5 });
    provider.mockResolvedValue({
      data: [{ id: 'pay_demo', customer: 'cus_demo', value: 20.5, invoiceUrl: 'https://pay.example.test/demo' }],
    });
    const { state, res } = response();
    await handler(request(), res);
    expect(state.status).toBe(200);
    expect(state.data).toMatchObject({ checkoutUrl: 'https://pay.example.test/demo' });
    expect(provider).toHaveBeenCalledExactlyOnceWith('/payments?externalReference=hubproposal-proposal-demo&limit=2', 'GET');
  });

  it('reserves approval before opening a new provider charge for the stored price', async () => {
    provider.mockResolvedValueOnce({ data: [{ id: 'cus_demo' }] }).mockResolvedValueOnce({
      id: 'pay_demo', customer: 'cus_demo', value: 20.5, invoiceUrl: 'https://pay.example.test/demo',
    });
    const { state, res } = response();
    await handler(request(), res);
    expect(state.status).toBe(200);
    expect(provider).toHaveBeenNthCalledWith(2, '/payments', 'POST', expect.objectContaining({
      value: 20.5, externalReference: 'hubproposal-proposal-demo', customer: 'cus_demo',
    }));
    expect(transaction).toHaveBeenCalledTimes(2);
  });
});
