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
it.skipIf(!db)(
  'isolates private books, checks versions, locks and reopens',
  async () => {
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
    await call({ op: 'directory108' }, 403, 'other');
    expect(await call({ op: 'remember108', action: 'default', name: 'Matriz' })).toMatchObject({
      preferred: company,
    });
    expect(await call({ op: 'directory108' })).toMatchObject({
      items: [{ company, favorite: true, name: 'Matriz' }],
    });
    expect(await call({ op: 'remember108', action: 'forget' })).toMatchObject({ preferred: '', items: [] });
    const event = { op: 'record108', form: 'DEFIS', kind: 'Original', reference: 'PROTOCOLO-TESTE' };
    await call(event);
    await call(event, 400);
    await call({ ...event, kind: 'Revisão', form: 'DASN-SIMEI', reference: 'review' }, 400);
    expect(await call({ op: 'dossier108' })).toHaveLength(1);
    const mei = { month: '2026-11' };
    await call({ ...mei, op: 'settings', regime: 'MEI', version: 0, checks: [] });
    await call({
      ...mei,
      op: 'fiscal78',
      version: 1,
      item: {
        area: 'profile',
        values: ['Teste', 'SP', 'São Paulo', '8219999', 'Verificar', 'Verificar', '2026-01-01', 'Caixa'],
      },
    });
    await call({
      ...mei,
      op: 'mei78',
      version: 2,
      report: { amounts: [50000, 0, 0, 0, 0, 0], incidence: 'ISS', employees: false, activity: 'Teste' },
    });
    expect(await call({ ...mei, op: 'year78' })).toHaveLength(1);
    expect(await call({ ...mei, op: 'simple108' })).toMatchObject([{ month: mei.month, regime: 'MEI' }]);
    const annual = await call({ ...mei, op: 'annual108' });
    expect(annual.gross).toBe(50000);
    expect(annual.blockers).toContain('2026-12');
    await call(
      {
        ...mei,
        op: 'record108',
        form: 'DASN-SIMEI',
        kind: 'Revisão',
        reference: 'incompleto',
        versions: annual.versions,
      },
      400,
    );
    await call({ ...mei, op: 'year78' }, 403, 'other');
    await call({ ...mei, op: 'das78', date: '2026-12-21', amount: 8605, version: 3 });
    await call({ ...mei, op: 'das78', date: '2026-12-21', amount: 8605, version: 4 }, 400);
    await call({ ...mei, op: 'settings', regime: 'Lucro Real', version: 4, checks: [] }, 400);
    await call({ ...mei, op: 'settings', regime: 'Lucro Real', archiveMei: true, version: 4, checks: [] });
    expect(await call({ ...mei, op: 'year78' })).toHaveLength(0);
    await call({ op: 'read' }, 403, 'staff');
    await call({ op: 'post', version: 0, rows: [row] });
    await call({ op: 'close', version: 1 }, 400);
    await call({ op: 'post', version: 0, rows: [row] }, 400);
    await call({ op: 'attach', version: 1, data: 'YWJj', folder: 'NF-e', name: 'test.pdf', ref: 'p' });
    await call({ op: 'settings', version: 2, checks, regime: 'Simples Nacional' });
    expect(await call({ op: 'close', version: 3 })).toMatchObject({ closed: true });
    await call({ op: 'settings', version: 4, checks, regime: 'Simples Nacional' }, 400);
    expect(await call({ op: 'reopen', version: 4, reason: 'Corrigir lançamento' })).toMatchObject({
      closed: false,
      checks: [],
    });

    expect(await call({ op: 'snapshot78', key: 4 })).toMatchObject({ closed: true, version: 4 });
    await call({ op: 'snapshot78', key: 4 }, 403, 'staff');
    await call({
      op: 'fiscal78',
      version: 5,
      item: { area: 'asset', values: ['Bem', '2026-01-01', '1200', '0', '12', 'Depreciação', 'NF1'] },
    });
    for (let i = 0; i < 6; i++) {
      const rows = Array.from({ length: 500 }, (_, j) => ({
        ...row,
        source: 'sale-' + (500 * i + j),
        memo: 'Registro de venda de produto para testar o volume mensal e garantir leitura consistente do livro.',
      }));
      await call({ op: 'post', version: i + 6, rows });
    }
    const book = (await call({ op: 'read' })) as any;
    expect(book.entries).toHaveLength(3001);
    expect(book.fiscal[0].values[0]).toBe('Bem');
    expect(book.entries.at(-1).source).toBe('sale-2999');
    expect(((await call({ op: 'snapshot78', key: 4 })) as any).entries).toHaveLength(1);
  },
  60000,
);

import { parseInvoice78 } from './ledger78';
it('checks invoice ownership, value and rejects declarations', () => {
  const prefix = '352601' + company + '55' + '0'.repeat(21);
  let sum = 0;
  for (let i = 0; i < 43; i++) sum += Number(prefix[i]) * (2 + ((42 - i) % 8));
  const xml =
    '<NFe><infNFe Id="NFe' +
    prefix +
    (((11 - (sum % 11)) % 11) % 10) +
    '"><ide><mod>55</mod></ide><emit><CNPJ>' +
    company +
    '</CNPJ></emit><total><ICMSTot><vNF>123.45</vNF></ICMSTot></total></infNFe></NFe>';
  expect(parseInvoice78(Buffer.from(xml), company)).toMatchObject({ outgoing: true, cents: 12345 });
  expect(() => parseInvoice78(Buffer.from(xml), 'other')).toThrow();
  expect(() => parseInvoice78(Buffer.from('<!DOCTYPE NFe>' + xml), company)).toThrow();
});
