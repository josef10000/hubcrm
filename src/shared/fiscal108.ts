import { year78, type Month78 } from './mei78.js';
import type { Book } from './books58.js';
export type Company108 = { company: string; name: string; favorite: boolean };
export type Directory108 = { items: Company108[]; preferred: string };
export function remember108(d: Directory108, company: string, action: string, name = '') {
  const old = d.items.find((i) => i.company === company);
  const entry = {
    company,
    name: name || old?.name || '',
    favorite: action === 'star' ? !old?.favorite : action === 'default' || !!old?.favorite,
  };
  const items = d.items.filter((i) => i.company !== company);
  if (action !== 'forget') items.unshift(entry);
  const favorites = items.filter((i) => i.favorite);
  if (favorites.length > 30) throw Error('Limite de 30 favoritos.');
  const preferred =
    action === 'default'
      ? company
      : d.preferred === company && (action === 'forget' || action === 'unset' || !entry.favorite)
        ? ''
        : d.preferred;
  return { preferred, items: [...favorites, ...items.filter((i) => !i.favorite).slice(0, 10)] };
}
export function annual108(rows: Month78[], company: string, year: string) {
  const start = rows[0]?.opening;
  if (!start || start.slice(0, 4) > year) throw Error('Confira a abertura e os relatórios do ano.');
  const data = year78(rows, start, year + '-12');
  const pending = rows
    .filter((r) => !r.closed || r.report.incidence === 'A confirmar' || r.month < start.slice(0, 7))
    .map((r) => r.month);
  const blockers = [...data.missing, ...data.conflicts, ...pending];
  const [a, b, ...other] = data.amounts;
  const declaration = {
    cnpjCompleto: company,
    anoCalendario: Number(year),
    declaracao: {
      valorReceitaComercio: other.reduce((n, v) => n + v, 0) / 100,
      valorReceitaServico: (a + b) / 100,
      indicadorEmpregado: data.employees,
    },
  };
  return {
    declaration,
    blockers,
    gross: data.gross,
    excess: data.gross > data.limit,
    versions: rows.map((r) => [r.month, r.version]),
  };
}
export function forecast108(month: string, base: number, growth: number, rate: number) {
  return Array.from({ length: 12 }, (_, i) => {
    const date = new Date(month + '-01T12:00:00Z');
    date.setUTCMonth(date.getUTCMonth() + i + 1);
    const revenue = Math.round(base * (1 + growth / 100) ** i);
    return { month: date.toISOString().slice(0, 7), revenue, tax: Math.round((revenue * rate) / 100) };
  });
}
export function calendar108(b: Book) {
  return [
    ...b.duties.map((d) => ({ date: d.date, name: d.name, state: d.paid ? 'Pago' : 'Em aberto' })),
    ...(b.fiscal || [])
      .filter((i) => i.area === 'task')
      .map(({ values: v }) => ({ date: v[2], name: v[1], state: v[3] })),
  ].sort((a, b) => a.date.localeCompare(b.date));
}
export function segregate108(book: Book, month: string) {
  const revenue: Record<string, number> = {};
  let unclassified = 0;
  const products = new Map<string, string[][]>();
  for (const i of book.fiscal || []) {
    if (i.area !== 'product') continue;
    const k = JSON.stringify([i.values[0], i.values[1]]);
    const options = products.get(k) || [];
    options.push(i.values);
    products.set(k, options);
  }
  for (const e of book.entries) {
    const value = (Number(e.credit.startsWith('4.1.')) - Number(e.debit.startsWith('4.1.'))) * e.amount;
    if (!value) continue;
    const candidates = products.get(JSON.stringify([e.product, e.line]));
    const p = candidates?.length === 1 ? candidates[0] : undefined;
    if (!p || p[1] !== e.line) unclassified++;
    const label = p && p[1] === e.line ? [e.line, p[2], p[5], p[6]].join(' · ') : 'Revisar · ' + e.line;
    revenue[label] = (revenue[label] || 0) + value;
  }
  return {
    month,
    revenue,
    unclassified,
    regime: book.regime,
    closed: book.closed,
    version: book.version,
    partners: book.fiscal?.filter((i) => i.area === 'partner').length || 0,
  };
}
