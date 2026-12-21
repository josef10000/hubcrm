import { getMonthlySummary, shiftMonth, type LedgerEntry } from '../ledger';
import { monthDay, monthDayCount, simulateIndependence } from './analysisUtils';
import type { Asset, ReportSettings } from './analysisData';
export function dividendDate(asset: Pick<Asset, 'dividendDay'>, month: string) {
  return monthDay(month, Math.min(asset.dividendDay, monthDayCount(month)));
}
export function costHistory(entries: LedgerEntry[], month: string, annualInflation: number) {
  const [year, index] = month.split('-').map(Number);
  const length = Math.min(12, (year - 1900) * 12 + index);
  const paid = entries.filter((e) => e.status !== 'pending' && !e.deletedAt);
  return Array.from({ length }, (_, i) => {
    const age = length - i - 1;
    const period = shiftMonth(month, -age);
    const { incomeCents, expenseCents } = getMonthlySummary(period, paid);
    const factor = (1 + annualInflation / 100) ** (age / 12);
    return {
      period,
      incomeCents,
      expenseCents,
      realIncome: Math.round(incomeCents * factor),
      realCost: Math.round(expenseCents * factor),
    };
  }).filter((row) => row.incomeCents || row.expenseCents);
}
export function freedom(
  settings: ReportSettings,
  liquid: number,
  invested: number,
  cost: number,
  purchase: number,
) {
  const target =
    cost && settings.withdrawalPercent > 0 ? Math.ceil((cost * 1200) / settings.withdrawalPercent) : 0;
  const months = (start: number) =>
    simulateIndependence(start, settings.monthlyContributionCents, settings.annualRealReturnPercent, target);
  const available = liquid + invested;
  const remaining = available - purchase;
  return {
    target,
    runway: cost > 0 ? Math.max(0, liquid) / cost : null,
    remaining,
    before: months(available),
    after: remaining < 0 ? null : months(remaining),
  };
}
