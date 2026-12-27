import { expect, it } from 'vitest';
import { emptyBook } from '@/shared/books58';
import type { Transaction } from '@/types';
import { agenda148, audit148, settlement148, readiness148 } from './audit148';
import { reconcile108, statement108 } from './reconcile108';
const month = '2026-12';
const payment: Transaction = {
  id: 'a',
  date: Date.parse('2026-12-15T12:00Z'),
  amount: 100,
  gatewayFee: 3,
  netAmount: 97,
  description: 'Venda',
  type: 'INCOME',
  categoryId: 'online',
  status: 'PAID',
  bankAccountId: 'conta',
};
const csv = (body: string) => statement108('data;valor;descricao\n' + body);
it('separa líquido, taxas e estornos já descontados em centavos', () => {
  const refund = { ...payment, amount: 70, netAmount: 67, refundCents: 3000, originalAmount: 100 };
  const dispute = {
    ...payment,
    id: 'c',
    amount: 0,
    netAmount: 0,
    refundCents: 10000,
    originalAmount: 100,
    reversalStatus: 'chargeback',
  };
  expect(settlement148(refund)).toMatchObject({ gross: 10000, refund: 3000, net: 6700, mismatch: false });
  const audit = audit148([refund, dispute], emptyBook(), month);
  expect(audit.total).toMatchObject({ net: 6700, gross: 20000, fees: 600, refunds: 3000, disputes: 10000 });
  expect(audit.records[1].issues.join()).toContain('Contestação');
});
it('vincula XML e partida pelo total bruto e aceita o depósito líquido como sugestão', () => {
  const book = emptyBook();
  book.entries.push({
    date: '2026-12-15',
    memo: 'Venda',
    source: 'a',
    amount: 10000,
    credit: '4.1.01',
    debit: '1.1.01',
    line: 'Digital',
    product: 'A',
    brand: '',
    center: '',
    flow: '',
  });
  book.files.push({
    id: 'f',
    name: 'Nota',
    folder: 'NF-e',
    ref: 'a',
    hash: '',
    invoice: { key: '1', cents: 10000, issued: '2026-12-15', model: '55', outgoing: true },
  });
  const match = reconcile108(csv('15/12/2026;97,00;repasse'), [payment], book, month)[0];
  expect(match).toMatchObject({ basis: 'Líquido', fees: 300, ids: ['a'] });
  expect(match.state).toContain('Valores coincidentes');
  book.files[0].invoice!.cents = 7000;
  expect(audit148([payment], book, month).alerts[0].issues.join()).toContain('XML diferente');
});
it('sugere lote da mesma conta mas não utiliza pagamentos em duas linhas', () => {
  const paid = [payment, { ...payment, id: 'b', amount: 20, gatewayFee: 1, netAmount: 19 }];
  const batch = csv('15/12/2026;116,00;repasse');
  const result = reconcile108(batch, paid, emptyBook(), month)[0];
  expect(result).toMatchObject({ fees: 400, ids: ['a', 'b'] });
  const conflict = reconcile108([...batch, ...csv('15/12/2026;97;repasse')], paid, emptyBook(), month);
  expect(conflict.every((x) => !x.ids.length)).toBe(true);
  paid[1].bankAccountId = 'outro';
  expect(reconcile108(batch, paid, emptyBook(), month)[0].ids).toEqual([]);
});
it('identifica duplicidade pelo FITID e rejeita datas impossíveis', () => {
  const body = '<STMTTRN><DTPOSTED>20261215<TRNAMT>97<FITID>42</STMTTRN>';
  const ofx = statement108(body + body.replace('>97<', '>99<'));
  expect(reconcile108(ofx, [payment], emptyBook(), month)[0].state).toContain('FITID');
  expect(csv('15/12/2026;1.259,45;PIX')[0].cents).toBe(125945);
  expect(() => csv('31/02/2026;1.259,45;PIX')).toThrow();
});
it('usa prazo confirmado, cruza ano e separa referências sugeridas', () => {
  const book = emptyBook();
  book.regime = 'MEI';
  expect(agenda148(book, month, '2027-01-19')).toMatchObject([
    { date: '2027-01-20', proposed: true, reminder: 'Amanhã' },
    { name: 'DASN-SIMEI', date: '2027-05-31' },
  ]);
  book.regime = 'Simples Nacional';
  book.duties.push({ name: 'DAS', date: '2027-01-21', rate: 0, base: 0, ref: 'guia', paid: true });
  const calendar = agenda148(book, month, '2027-01-29');
  expect(calendar.map((x) => x.name)).toEqual(['PGDAS-D', 'DAS', 'DEFIS']);
  expect(calendar[1]).toMatchObject({ date: '2027-01-21', reminder: '', proposed: false });
});
it('mantém o status da revisão separado de recibos e ignora outros exercícios', () => {
  const b = emptyBook();
  b.regime = 'MEI';
  const annual = agenda148(b, month).find((x) => x.name === 'DASN-SIMEI')!;
  const receipt = { kind: 'Original', period: '2026', reference: 'protocolo', form: 'DASN-SIMEI' };
  expect(
    readiness148(annual, {
      events: [
        { ...receipt, period: '2025' },
        { ...receipt, kind: 'Revisão' },
      ],
      mei: { excess: false, blockers: ['2026-12'] },
    }),
  ).toContain('pendentes');
  expect(readiness148(annual, { events: [receipt] })).toContain('Registro manual');
});
