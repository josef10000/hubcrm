import type { Transaction } from '@/types';
import type { LedgerEntry } from '../personal/ledger';
import type { Asset } from '../personal/analysis/analysisData';
import { remainingDebt, type DebtPlan } from '../personal/planning/planningModel';

type AssetRow = Pick<
  Asset,
  'name' | 'kind' | 'category' | 'purchaseCents' | 'acquiredOn' | 'costBasisEstimated' | 'ticker' | 'issuer'
>;

export function organize148(year: string, entries: LedgerEntry[], assets: AssetRow[], debts: DebtPlan[]) {
  const incomes = new Map<string, LedgerEntry[]>(),
    expenses = new Map<string, LedgerEntry[]>();
  let pending = 0,
    income = 0,
    reimbursements = 0;
  for (const entry of entries) {
    if (entry.deletedAt || !entry.date.startsWith(year + '-')) continue;
    if (entry.status === 'pending') {
      pending++;
      continue;
    }
    const received = entry.kind === 'income';
    if (!received && (!entry.taxDeductionCategory || !['purchase', 'expense'].includes(entry.kind))) continue;
    if (received) income += entry.amountCents;
    if (!received && entry.reimbursement) reimbursements++;
    const group = received ? incomes : expenses;
    const label = (received ? entry.category : entry.taxDeductionCategory)?.trim() || 'A classificar';
    const list = group.get(label) || [];
    list.push(entry);
    group.set(label, list);
  }
  const end = year + '-12-31';
  const candidates = assets.filter((a) => a.acquiredOn <= end);
  return {
    income,
    pending,
    reimbursements,
    incomes: Array.from(incomes),
    expenses: Array.from(expenses),
    investments: candidates.filter((a) => a.kind === 'investment'),
    assets: candidates.filter((a) => a.kind !== 'investment'),
    debts: debts
      .filter((d) => d.kind === 'debt' && d.date <= end)
      .map((d) => ({ ...d, remaining: remainingDebt(d) })),
  };
}

export function links148(month: string, personal: LedgerEntry[], business: Transaction[]) {
  const key = (date: string, cents: number) => date + '_' + cents;
  const bucket = new Map<string, { personal: LedgerEntry[]; business: Transaction[] }>();
  for (const p of personal) {
    if (
      p.deletedAt ||
      p.status === 'pending' ||
      !p.date.startsWith(month + '-') ||
      !['income', 'expense'].includes(p.kind) ||
      p.amountCents <= 0
    )
      continue;
    const k = key(p.date, p.kind === 'income' ? p.amountCents : -p.amountCents);
    if (!bucket.has(k)) bucket.set(k, { personal: [], business: [] });
    bucket.get(k)!.personal.push(p);
  }
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' });
  for (const t of business) {
    if (t.status !== 'PAID' || !(t.amount > 0) || !Number.isFinite(t.paymentDate || t.date)) continue;
    const date = day.format(t.paymentDate || t.date);
    bucket.get(key(date, Math.round(t.amount * 100) * (t.type === 'INCOME' ? -1 : 1)))?.business.push(t);
  }
  return Array.from(bucket.values())
    .filter((b) => b.business.length > 0)
    .map((b) => ({ ...b, ambiguous: b.personal.length !== 1 || b.business.length !== 1 }));
}

export function gain148(values: string[]) {
  if (values.length !== 3 || values.some((v) => !/^\d{1,10}([.,]\d{1,2})?$/.test(v))) return null;
  const [proceeds, basis, fees] = values.map((v) => Math.round(Number(v.replace(',', '.')) * 100));
  return proceeds - basis - fees;
}
