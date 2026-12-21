import { it, expect } from 'vitest';
import { abc, consumeLots, expired, validateLayout } from './warehouse';
import type { CommerceOrder } from './contracts';
const stock = {
  onHand: 10,
  lots: [
    { code: 'A', quantity: 3, expires: '' },
    { code: 'B', quantity: 3, expires: '2027-01-01' },
    { code: 'C', quantity: 2, expires: '2026-12-31' },
  ],
};
const day = '2027-01-01';
it('prioriza o vencimento mais próximo, preserva vencidos e rastreia o saldo livre', () => {
  expect(expired(stock, day)).toBe(2);
  expect(consumeLots(stock, 7, false, day)).toEqual({
    lots: [stock.lots[2]],
    used: ['B × 3', 'A × 3', 'Sem lote × 1'],
  });
  expect(() => consumeLots(stock, 9, false, day)).toThrow();
  expect(consumeLots(stock, 1, true, day).used).toEqual(['C × 1']);
});
it('valida lotes e limite físico', () => {
  expect(() => validateLayout(stock.lots, 10, 7)).toThrow();
  expect(() => validateLayout([...stock.lots, stock.lots[0]], 20, 20)).toThrow();
  expect(() => validateLayout(stock.lots, 10, 10)).not.toThrow();
});
it('classifica receita acumulada por produto', () => {
  const orders = [80, 15, 5].map(
    (n) =>
      ({
        status: 'paid',
        totalCents: n,
        subtotalCents: n,
        discountCents: 0,
        shippingCents: 0,
        lines: [{ productId: String(n), qty: 1, unitPriceCents: n, unitCostCents: 0 }],
      }) as CommerceOrder,
  );
  expect(abc(orders).map((x) => x.group)).toEqual(['A', 'B', 'C']);
});
