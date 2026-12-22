import type { Transaction, Offer } from '@/types';
export type Totals = { income: number; expense: number; recurring: number; entries: number };
const empty = (): Totals => ({ income: 0, expense: 0, recurring: 0, entries: 0 });
export function ledger16(rows: Transaction[], offers: Offer[], start: number, end: number) {
  const byId = new Map(offers.map((o) => [o.id, o]));
  const sectors = new Map<string, Totals>(),
    all = empty();
  let invalid = 0;
  for (const t of rows) {
    if (t.status !== 'PAID') continue;
    const at = t.paymentDate ?? t.date;
    if (
      !Number.isFinite(at) ||
      !Number.isSafeInteger(Math.round(t.amount * 100)) ||
      !['INCOME', 'EXPENSE'].includes(t.type)
    ) {
      invalid++;
      continue;
    }
    if (at < start || at > end) continue;
    const niche = (t.offerId && byId.get(t.offerId)?.productConfig?.businessNiche) || 'Sem nicho vinculado';
    const sector = sectors.get(niche) || empty();
    const value = Math.round(t.amount * 100);
    for (const group of [sector, all]) {
      group.entries++;
      if (t.type === 'INCOME') {
        group.income += value;
        if (t.recurring) group.recurring += value;
      } else group.expense += value;
    }
    sectors.set(niche, sector);
  }
  return { all, sectors: [...sectors].sort((a, b) => b[1].income - a[1].income), invalid };
}
export function model16(
  row: Totals,
  variable: number | null,
  hours: number | null,
  months: number | null,
  renewal: number | null,
) {
  const ratio =
    variable !== null && variable >= 0 && variable <= row.expense && row.income > 0
      ? 1 - variable / row.income
      : null;
  return {
    breakEven: ratio !== null && ratio > 0 && variable !== null ? (row.expense - variable) / ratio : null,
    perHour: hours !== null && hours > 0 ? (row.income - row.expense) / hours : null,
    reserve: months !== null && months > 0 ? row.expense * months : null,
    next: renewal !== null && renewal >= 0 && renewal <= 100 ? (row.recurring * renewal) / 100 : null,
  };
}
export const roi16 = (benefit: number | null, cost: number | null) =>
  benefit !== null && cost !== null && benefit >= 0 && cost > 0 ? (benefit - cost) / cost : null;
