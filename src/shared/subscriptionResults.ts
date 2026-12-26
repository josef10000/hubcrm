import type { Client, Transaction } from '@/types';
import { timestampToMillis } from '@shared/timestamps';

type Snapshot = Partial<Client>;
export function monthly(c: Snapshot) {
  if (c.isCourtesy) return 0;
  const price = c.customMonthlyPrice ?? c.planPrice;
  if (price == null || !Number.isFinite(price) || price < 0) return null;
  // Annual plans charge nine months + a single setup. Setup isn't recurring.
  const discount =
    c.isCombo || !Number.isFinite(c.currentDiscount)
      ? 0
      : Math.min(price * 0.5, Math.max(0, c.currentDiscount ?? 0));
  return c.billingCycle === 'YEARLY' ? (price * 9) / 12 : price - discount;
}
export function subscriptionEvent(before: Snapshot | undefined, c: Snapshot, at: number, created: boolean) {
  if (!c.status) return;
  if (
    before?.subscriptionEvents?.length &&
    before.status === c.status &&
    before.plan === c.plan &&
    monthly(before) === monthly(c)
  )
    return;
  return {
    at,
    status: c.status,
    monthly: monthly(c),
    plan: c.plan || '',
    baseline: !created && !before?.subscriptionEvents?.length,
  };
}
export function periodResult(clients: Client[], start: number, end: number) {
  let added = 0,
    opening = 0,
    lost = 0,
    delta = 0,
    incomplete = 0,
    missingAmount = false,
    cancellations = 0;
  for (const c of clients) {
    const created = timestampToMillis(c.createdAt);
    if (created >= end) continue;
    if (created >= start) added++;
    const all = (c.subscriptionEvents || []).slice().sort((a, b) => a.at - b.at);
    let prior = all.filter((e) => e.at < start).at(-1);
    const period = all.filter((e) => e.at >= start && e.at < end);
    if (
      (!prior && (!created || created < start || !period.length || period[0].baseline)) ||
      all.at(-1)?.status !== c.status ||
      all.at(-1)?.monthly !== monthly(c)
    ) {
      incomplete++;
      continue;
    }
    const initial = prior?.status === 'Ativo';
    if (initial) opening++;
    let left = false;
    for (const event of period) {
      const old = prior?.status === 'Ativo' ? prior.monthly : 0;
      const current = event.status === 'Ativo' ? event.monthly : 0;
      if (old === null || current === null) missingAmount = true;
      else delta += current - old;
      if (event.status === 'Cancelado' && prior && prior.status !== 'Cancelado') {
        cancellations++;
        if (initial && !left) {
          lost++;
          left = true;
        }
      }
      prior = event;
    }
  }
  return {
    added,
    opening,
    lost,
    incomplete,
    cancellations,
    churn: !opening || incomplete ? null : lost / opening,
    delta: missingAmount || incomplete ? null : delta,
  };
}
export function receipts(clients: Client[], ledger: Transaction[], start: number, end: number) {
  const ids = new Set(clients.map((c) => c.id));
  const buyers = new Map<string, number>();
  let total = 0,
    count = 0;
  for (const t of ledger) {
    const date = t.paymentDate || t.date;
    if (
      !t.clientId ||
      !ids.has(t.clientId) ||
      t.type !== 'INCOME' ||
      t.status !== 'PAID' ||
      !(date >= start && date < end) ||
      !Number.isFinite(t.amount)
    )
      continue;
    total += t.amount;
    count++;
    buyers.set(t.clientId, (buyers.get(t.clientId) || 0) + 1);
  }
  return { total, count, buyers: buyers.size, repeated: [...buyers.values()].filter((n) => n > 1).length };
}
