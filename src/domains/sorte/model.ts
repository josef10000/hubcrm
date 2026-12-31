export const portal = 'https://hubsymples-sorte.vercel.app';
export interface Game {
  id: string;
  label: string;
  number: number;
  date: string;
  total: number;
  gaps: number;
  estimate: number | null;
  revenue: number | null;
}
export interface Report {
  updatedAt: string;
  games: Game[];
  source: string;
}

export function parseReport(value: unknown): Report {
  const report = value as Partial<Report> | null;
  const integer = (n: number) => Number.isSafeInteger(n) && n >= 0;
  if (
    !report ||
    typeof report.updatedAt !== 'string' ||
    !Number.isFinite(Date.parse(report.updatedAt)) ||
    !Array.isArray(report.games) ||
    typeof report.source !== 'string' ||
    !report.games.every(
      (g) =>
        g &&
        typeof g.id === 'string' &&
        /^[a-z0-9-]+$/.test(g.id) &&
        typeof g.label === 'string' &&
        typeof g.date === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(g.date) &&
        integer(g.number) &&
        integer(g.total) &&
        integer(g.gaps) &&
        (g.estimate === null || integer(g.estimate)) &&
        (g.revenue === null || integer(g.revenue)),
    ) ||
    new Set(report.games.map((g) => g.id)).size !== report.games.length
  )
    throw Error('Resumo inválido');
  return report as Report;
}

export function cents(input: string) {
  const clean = input.trim();
  if (!/^\d{1,10}([,.]\d{1,2})?$/.test(clean)) return null;
  const [whole, decimal = ''] = clean.split(/[,.]/);
  return Number(whole) * 100 + Number(decimal.padEnd(2, '0'));
}

export const money = (amount: number | null) =>
  amount === null
    ? 'Não informado'
    : (amount / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
