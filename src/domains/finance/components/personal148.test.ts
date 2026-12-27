import { it, expect } from 'vitest';
import { links148, organize148, gain148 } from './personal148Data';
import type { Transaction } from '@/types';
import type { LedgerEntry } from '../personal/ledger';
const entry: LedgerEntry = {
  id: '1',
  kind: 'income',
  amountCents: 12345,
  description: 'Teste',
  date: '2026-03-31',
};
const paid: Transaction = {
  id: 'txn1',
  type: 'EXPENSE',
  status: 'PAID',
  amount: 123.45,
  date: Date.parse('2026-04-01T01:00:00Z'),
  categoryId: 'a',
  description: 'Retirada',
};
it('compara por data de São Paulo, direção, valor e confirmação', () => {
  expect(links148('2026-03', [entry], [paid])[0].ambiguous).toBe(false);
  expect(links148('2026-03', [entry, entry], [paid])[0].ambiguous).toBe(true);
  expect(links148('2026-03', [entry], [paid, paid])[0].ambiguous).toBe(true);
  expect(
    links148(
      '2026-03',
      [entry],
      [
        { ...paid, status: 'PENDING' },
        { ...paid, type: 'INCOME' },
        { ...paid, amount: 123.46 },
      ],
    ),
  ).toEqual([]);
  expect(
    links148(
      '2026-03',
      [
        { ...entry, kind: 'transfer' },
        { ...entry, status: 'pending' },
        { ...entry, deletedAt: '2026-03-31' },
      ],
      [paid],
    ),
  ).toEqual([]);
});
it('organiza comprovantes sem contar transferências ou duplicar pagamento de fatura', () => {
  const data = organize148(
    '2026',
    [
      entry,
      { ...entry, kind: 'invoicePayment' },
      { ...entry, kind: 'transfer' },
      { ...entry, date: '2025-12-31' },
      { ...entry, kind: 'purchase', taxDeductionCategory: 'Saúde', reimbursement: 'received' },
      { ...entry, status: 'pending' },
    ],
    [
      {
        name: 'Ativo',
        kind: 'investment',
        acquiredOn: '2027-01-01',
        purchaseCents: 100,
        category: '',
        issuer: '',
      },
    ],
    [
      {
        kind: 'debt',
        debtType: 'loan',
        date: '2026-01-01',
        installments: 2,
        paidInstallments: 1,
        name: 'Exemplo',
        amountCents: 301,
      },
    ],
  );
  expect(data.pending).toBe(1);
  expect(data.income).toBe(12345);
  expect(data.reimbursements).toBe(1);
  expect(data.expenses[0][0]).toBe('Saúde');
  expect(data.investments).toEqual([]);
  expect(data.debts[0].remaining).toBe(150);
});
it('mantém os centavos de uma alienação e rejeita valores ambíguos', () => {
  expect(gain148(['101,29', '100.35', '1'])).toBe(-6);
  expect(gain148(['101,29', '1.000,35', '1'])).toBeNull();
});
