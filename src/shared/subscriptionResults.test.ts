import { it, expect } from 'vitest';
import { monthly, periodResult, receipts, subscriptionEvent } from './subscriptionResults';
import type { Client, Transaction } from '@/types';
const now = Date.UTC(2026, 1, 20);
const active = { id: 'a', status: 'Ativo', planPrice: 100, createdAt: now - 500 } as Client;
const start = subscriptionEvent(undefined, active, now - 500, true)!;
const cancelled = { ...active, status: 'Cancelado' as const, subscriptionEvents: [start] };
const change = subscriptionEvent({ ...active, subscriptionEvents: [start] }, cancelled, now, false)!;
it('ignores earlier cancellations and refuses incomplete history', () => {
  const client = { ...cancelled, subscriptionEvents: [start, change] };
  expect(periodResult([client], now, now + 1)).toMatchObject({ delta: -100, cancellations: 1, churn: 1 });
  expect(periodResult([client], now + 1, now + 20)).toMatchObject({ delta: 0, cancellations: 0, churn: null });
  expect(periodResult([active], now, now + 20)).toMatchObject({ churn: null, delta: null, incomplete: 1 });
});
it('normalizes recurring amounts and records only relevant changes', () => {
  expect(monthly({ ...active, billingCycle: 'YEARLY', setupPrice: 5000 })).toBe(75);
  expect(monthly({ ...active, currentDiscount: 40 })).toBe(60);
  expect(subscriptionEvent({ ...active, subscriptionEvents: [start] }, active, now, false)).toBeUndefined();
});
it('considers paid transactions within the period and filtered clientele', () => {
  const paid = {
    clientId: 'a',
    type: 'INCOME',
    status: 'PAID',
    date: now - 10,
    paymentDate: now,
    amount: 42,
  } as Transaction;
  expect(
    receipts([active], [paid, { ...paid, status: 'PENDING' }, { ...paid, clientId: 'b' }], now, now + 1),
  ).toMatchObject({ total: 42, count: 1 });
});
