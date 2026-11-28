import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockProfileGet, mockVerifyIdToken } = vi.hoisted(() => ({
  mockProfileGet: vi.fn(),
  mockVerifyIdToken: vi.fn(),
}));

vi.mock('../_utils/firebase.js', () => ({
  getFirebaseAdmin: () => ({
    auth: () => ({ verifyIdToken: mockVerifyIdToken }),
    firestore: () => ({
      collection: () => ({ doc: () => ({ get: mockProfileGet }) }),
    }),
  }),
}));

import { verifyAuth } from '../_utils/authMiddleware';

function createResponse() {
  const response: any = {
    statusCode: 200,
    body: null,
    status(code: number) { response.statusCode = code; return response; },
    json(body: unknown) { response.body = body; return response; },
  };
  return response;
}

describe('verifyAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockVerifyIdToken.mockResolvedValue({ uid: 'user-1' });
  });

  it('blocks legacy customer portal profiles from authenticated APIs', async () => {
    mockProfileGet.mockResolvedValue({ data: () => ({ role: { id: 'CLIENT_ADMIN' }, clientId: 'client-1' }) });
    const request: any = { headers: { authorization: 'Bearer valid-token' } };
    const response = createResponse();

    const uid = await verifyAuth(request, response);

    expect(uid).toBeNull();
    expect(response.statusCode).toBe(403);
    expect(request.uid).toBeUndefined();
  });

  it('continues for internal users', async () => {
    mockProfileGet.mockResolvedValue({ data: () => ({ role: 'owner', orgId: 'org-1' }) });
    const request: any = { headers: { authorization: 'Bearer valid-token' } };
    const response = createResponse();

    const uid = await verifyAuth(request, response);

    expect(uid).toBe('user-1');
    expect(request.uid).toBe('user-1');
    expect(response.statusCode).toBe(200);
  });
});
