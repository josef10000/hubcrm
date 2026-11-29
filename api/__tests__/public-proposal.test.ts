import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockProposalGet, mockDoc, mockCollection } = vi.hoisted(() => ({
  mockProposalGet: vi.fn(),
  mockDoc: vi.fn(),
  mockCollection: vi.fn(),
}));

vi.mock('../_utils/firebase.js', () => ({ db: { collection: mockCollection } }));

import handler from '../_handlers/publicProposal';

function createResponse() {
  const response: any = {
    statusCode: 200,
    body: null,
    headers: {} as Record<string, string>,
    status(code: number) { response.statusCode = code; return response; },
    json(body: unknown) { response.body = body; return response; },
    setHeader(name: string, value: string) { response.headers[name] = value; },
  };
  return response;
}

describe('Public proposal projection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCollection.mockReturnValue({ doc: mockDoc });
    mockDoc.mockReturnValue({ get: mockProposalGet });
  });

  it('returns the proposal fields needed by the buyer and omits internal metadata', async () => {
    mockProposalGet.mockResolvedValue({
      exists: true,
      id: 'proposal-1',
      data: () => ({
        status: 'sent', title: 'Produto digital', leadName: 'Comprador', description: 'Resumo',
        orgId: 'org-private', leadId: 'lead-private', createdBy: 'owner-private',
        acceptanceMetadata: { ip: '192.0.2.10', userAgent: 'private' },
        checkoutUrl: 'https://pay.example/123',
        items: [{ id: 'item-1', name: 'Produto', price: 19.9, quantity: 1, isOptional: false, isSelected: true }],
      }),
    });

    const response = createResponse();
    await handler({ method: 'GET', query: { id: 'proposal-1' } } as any, response);

    expect(response.statusCode).toBe(200);
    expect(response.body.proposal).toMatchObject({ id: 'proposal-1', title: 'Produto digital', leadName: 'Comprador' });
    expect(response.body.proposal).not.toHaveProperty('orgId');
    expect(response.body.proposal).not.toHaveProperty('leadId');
    expect(response.body.proposal).not.toHaveProperty('createdBy');
    expect(response.body.proposal).not.toHaveProperty('acceptanceMetadata');
    expect(response.headers['Cache-Control']).toBe('no-store');
  });

  it('does not return drafts through the public route', async () => {
    mockProposalGet.mockResolvedValue({ exists: true, id: 'draft-1', data: () => ({ status: 'draft' }) });
    const response = createResponse();
    await handler({ method: 'GET', query: { id: 'draft-1' } } as any, response);
    expect(response.statusCode).toBe(404);
  });
});
