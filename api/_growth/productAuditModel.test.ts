import { it, expect } from 'vitest';
import { aggregate } from './productAuditModel';
const seed = {
  at: 1000,
  partial: false,
  products: [{ id: 'a' }, { id: 'b' }],
  orders: [],
  clients: [],
  transactions: [],
};
it('distributes only paid basket lines to the right product, flags missing costs', () => {
  const lines = [
    { productId: 'a', qty: 2, unitPriceCents: 200, unitCostCents: 10 },
    { productId: 'b', qty: 1, unitPriceCents: 300 },
    { productId: 'unlinked' },
  ];
  const report = aggregate({
    ...seed,
    orders: [
      { status: 'paid', lines },
      { status: 'returned', lines },
      { status: 'cancelled', lines },
    ],
  });
  expect(report.physical[0]).toMatchObject({ units: 2, gross: 400, cost: 20, unknownCost: false });
  expect(report.physical[1]).toMatchObject({ units: 1, gross: 300, unknownCost: true });
  expect(report.missingLines).toBe(1);
});
it('flags duplicate contacts without returning contact details', () => {
  const report = aggregate({
    ...seed,
    clients: [
      { name: 'A', email: ' a@example.org ', whatsapp: '(11) 1234-9876' },
      { name: 'B', email: 'A@example.org', whatsapp: '1112349876' },
      { name: 'C' },
    ],
  });
  expect(report.duplicates).toHaveLength(2);
  expect(JSON.stringify(report)).not.toMatch(/9876|example.org/);
});
it('keeps financial entries separate from product revenue', () => {
  const row = { type: 'INCOME', amount: 12.34, offerId: 'a', status: 'PAID' };
  const report = aggregate({
    ...seed,
    transactions: [
      row,
      { ...row, status: 'PENDING' },
      { ...row, type: 'EXPENSE', amount: 1 },
      { ...row, offerId: '' },
    ],
  });
  expect(report.ledger).toEqual([{ id: 'a', income: 1234, expenses: 100, entries: 2 }]);
});
