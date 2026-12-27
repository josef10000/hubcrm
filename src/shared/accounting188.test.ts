import { it, expect } from 'vitest';
import { emptyBook, type Posting } from './books58';
import { accounting188, assets188 } from './accounting188';
const sale: Posting = {
  date: '2026-01-01',
  memo: 'Venda',
  amount: 100,
  debit: '1.1.01',
  credit: '4.1.01',
  line: 'Digital',
  center: 'Produtos',
  brand: 'Hub',
  product: 'A',
  source: 'sale',
  flow: 'Operacional',
};
const duty = { name: 'DAS', ref: 'x', date: '2026-02-20', base: 0, rate: 0, fixed: 17, paid: false };
it('separa abertura, movimento, resultado e reserva sem dupla dedução', () => {
  const entries = [
    { ...sale, credit: '3.1.01', flow: 'Abertura', amount: 1000 },
    sale,
    { ...sale, source: 'fee', amount: 5, debit: '5.1.03', credit: '1.1.01' },
    { ...sale, source: 'return', amount: 10, debit: '4.2.01', credit: '1.1.01' },
    { ...sale, source: 'div', amount: 20, debit: '3.1.03', credit: '1.1.01' },
  ];
  const r = accounting188(
    { ...emptyBook(), closed: true, entries, duties: [duty, { ...duty, paid: true }] },
    '2026-01',
  );
  expect(r.products[0]).toMatchObject({ gross: 100, cost: 5, deductions: 10, profit: 85, reserve: 17 });
  expect(r.distribution).toBe(65);
  expect(r.freeCash).toBe(1048);
  expect(Object.values(r.reports).map((x) => x.at(-1)?.[1])).toEqual([1065, 85, 1065, 1065]);
});
it('distribui centavos residuais com ordenação determinística em dez mil vendas', () => {
  const entries = Array.from({ length: 10000 }, (_, i) => ({
    ...sale,
    amount: 1,
    source: String(i),
    product: 'SKU' + (i % 100),
  }));
  const r = accounting188({ ...emptyBook(), entries, duties: [duty] }, '2026-01');
  expect(r.sales.reduce((a, x) => a + x.reserve, 0)).toBe(17);
  expect(r.products.reduce((a, x) => a + x.reserve, 0)).toBe(17);
  expect(r.sales[0].reserve).toBe(1);
  expect(r.distribution).toBeNull();
});
it('preserva valor residual e encerra depreciação na virada do exercício', () => {
  const b = emptyBook();
  b.fiscal = [
    { area: 'asset', version: 1, at: 0, values: ['Bem', '2026-12-01', '2', '1', '3', 'Depreciação', 'NF'] },
  ];
  expect(['2026-11', '2026-12', '2027-01', '2027-02', '2027-03'].map((m) => assets188(b, m)[0].due)).toEqual([
    0, 33, 34, 33, 0,
  ]);
  expect(assets188(b, '2027-03')[0].remaining).toBe(100);
});
