import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockSettingsGet, mockOffersGet, mockCollection } = vi.hoisted(() => ({
  mockSettingsGet: vi.fn(),
  mockOffersGet: vi.fn(),
  mockCollection: vi.fn(),
}));

vi.mock('../_utils/firebase.js', () => ({
  db: { collection: mockCollection },
}));

import handler from '../_handlers/publicCheckoutMetadata';

function createResponse() {
  const response: any = {
    statusCode: 200,
    body: null,
    headers: {} as Record<string, string>,
    status(code: number) { response.statusCode = code; return response; },
    json(body: unknown) { response.body = body; return response; },
    end() { return response; },
    setHeader(name: string, value: string) { response.headers[name] = value; },
  };
  return response;
}

describe('Public checkout metadata', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCollection.mockReturnValue({
      doc: vi.fn(() => ({
        collection: vi.fn((name: string) => name === 'settings'
          ? { doc: vi.fn(() => ({ get: mockSettingsGet })) }
          : { where: vi.fn(() => ({ get: mockOffersGet })) },
        ),
      })),
    });
  });

  it('returns only public checkout fields and excludes internal or inactive offers', async () => {
    mockSettingsGet.mockResolvedValue({
      exists: true,
      data: () => ({ companyName: 'Empresa', checkoutTitle: 'Oferta', asaasApiKey: 'secret', internalNotes: 'privado' }),
    });
    mockOffersGet.mockResolvedValue({ docs: [
      { id: 'checkout', data: () => ({
        name: 'Produto', type: 'SINGLE', price: 49.9, active: true, displayContext: 'CHECKOUT',
        commissionValue: 18, icpId: 'internal-icp', customContractText: 'contrato interno',
        orderBumps: [{ id: 'bump-1', title: 'Extra', description: 'Complemento', price: 9, active: true }],
      }) },
      { id: 'internal', data: () => ({ name: 'Interno', active: true, displayContext: 'INTERNAL', price: 10 }) },
    ] });

    const response = createResponse();
    await handler({ method: 'GET', query: { orgId: 'org-1' } } as any, response);

    expect(response.statusCode).toBe(200);
    expect(response.body.settings).toEqual({
      companyName: 'Empresa', logoUrl: '', checkoutTitle: 'Oferta', checkoutDescription: '',
    });
    expect(response.body.offers).toHaveLength(1);
    expect(response.body.offers[0]).toMatchObject({ id: 'checkout', name: 'Produto', orderBumps: [{ id: 'bump-1', title: 'Extra' }] });
    expect(response.body.offers[0]).not.toHaveProperty('commissionValue');
    expect(response.body.offers[0]).not.toHaveProperty('icpId');
    expect(response.body.offers[0]).not.toHaveProperty('customContractText');
    expect(response.body.settings).not.toHaveProperty('asaasApiKey');
    expect(response.headers['Cache-Control']).toContain('s-maxage=60');
  });

  it('rejects invalid organization ids before accessing Firestore', async () => {
    const response = createResponse();
    await handler({ method: 'GET', query: { orgId: 'org/other' } } as any, response);

    expect(response.statusCode).toBe(400);
    expect(mockCollection).not.toHaveBeenCalled();
  });
});
