import { it, vi, expect } from 'vitest';
import handler from './mailPreferences';
import { db } from '../_utils/firebase';
vi.mock('../_utils/authMiddleware', () => ({ verifyHubOwner: async () => 'testerPrefs' }));
vi.mock('../_utils/firebase', async () => {
  const { initializeApp } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  if (!process.env.FIRESTORE_EMULATOR_HOST?.startsWith('127.0.0.1:')) return { db: null };
  return { db: getFirestore(initializeApp({ projectId: 'demo-hub-workspace' }, 'testPreferences')) };
});
it.skipIf(!db)(
  'não revoga na prévia, invalida link anterior, mantém bloqueio após remoção',
  async () => {
    const brand = db.collection('mail28Brands').doc();
    const c = brand.collection('items').doc();
    await Promise.all([
      db.collection('profiles').doc('testerPrefs').set({ orgId: 'prefs' }),
      brand.set({ org: 'prefs', name: 'Marca' }),
      c.set({ email: 'a@example.org', kind: 'contact', createdAt: 1, updatedAt: 1, status: 'pending' }),
    ]);
    async function call(op: string, token = '', status = 200) {
      const body = {
        op,
        token,
        brandId: brand.id,
        contactId: c.id,
        updatedAt: (await c.get()).get('updatedAt'),
        confirm: 'a@example.org',
      };
      let code = 200;
      const res: any = {
        setHeader() {},
        status(n: number) {
          code = n;
          return res;
        },
        json: (x: any) => x,
      };
      const out: any = await handler({ body, method: 'POST' } as any, res);
      expect(code).toBe(status);
      return out;
    }
    const a = await call('link'),
      b = await call('link');
    await call('preview', a.token, 400);
    expect(await call('preview', b.token)).toEqual({ brand: 'Marca', done: false });
    expect((await c.get()).get('status')).toBe('pending');
    await call('unsubscribe', b.token);
    await call('unsubscribe', b.token);
    expect((await c.get()).get('history')).toHaveLength(1);
    await call('redact');
    expect((await c.get()).data()).toMatchObject({ email: '', redacted: true, status: 'blocked' });
    await call('preview', b.token, 400);
  },
  20000,
);
