import { it, expect } from 'vitest';
import { businessPlan, dueOffset, groupWorth, previousMonthPayments } from './businessModel';
const options = { cash: 100, floor: 50, tax: 10, months: 2, payout: 50 };
it('applies extra tax, a floor without double counting, and reserve before payout', () => {
  const model = businessPlan(
    [
      { label: 'jan', inflow: 200, outflow: 20 },
      { label: 'fev', inflow: 100, outflow: 80 },
    ],
    options,
  );
  expect(model.series.map((s) => s.balance)).toEqual([23000, 24000]);
  expect(model.taxTotal).toBe(3000);
  expect(model.reserve).toBe(16000);
  expect(model.profit).toBe(14000);
  expect(model.distribution).toBe(4000);
  expect(model.danger).toBeUndefined();
});
it('detects a cash gap even with later recovery, preserving the initial balance', () => {
  const model = businessPlan(
    [
      { label: 'jan', inflow: 0, outflow: 101 },
      { label: 'fev', inflow: 200, outflow: 80 },
    ],
    options,
  );
  expect(model.danger).toBe('jan');
  expect(model.distribution).toBe(0);
  expect(businessPlan([], { ...options, cash: -1 }).danger).toBe('Agora');
});
it('consolidates signed equity without ignoring liabilities', () => {
  expect(groupWorth(100, 150, 95, [-180, 30])).toBe(5);
});

it('uses paid dates across a year boundary and counts fees once', () => {
  const row = {
    date: new Date(2026, 10, 1).getTime(),
    paymentDate: new Date(2026, 11, 31).getTime(),
    amount: 20,
    status: 'PAID' as const,
  };
  expect(
    previousMonthPayments(
      [
        { ...row, type: 'INCOME', netAmount: 18, gatewayFee: 2 },
        { ...row, type: 'EXPENSE', amount: 6 },
        { ...row, type: 'EXPENSE', paymentDate: new Date(2027, 0, 1).getTime() },
      ],
      new Date(2027, 0, 4),
    ),
  ).toEqual({ count: 2, previous: 1200, costs: 6 });
});

it('keeps first-day dates in their own month and rolls arrears into the current month', () => {
  const today = new Date(2026, 11, 20);
  expect(dueOffset('2027-01-01', today)).toBe(1);
  expect(dueOffset('2026-10-03', today)).toBe(0);
  expect(dueOffset(undefined, today)).toBeNull();
});
