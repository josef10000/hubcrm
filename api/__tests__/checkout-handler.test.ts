import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockAsaasRequest, mockClientGet } = vi.hoisted(() => ({
  mockAsaasRequest: vi.fn(),
  mockClientGet: vi.fn(),
}));

vi.mock('../_utils/authMiddleware.js', () => ({ checkRateLimit: vi.fn().mockResolvedValue(true) }));
vi.mock('../_utils/firebase.js', () => ({
  db: {
    collection: vi.fn(() => ({
      doc: vi.fn(() => ({
        collection: vi.fn(() => ({
          doc: vi.fn(() => ({ get: mockClientGet })),
        })),
      })),
    })),
  },
}));

vi.mock('../_utils/asaas.js', () => ({
  asaasRequest: (...args: unknown[]) => mockAsaasRequest(...args),
  AsaasApiError: class extends Error {
    status: number;
    userMessage: string;
    constructor(status: number, _message: string, userMessage: string) {
      super(userMessage);
      this.status = status;
      this.userMessage = userMessage;
    }
  },
  safeErrorResponse: (res: any, error: any, fallback: string) =>
    res.status(error?.status || 500).json({ error: error?.userMessage || fallback }),
}));

import handler from '../checkout_handler';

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

describe('Checkout handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockClientGet.mockResolvedValue({
      exists: true,
      data: () => ({ publicToken: 'x'.repeat(64), asaasCustomerId: 'cus_123', billingType: 'CREDIT_CARD', name: 'Cliente' }),
    });
  });

  it('processes a card payment using the action supplied by the Vercel rewrite', async () => {
    mockAsaasRequest
      .mockResolvedValueOnce({ id: 'pay_123', customer: 'cus_123', status: 'PENDING' })
      .mockResolvedValueOnce({ id: 'pay_123', status: 'CONFIRMED' });
    const request: any = {
      method: 'POST',
      query: { action: 'checkout_pay' },
      body: {
        orgId: 'org-123', clientId: 'client-123', paymentId: 'pay_123', token: 'x'.repeat(64),
        creditCard: { number: '4111111111111111' },
        creditCardHolderInfo: { name: 'Cliente' },
      },
      headers: {},
      socket: { remoteAddress: '127.0.0.1' },
    };
    const response = createResponse();

    await handler(request, response);

    expect(response.statusCode).toBe(200);
    expect(response.body).toEqual({ success: true, status: 'CONFIRMED', paymentId: 'pay_123' });
    expect(mockAsaasRequest).toHaveBeenNthCalledWith(2, '/payments/pay_123/payWithCreditCard', 'POST', expect.objectContaining({
      creditCard: request.body.creditCard,
      creditCardHolderInfo: request.body.creditCardHolderInfo,
      remoteIp: '127.0.0.1',
    }));
  });

  it('returns just the status for a token scoped to the original payment', async () => {
    const token = 'a'.repeat(64);
    mockClientGet.mockResolvedValue({
      data: () => ({ checkoutStatusToken: token, checkoutPaymentId: 'pay_123', asaasCustomerId: 'cus_123' }),
    });
    mockAsaasRequest.mockResolvedValue({ id: 'pay_123', customer: 'cus_123', status: 'CONFIRMED', value: 99 });
    const request = {
      method: 'POST', query: { action: 'checkout_status' },
      body: { orgId: 'org-123', clientId: 'client-123', paymentId: 'pay_123', token },
    } as unknown as Parameters<typeof handler>[0];
    const response = createResponse();

    await handler(request, response);
    expect(response.statusCode).toBe(200);
    expect(response.body).toEqual({ status: 'CONFIRMED' });

    mockAsaasRequest.mockClear();
    request.body.paymentId = 'pay_other';
    const denied = createResponse();
    await handler(request, denied);
    expect(denied.statusCode).toBe(403);
    expect(mockAsaasRequest).not.toHaveBeenCalled();
  });

  it('rejects invalid public tokens before requesting Asaas', async () => {
    const request: any = {
      method: 'GET',
      query: { action: 'checkout_info', orgId: 'org-123', clientId: 'client-123', paymentId: 'pay_123', token: 'wrong-token'.padEnd(64, 'x') },
    };
    const response = createResponse();

    await handler(request, response);

    expect(response.statusCode).toBe(403);
    expect(mockAsaasRequest).not.toHaveBeenCalled();
  });
});
