import { test, expect } from 'vitest';
import { forecast, assumptions, structure, graph, lossSignals, exposure } from './model';
import type { Offer } from '../../../../shared/types';
test('cenário repetível com perda total de canal e novas linhas', () => {
  const s = { ...assumptions, lost: 100, launches: 2, perLaunch: 5, priceChange: 10, spread: 0 };
  const a = forecast(s);
  expect(a).toEqual(forecast(s));
  expect(a.projection).toEqual({ orders: 10, revenue: 220, cost: 350, net: -130 });
  expect(a.risk).toBe(1);
  expect(a.low).toBe(a.high);
});
test('estrutura não copia dados nem multiplica domínios repetidos', () => {
  const o = {
    id: 'one',
    name: 'N',
    productConfig: { salesPageUrl: 'https://a.com/secret', deliveryUrl: 'https://a.com/other' },
  } as Offer;
  expect(structure(o)).toContain('Entrega');
  expect(JSON.stringify(structure(o))).not.toContain('secret');
  expect(graph([o], [], [], [])).toEqual([{ name: 'Domínio · a.com', ids: ['one'], value: 0 }]);
});
test('queda observada independe da economia possível', () =>
  expect(exposure(200, 100, 50, 10)).toEqual({ drop: 100, recoverable: 5 }));
test('distingue perda de contribuição, devolução e variação da margem', () => {
  const row = {
    id: 'a',
    origin: 'Físico',
    channel: 'Loja',
    at: 101,
    cents: 1000,
    product: 'P',
    status: 'paid',
    estimated: false,
  };
  const [r] = lossSignals(
    [
      { ...row, at: 99, contribution: 250 },
      { ...row, contribution: -100 },
      { ...row, status: 'returned', cents: 0 },
    ],
    100,
  );
  expect(r.negative).toBe(1);
  expect(r.refunds).toBe(1);
  expect(r.delta).toBeCloseTo(-0.35);
});
