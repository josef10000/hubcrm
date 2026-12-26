import type { Snapshot60 } from './progression60';

export const landmarks = {
  store: 'Primeira venda · loja da praça',
  arcade: '100 vendas · galeria comercial',
  district: 'Novo nicho · bairro criativo',
  port: 'Produto internacional · terminal',
  tower: 'Meta atingida · torre financeira',
  wing: 'Equipe ampliada · novo anexo',
  festival: 'Aniversário · festival na praça',
};
export type Landmark = keyof typeof landmarks;
type Dates = Partial<Record<Landmark, string>>;
export type Chronicle = {
  enabled: boolean;
  foundation: string;
  blocked: Landmark[];
  dates: Dates;
  team?: number;
};
export function dateOk(d: unknown): d is string {
  return (
    typeof d === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(d) &&
    Number.isFinite(Date.parse(d)) &&
    new Date(d).toISOString().startsWith(d)
  );
}
export function restoreChronicle(raw: Partial<Chronicle> | null): Chronicle {
  const keys = Object.keys(landmarks) as Landmark[];
  return {
    enabled: raw?.enabled !== false,
    foundation: dateOk(raw?.foundation) ? raw.foundation : '',
    blocked: keys.filter((k) => Array.isArray(raw?.blocked) && raw.blocked.includes(k)),
    dates: Object.fromEntries(keys.filter((k) => dateOk(raw?.dates?.[k])).map((k) => [k, raw?.dates?.[k]])),
    team:
      typeof raw?.team === 'number' && Number.isSafeInteger(raw.team) && raw.team > 0 ? raw.team : undefined,
  };
}
export function observeChronicle(
  previous: Chronicle,
  history: Snapshot60[],
  day: string,
  niches: number,
  team: number,
): Chronicle {
  const dates = { ...previous.dates };
  if (!dateOk(day)) return previous;
  let sum = 0;
  const daily = new Map<string, Snapshot60>();
  for (const row of history) if (dateOk(row.day) && row.day <= day) daily.set(row.day, row);
  for (const row of [...daily.values()].sort((a, b) => a.day.localeCompare(b.day))) {
    if (row.goals > 0) dates.tower ??= row.day;
    if (!row.sales || row.sales < 1 || !Number.isSafeInteger(row.sales)) continue;
    sum += row.sales;
    dates.store ??= row.day;
    if (sum >= 100) dates.arcade ??= row.day;
  }
  if (niches > 0) dates.district ??= day;
  if (previous.team && team > previous.team) dates.wing ??= day;
  if (isFestival(previous.foundation, day)) dates.festival ??= day;
  return { ...previous, team: team > 0 ? team : previous.team, dates };
}
function isFestival(founded: string, day: string) {
  return dateOk(founded) && founded.slice(0, 4) < day.slice(0, 4) && founded.slice(5) === day.slice(5);
}
export function activeLandmarks(c: Chronicle, day: string) {
  return (Object.keys(c.dates) as Landmark[]).filter(
    (k) =>
      c.enabled &&
      !c.blocked.includes(k) &&
      !!c.dates[k] &&
      c.dates[k]! <= day &&
      (k !== 'festival' || isFestival(c.foundation, day)),
  );
}
