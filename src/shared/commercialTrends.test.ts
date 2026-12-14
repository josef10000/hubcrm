import { it, expect } from 'vitest';
import { trendDays, opportunities } from './commercialTrends';
const start = Date.parse('2026-04-01T03:00Z');
const order = {
  productId: 'p',
  product: 'Livro',
  origin: 'Digital',
  niche: 'Artes',
  at: start,
  cents: 900,
  status: 'paid',
  channel: 'blog',
};
const traffic = {
  day: '2026-04-01',
  productId: 'p',
  steps: { session_started: 80, checkout_started: 7 },
  publicationId: 'post',
};
it('uses Brasília boundaries and distinguishes missing traffic from sales', () => {
  const days = trendDays(
    start,
    start + 86400000,
    [{ ...order, at: start - 1 }, order, { ...order, at: start + 86400000, status: 'refunded', cents: 0 }],
    [traffic],
  );
  expect(days.map((d) => [d.cents, d.refunds, d.trafficRecorded])).toEqual([
    [900, 0, true],
    [0, 1, false],
  ]);
});
it('compares only linked products and complete periods', () => {
  const visits = [
    traffic,
    { ...traffic, day: '2026-03-31', steps: { session_started: 160, checkout_started: 0 } },
  ];
  const sales = [order, { ...order, at: start - 1, cents: 500 }, { ...order, productId: 'other' }];
  expect(opportunities(traffic.day, sales, visits, false).map((s) => s.link)).toEqual(['/growth?product=p']);
  expect(opportunities(traffic.day, sales, visits, true).map((s) => s.title)).toEqual([
    'Revisar funil · Livro',
    'Receita em alta · Artes',
    'Menos sessões · post',
  ]);
});
