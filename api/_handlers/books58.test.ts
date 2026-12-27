import { SUPER_ADMIN_EMAIL } from '../../shared/constants.js';
import { it, vi, expect } from 'vitest';
import handler from './books58';
import { db } from '../_utils/firebase';
vi.mock('../_utils/authMiddleware', () => ({
  verifyAuth: async (req: any) => {
    req.verifiedEmail = req.headers.actor ? 'staff28@example.org' : SUPER_ADMIN_EMAIL;
    return req.headers.actor || 'tester58';
  },
  checkRateLimit: async () => true,
}));
vi.mock('../_utils/firebase', async () => {
  const { initializeApp } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  if (!process.env.FIRESTORE_EMULATOR_HOST?.startsWith('127.0.0.1:')) return { db: null };
  return {
    getFirebaseAdmin: () => ({
      auth: () => ({
        getUserByEmail: async () => ({ uid: 'staff028', emailVerified: true, email: 'staff28@example.org' }),
      }),
    }),
    db: getFirestore(initializeApp({ projectId: 'demo-hub-workspace' }, 'test58')),
  };
});
import { checks, cnpjValid, statements, csv58 } from '../../src/shared/books58';
import { updateBook } from './books58';
import { emptyBook } from '../../src/shared/books58';
const month = '2027-01',
  company = '04252011000110';
const row = {
  date: '2027-01-01',
  memo: 'Venda',
  source: 'p',
  amount: 2000,
  debit: '1.1.01',
  credit: '4.1.01',
  line: 'Digital',
  center: '',
  product: '',
  brand: '',
  flow: 'Operacional',
};
it('validates books and prevents duplicate entries', () => {
  expect(cnpjValid(company)).toBe(true);
  expect(cnpjValid(company.slice(0, -1) + '1')).toBe(false);
  expect(statements([row])).toMatchObject({ profit: 2000, cash: 2000, balanced: true });
  expect(csv58([['=SUM(A)']])).toContain("'=SUM");
  for (const rows of [[row, row], [{ ...row, credit: row.debit }], [{ ...row, date: '2027-02-01' }]])
    expect(() => updateBook(emptyBook(), { op: 'post', rows, version: 0 }, month)).toThrow();
});
it.skipIf(!db)('isolates private books, checks versions, locks and reopens', async () => {
  await db.collection('profiles').doc('tester58').set({ orgId: 'demo58' });
  async function call(input: object, code = 200, actor = '') {
    let status = 200;
    const res: any = {
      setHeader() {},
      status(n: number) {
        status = n;
        return res;
      },
      json: (v: unknown) => v,
      end() {},
    };
    const data = await handler(
      { method: 'POST', headers: { actor }, body: { company, month, ...input } } as any,
      res,
    );
    expect(status).toBe(code);
    return data;
  }
  await call({ op: 'read' }, 403, 'staff');
  await call({ op: 'post', version: 0, rows: [row] });
  await call({ op: 'close', version: 1 }, 400);
  await call({ op: 'post', version: 0, rows: [row] }, 400);
  await call({ op: 'attach', version: 1, data: 'YWJj', folder: 'NF-e', name: 'test.xml', ref: 'p' });
  await call({ op: 'settings', version: 2, checks, regime: 'Simples Nacional' });
  expect(await call({ op: 'close', version: 3 })).toMatchObject({ closed: true });
  await call({ op: 'settings', version: 4, checks, regime: 'Simples Nacional' }, 400);
  expect(await call({ op: 'reopen', version: 4, reason: 'Corrigir lançamento' })).toMatchObject({
    closed: false,
    checks: [],
  });
});
