import { it, vi, expect } from 'vitest';
import handler from './mail28';
import { db } from '../_utils/firebase';
vi.mock('../_utils/authMiddleware', () => ({
  verifyHubOwner: async () => 'tester28',
  checkRateLimit: async () => true,
}));
vi.mock('../_utils/firebase', async () => {
  const { initializeApp } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  if (!process.env.FIRESTORE_EMULATOR_HOST?.startsWith('127.0.0.1:')) return { db: null };
  return { db: getFirestore(initializeApp({ projectId: 'demo-hub-workspace' }, 'test28')) };
});
it.skipIf(!db)(
  'isola marcas, bloqueia aprovação mutável e mantém revogação',
  async () => {
    const profile = db.collection('profiles').doc('tester28');
    await profile.set({ orgId: 'demo' });
    async function call(body: object, status = 200, action = 'mail28') {
      let code = 200;
      const res: any = {
        setHeader() {},
        status(n: number) {
          code = n;
          return res;
        },
        json: (x: any) => x,
        end() {},
        send() {},
      };
      const out = await handler(
        { body, query: { action }, method: 'POST', headers: {}, socket: {} } as any,
        res,
      );
      expect(code).toBe(status);
      return out as unknown as { id: string; items: Record<string, any>[] };
    }
    const brandId = (await call({ op: 'brand', name: 'Demo', sender: 'demo@example.org', color: '#abcdef' }))
      .id;
    const save = (row: object, status = 200) => call({ brandId, rows: [row] }, status);
    const list = async () => (await call({ brandId, op: 'list' })).items;
    const row = { kind: 'contact', name: 'A', email: 'a@example.org', status: 'confirmed' };
    await save(row);
    const c = (await list())[0];
    expect(c.status).toBe('pending');
    await save(row, 400);
    await save({ ...c, status: 'revoked' });
    await save({ ...c, ...(await list())[0], status: 'confirmed' });
    expect((await list())[0].status).toBe('revoked');
    const campaign = { kind: 'campaign', name: 'Promo', status: 'approved' };
    await save({ ...campaign, version: 1 }, 400);
    const review = { ...campaign, version: 1, status: 'review', content: { title: 'a' }, html: '<p>a</p>' };
    const { id } = await save(review);
    const approval = { ...review, id, status: 'approved', version: 2 };
    await save({ ...approval, html: 'changed' }, 400);
    await save(approval);
    await save({ ...campaign, id }, 400);
    vi.stubEnv('UPSTASH_REDIS_REST_URL', 'mock');
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'mock');
    const { id: formId } = await save({ kind: 'form', name: 'Blog', active: true, notice: 'Novidades' });
    const registration = { formId, email: 'test@example.org', consent: true, utm_source: 'blog' };
    await call({ ...registration, consent: false }, 400, 'subscribe28');
    await call(registration, 202, 'subscribe28');
    await call(registration, 202, 'subscribe28');
    const captured = (await list()).filter((c) => c.email === registration.email);
    expect(captured).toHaveLength(1);
    expect(captured[0]).toMatchObject({ status: 'pending', utm_source: 'blog' });
    vi.unstubAllEnvs();
    await profile.update({ orgId: 'other' });
    await call({ brandId, op: 'list' }, 403);
  },
  20000,
);
