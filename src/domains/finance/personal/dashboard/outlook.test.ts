import { expect, it } from 'vitest';
import type { LedgerEntry, CardInvoice, BankAccount } from '../ledger';
import { dailyOutlook } from './dashboardModel';
it('projects cash once per invoice and ignores paid, deleted and unrelated expenses', () => {
  const date = '2026-12-31';
  const expense = {
    kind: 'expense',
    bankAccountId: 'a',
    amountCents: 500,
    date,
    status: 'pending',
  } as LedgerEntry;
  const rows = dailyOutlook(
    date,
    1000,
    [{ id: 'a' } as BankAccount],
    [
      expense,
      { ...expense, status: 'paid' },
      { ...expense, deletedAt: date },
      { ...expense, bankAccountId: 'other' },
      { ...expense, kind: 'purchase' },
    ],
    [{ dueDate: '2027-01-01', totalCents: 200 } as CardInvoice],
  );
  expect(rows.length).toBe(30);
  expect(rows[0].balance).toBe(500);
  expect(rows[1]).toEqual({ day: '2027-01-01', balance: 300 });
});
