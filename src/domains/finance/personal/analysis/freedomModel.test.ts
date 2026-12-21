import { it, expect } from 'vitest';
import { costHistory, dividendDate, freedom } from './freedomModel';
const settings = {
  annualIpcaPercent: 0,
  essentialExpenseCents: 100,
  monthlyContributionCents: 100,
  annualRealReturnPercent: 0,
  withdrawalPercent: 4,
};
it('caps dividends at month end in leap years and regular years', () => {
  expect(dividendDate({ dividendDay: 31 }, '2024-02')).toBe('2024-02-29');
  expect(dividendDate({ dividendDay: 31 }, '2025-02')).toBe('2025-02-28');
});
it('sets purchasing power to the selected month excluding pending, deleted and duplicate invoice payments', () => {
  const common = { id: 'a', description: 'teste', amountCents: 10000, date: '2026-01-10' };
  const history = costHistory(
    [
      { ...common, kind: 'income' },
      { ...common, kind: 'expense' },
      { ...common, kind: 'expense', status: 'pending' },
      { ...common, kind: 'expense', deletedAt: '2026-01-15' },
      { ...common, kind: 'invoicePayment' },
    ],
    '2026-07',
    21,
  );
  expect(history).toEqual([
    { period: '2026-01', incomeCents: 10000, expenseCents: 10000, realIncome: 11000, realCost: 11000 },
  ]);
});
it('distinguishes liquid runway and retirement including investments', () => {
  expect(freedom(settings, 1000, 28000, 100, 500)).toMatchObject({
    target: 30000,
    runway: 10,
    before: 10,
    after: 15,
    remaining: 28500,
  });
  expect(freedom(settings, 0, 0, 0, 30)).toMatchObject({ runway: null, after: null });
});
