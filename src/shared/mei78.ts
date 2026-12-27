import { z } from 'zod';
import { mei78 } from './regimes78.js';
export const bands78 = [
  'Serviços com nota',
  'Serviços sem nota',
  'Revenda com nota',
  'Revenda sem nota',
  'Indústria com nota',
  'Indústria sem nota',
];
export const reportSchema = z.object({
  amounts: z.array(z.number().int().min(0).max(99999999999)).length(6),
  employees: z.boolean(),
  incidence: z.enum(['ISS', 'ICMS', 'ISS e ICMS', 'A confirmar']),
  plans: z
    .array(z.string().regex(/^[a-z0-9/-]{1,20}$/))
    .max(16)
    .optional(),
  activity: z.string().trim().min(1).max(120),
});
export type MeiReport = z.infer<typeof reportSchema>;
export type Month78 = { month: string; report: MeiReport; opening: string; closed: boolean; version: number };
export const sum78 = (r: MeiReport) => r.amounts.reduce((s, n) => s + n, 0);
export function das78(month: string, mode: MeiReport['incidence']) {
  if (!month.startsWith('2026-') || mode === 'A confirmar') return null;
  return 8105 + (mode.includes('ISS') ? 500 : 0) + (mode.includes('ICMS') ? 100 : 0);
}
export function year78(rows: Month78[], opening: string, month: string) {
  const start = opening.slice(0, 4) === month.slice(0, 4) ? Number(opening.slice(5, 7)) : 1;
  const missing: string[] = [],
    conflicts: string[] = [];
  let gross = 0,
    first = '',
    employees = false;
  const amounts = bands78.map(() => 0);
  const { limit } = mei78(start, 0);
  for (let i = start; i <= Number(month.slice(-2)); i++) {
    const key = month.slice(0, 5) + String(i).padStart(2, '0');
    const row = rows.find((v) => v.month === key);
    if (!row) {
      missing.push(key);
      continue;
    }
    if (row.opening !== opening) conflicts.push(key);
    gross += sum78(row.report);
    employees ||= row.report.employees;
    row.report.amounts.forEach((x, j) => (amounts[j] += x));
    if (!first && gross > limit) first = key;
  }
  const partial = missing.length + conflicts.length > 0;
  return {
    amounts,
    employees,
    gross,
    limit,
    missing,
    conflicts,
    partial,
    first,
    room: limit - gross,
    excess: gross * 5 > limit * 6 ? 'above' : gross > limit ? 'within' : 'none',
  };
}
export function factor78(revenue: number, payroll: number) {
  if (![revenue, payroll].every((n) => Number.isSafeInteger(n) && n >= 0 && n < 1e12))
    throw Error('Bases inválidas');
  return payroll === 0 ? 1 : revenue === 0 ? 28 : Math.floor((payroll * 100) / revenue);
}

// A planning scenario only. These inputs are never posted to the ledger.
export function salesPlan78(products: number, units: number, price: number) {
  if (![products, units, price].every((x) => Number.isSafeInteger(x) && x > 0)) return null;
  const daily = products * units * price;
  if (!Number.isSafeInteger(daily * 365)) return null;
  return { daily, month: daily * 30, year: daily * 365, over: Math.floor(8100000 / daily) + 1 };
}
