import type { Transaction } from '@/types';

export function previousMonthPayments(
  rows: Pick<Transaction, 'status' | 'date' | 'paymentDate' | 'type' | 'amount' | 'gatewayFee' | 'netAmount'>[],
  now: Date,
) {
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
  const end = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  let count = 0,
    previous = 0,
    costCents = 0;
  for (const row of rows) {
    const at = row.paymentDate ?? row.date;
    if (row.status !== 'PAID' || at < start || at >= end) continue;
    if (row.type === 'INCOME') previous += cents(row.netAmount ?? row.amount - (row.gatewayFee ?? 0));
    else if (row.type === 'EXPENSE') {
      costCents += cents(row.amount);
      previous -= cents(row.amount);
    } else continue;
    count++;
  }
  return { count, previous, costs: costCents / 100 };
}
export type Projection = { label: string; inflow: number; outflow: number };
type Assumptions = {
  cash: number;
  floor: number;
  tax: number;
  payout: number;
  months: number;
};
const cents = (amount: number) => Math.round(amount * 100);
export function businessPlan(rows: Projection[], assumptions: Assumptions) {
  const { cash, floor, tax, payout, months } = assumptions;
  const initial = cents(cash);
  let balance = initial;
  let taxTotal = 0;
  let expenses = 0;
  const series = rows.map((row) => {
    const revenue = cents(row.inflow);
    const levy = Math.round((revenue * tax) / 100);
    const cost = Math.max(cents(row.outflow), cents(floor));
    taxTotal += levy;
    expenses += cost + levy;
    balance += revenue - cost - levy;
    return { label: row.label, balance, levy, cost };
  });
  const reserve = rows.length ? Math.ceil((expenses * months) / rows.length) : 0;
  const profit = balance - initial;
  const distributable = Math.max(0, Math.min(profit, balance - reserve));
  return {
    series,
    reserve,
    profit,
    taxTotal,
    distribution: Math.floor((distributable * payout) / 100),
    danger: initial < 0 ? 'Agora' : series.find((row) => row.balance < 0)?.label,
  };
}
export function groupWorth(cash: number, assets: number, liabilities: number, others: number[]) {
  return cash + assets - liabilities + others.reduce((total, item) => total + item, 0);
}

// Uma data de vencimento sem horário representa o dia local, inclusive no primeiro dia do mês.
export function dueOffset(value: string | number | undefined, today: Date) {
  if (value === undefined || value === '') return null;
  const due = new Date(
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value + 'T00:00:00' : value,
  );
  if (!Number.isFinite(due.getTime())) return null;
  return Math.max(0, (due.getFullYear() - today.getFullYear()) * 12 + due.getMonth() - today.getMonth());
}
