import { annexes, corporate78, mei78, simples78, type Annex } from './regimes78.js';
import { factor78 } from './mei78.js';

// Date coverage of the reviewed examples, not the full legal lifetime of each statute.
// A new table needs a separate interval and regression cases before becoming selectable.
const coverage = [{ id: 'BR-2026.1', start: '2026-01', end: '2026-12' }] as const;
export function version148(month: string) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(month)
    ? coverage.find((v) => v.start <= month && month <= v.end)
    : undefined;
}
function check(month: string, ...amounts: number[]) {
  if (!version148(month)) throw Error('Sem tabela revisada para esta competência.');
  if (amounts.some((x) => !Number.isSafeInteger(x) || x < 0 || x >= 1e12))
    throw Error('Revise os valores em reais.');
}
function percent(base: number, bp: number) {
  if (!Number.isSafeInteger(bp) || bp < 0 || bp > 10000) throw Error('Use uma taxa entre 0 e 100%.');
  return Number((BigInt(base) * BigInt(bp) + 5000n) / 10000n);
}
export function meiPlan148(month: string, opening: string, through: number, monthly: number) {
  check(month, through, monthly);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(opening) || opening > month)
    throw Error('Confira a competência de abertura.');
  const year = month.slice(0, 4),
    first = opening.startsWith(year) ? Number(opening.slice(5)) : 1;
  const { limit } = mei78(first, through);
  const remaining = 12 - Number(month.slice(5)),
    forecast = through + remaining * monthly;
  const crossing = (threshold: number) => {
    if (through > threshold) return 'já excedido';
    if (forecast <= threshold) return 'sem excesso até dezembro';
    const number = 12 - remaining + Math.floor((threshold - through) / monthly) + 1;
    return year + '-' + String(number).padStart(2, '0');
  };
  const threshold = (limit * 6) / 5;
  return {
    limit,
    threshold,
    forecast,
    crossing: crossing(limit),
    crossing20: crossing(threshold),
    effect:
      forecast > threshold
        ? opening.startsWith(year)
          ? opening
          : year + '-01'
        : forecast > limit
          ? String(Number(year) + 1) + '-01'
          : null,
  };
}
export function segregated148(
  month: string,
  rbt12: number,
  fs12: number,
  bases: Record<Annex, number>,
  subject: number,
) {
  check(month, rbt12, fs12, subject, ...annexes.map((a) => bases[a]));
  const factor = factor78(rbt12, fs12);
  const selected = factor >= 28 ? 'III' : 'V';
  const rows = annexes
    .map((a) => {
      const amount = bases[a] + (selected === a ? subject : 0);
      return { annex: a, amount, estimate: simples78(a, rbt12, amount) };
    })
    .filter((x) => x.amount > 0);
  const total = rows.reduce((v, x) => v + x.estimate.amount, 0);
  return { selected, rows, total, factor, missingPayroll: Math.max(0, Math.ceil((rbt12 * 28) / 100) - fs12) };
}
export function bases148(
  month: string,
  mode: 'presumed' | 'actual',
  revenueOrProfit: number,
  ir: number,
  cs: number,
  irMinus: number,
  csMinus: number,
) {
  check(month, Math.abs(revenueOrProfit), ir, cs, irMinus, csMinus);
  const quarter = Number(month.slice(5));
  if (quarter % 3 !== 0) throw Error('Selecione a competência de encerramento do trimestre.');
  if (mode === 'presumed' && revenueOrProfit < 0) throw Error('Receita inválida.');
  const adjusted =
    mode === 'presumed'
      ? [percent(revenueOrProfit, ir) + irMinus, percent(revenueOrProfit, cs) + csMinus]
      : [revenueOrProfit + ir - irMinus, revenueOrProfit + cs - csMinus];
  return {
    irBase: adjusted[0],
    csBase: adjusted[1],
    ...corporate78(Math.max(0, adjusted[0]), Math.max(0, adjusted[1]), 3),
  };
}
export function transition148(
  month: string,
  regime: string,
  base: number,
  ibs: number,
  cbs: number,
  creditIBS: number,
  creditCBS: number,
) {
  check(month, base, creditIBS, creditCBS);
  if (!['Lucro Presumido', 'Lucro Real', 'Lucro Arbitrado'].includes(regime))
    throw Error(
      'Confira o regime. As alíquotas transitórias de 2026 não se aplicam às operações de optantes pelo Simples.',
    );
  const balance = (rate: number, credit: number) => {
    const debit = percent(base, rate);
    return { debit, after: Math.max(0, debit - credit), unused: Math.max(0, credit - debit) };
  };
  return { ibs: balance(ibs, creditIBS), cbs: balance(cbs, creditCBS) };
}
