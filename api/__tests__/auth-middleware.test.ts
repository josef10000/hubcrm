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

import { verifyAuth, verifyHubOwner } from '../_utils/authMiddleware';
import { SUPER_ADMIN_EMAIL } from '../../shared/constants';

const makeRequest = () => ({ headers: { authorization: 'Bearer valid-token' } });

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

  it.each([
    { role: { id: 'CLIENT_ADMIN' } },
    { role: { id: 'ROLE_READONLY', name: 'Client Admin' } },
    { roleId: 'CLIENT_ADMIN' },
    { clientId: 'client-1' },
  ])('blocks legacy customer portal profiles from authenticated APIs (%j)', async profile => {
    mockProfileGet.mockResolvedValue({ data: () => ({ ...profile, orgId: 'org-1' }) });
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

  it.each([undefined, { role: 'ROLE_READONLY', orgId: 'pending' }])('rejects a user outside the workspace (%j)', async profile => {
    mockProfileGet.mockResolvedValue({ data: () => profile });
    const response = createResponse();

    expect(await verifyAuth(makeRequest() as any, response)).toBeNull();
    expect(response.statusCode).toBe(403);
  });

  it('allows an authenticated identity to reach invite checks before profile creation', async () => {
    mockProfileGet.mockResolvedValue({ data: () => undefined });
    const response = createResponse();

    expect(await verifyAuth(makeRequest() as any, response, { allowPendingInvite: true })).toBe('user-1');
    expect(response.statusCode).toBe(200);
  });

  it('rejects profiles that claim the owner email without the matching verified identity', async () => {
    mockProfileGet.mockResolvedValue({ data: () => ({ email: SUPER_ADMIN_EMAIL, orgId: 'org-1' }) });
    const response = createResponse();

    expect(await verifyAuth(makeRequest() as any, response)).toBeNull();
    expect(response.statusCode).toBe(403);
  });

  it.each([
    { email: SUPER_ADMIN_EMAIL, email_verified: false },
    { email: 'finance@example.com', email_verified: true },
  ])('protects the shared Asaas account from other identities (%j)', async identity => {
    mockVerifyIdToken.mockResolvedValue({ uid: 'user-1', ...identity });
    mockProfileGet.mockResolvedValue({ data: () => ({ orgId: 'org-1', permissions: ['MANAGE_FINANCE'] }) });
    const response = createResponse();

    expect(await verifyHubOwner(makeRequest() as any, response)).toBeNull();
    expect(response.statusCode).toBe(403);
  });

  it('allows the owner with the verified Firebase identity to manage the shared Asaas account', async () => {
    mockVerifyIdToken.mockResolvedValue({ uid: 'owner-1', email: SUPER_ADMIN_EMAIL, email_verified: true });
    mockProfileGet.mockResolvedValue({ data: () => ({ orgId: 'org-1' }) });
    const response = createResponse();

    expect(await verifyHubOwner(makeRequest() as any, response)).toBe('owner-1');
    expect(mockVerifyIdToken).toHaveBeenCalledWith('valid-token', true);
    expect(response.statusCode).toBe(200);
  });
});
