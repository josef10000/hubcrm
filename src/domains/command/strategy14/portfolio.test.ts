import { it, expect } from 'vitest';
import { portfolio, type Deal } from './portfolio';
const sale: Deal = {
  at: 10,
  product: 'A',
  id: 'a',
  channel: 'site',
  origin: 'Digital',
  cents: 125,
  estimated: false,
  status: 'paid',
  niche: 'Teste',
};
it('não atribui cestas físicas ao primeiro item ou ao produto digital de mesmo nome', () => {
  const rows = portfolio(
    [],
    [sale, { ...sale, origin: 'Físico' }, { ...sale, origin: 'Físico', product: 'B' }],
    10,
  );
  expect(rows.map((r) => [r.name, r.current])).toEqual([
    ['Loja · site', 250],
    ['A', 125],
  ]);
});
it('exige ganho no mesmo nicho para sinalizar possível substituição', () => {
  const prior = { ...sale, at: 9 };
  expect(portfolio([], [prior, { ...sale, product: 'B', niche: 'Outro' }], 10).some((r) => r.overlap)).toBe(
    false,
  );
  expect(portfolio([], [prior, { ...sale, product: 'B' }], 10).find((r) => r.name === 'A')?.overlap).toBe(true);
});
