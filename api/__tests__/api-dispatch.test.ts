import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  checkout: vi.fn(),
  checkoutMetadata: vi.fn(),
  approveProposal: vi.fn(),
  publicProposal: vi.fn(),
}));

vi.mock('../_handlers/publicCheckout.js', () => ({ default: mocks.checkout }));
vi.mock('../_handlers/publicCheckoutMetadata.js', () => ({ default: mocks.checkoutMetadata }));
vi.mock('../_handlers/approveProposal.js', () => ({ default: mocks.approveProposal }));
vi.mock('../_handlers/publicProposal.js', () => ({ default: mocks.publicProposal }));

import checkoutHandler from '../public_checkout';
import proposalHandler from '../proposal_handler';

function response() {
  const result = {
    statusCode: 200,
    body: undefined as unknown,
    headers: {} as Record<string, string>,
    status(code: number) { result.statusCode = code; return result; },
    json(body: unknown) { result.body = body; return result; },
    setHeader(name: string, value: string) { result.headers[name] = value; },
  };
  return result;
}

describe('Vercel API dispatchers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('routes public checkout metadata and payments to separate validators', async () => {
    const metadataResponse = response();
    await checkoutHandler({ method: 'GET', query: { action: 'metadata' } } as any, metadataResponse as any);
    expect(mocks.checkoutMetadata).toHaveBeenCalledOnce();
    expect(mocks.checkout).not.toHaveBeenCalled();

    const paymentResponse = response();
    await checkoutHandler({ method: 'POST', query: {} } as any, paymentResponse as any);
    expect(mocks.checkout).toHaveBeenCalledOnce();
  });

  it('routes proposal view, approval, and retired portal tombstone', () => {
    proposalHandler({ method: 'GET', query: { action: 'public' } } as any, response() as any);
    proposalHandler({ method: 'POST', query: { action: 'approve' } } as any, response() as any);
    expect(mocks.publicProposal).toHaveBeenCalledOnce();
    expect(mocks.approveProposal).toHaveBeenCalledOnce();

    const tombstone = response();
    proposalHandler({ method: 'POST', query: { action: 'portal-gone' } } as any, tombstone as any);
    expect(tombstone.statusCode).toBe(410);
    expect(tombstone.headers['Cache-Control']).toBe('no-store');
  });
});
