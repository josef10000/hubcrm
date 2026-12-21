import type { MonthTotals } from '../hooks/useExecutiveCash';
import type { GrowthOverview } from '@/shared/growth/contracts';
import type { GlobeSale } from '../hooks/useGlobeSales';

export function monthlyPulse({
  daily,
  costs,
  today,
  income,
  balance,
}: Pick<MonthTotals, 'daily' | 'costs' | 'today' | 'income' | 'balance'>) {
  const date = new Date(today);
  const length = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const days = daily.length - 1;
  const projection =
    days >= 3 ? Math.round(income + ((income - daily[days]) * (length - daily.length)) / days) : null;
  const alerts: string[] = [];
  const week = (values: number[], offset: number) =>
    values.slice(days - offset - 7, days - offset).reduce((a, b) => a + b, 0);
  if (balance < 0) alerts.push('Despesas acima das receitas no mês');
  if (days >= 14) {
    for (const [values, label, sign] of [
      [daily, 'Queda na receita', -1],
      [costs, 'Aumento nas despesas', 1],
    ] as const) {
      const prior = week(values, 7);
      const recent = week(values, 0);
      const delta = sign * (recent - prior);
      if (prior > 0 && delta >= 0.2 * prior)
        alerts.push(label + ' de ' + Math.round((100 * delta) / prior) + '%');
      else if (sign === 1 && prior === 0 && recent > 0) alerts.push('Despesas após uma semana sem gastos');
    }
  }
  return { projection, alerts, comparable: days >= 14 };
}

export function conversionPaths(data: Pick<GrowthOverview, 'sessions' | 'orders'>, sales: GlobeSale[]) {
  const visitors = new Map(data.orders.map((o) => [o.id, o.visitorKey]));
  const sessions = new Map<string, typeof data.sessions>();
  for (const row of data.sessions) {
    if (!row.visitorKey) continue;
    const group = sessions.get(row.visitorKey) ?? [];
    group.push(row);
    sessions.set(row.visitorKey, group);
  }
  return sales.flatMap((sale) => {
    const key = visitors.get(sale.id);
    const matches = key
      ? sessions.get(key)?.filter((row) => row.firstAt > 0 && row.firstAt <= sale.paidAt)
      : undefined;
    if (!matches?.length) return [];
    const first = matches.reduce((a, b) => (a.firstAt <= b.firstAt ? a : b));
    const completed = matches.filter((s) => s.lastAt <= sale.paidAt && s.lastAt >= s.firstAt);
    return [
      {
        id: sale.id,
        source: first.source || 'Origem desconhecida',
        lead: completed.some((s) => s.steps.lead_created),
        checkout: completed.some((s) => s.steps.checkout_started),
        minutes: Math.floor((sale.paidAt - first.firstAt) / 60000),
        region:
          sale.regionLat != null && sale.regionLon != null
            ? { lat: sale.regionLat, lon: sale.regionLon }
            : undefined,
      },
    ];
  });
}
