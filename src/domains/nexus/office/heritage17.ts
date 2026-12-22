import { useCallback, useEffect, useState } from 'react';
import type { CityData60 } from './cityTypes60';

// Record dates and identifiers only, with no order, agent, product or customer data.
export const badges17 = {
  sale: 'Venda confirmada',
  thousand: 'R$ 1 mil',
  ten: 'R$ 10 mil',
  hundred: 'R$ 100 mil',
  million: 'R$ 1 milhão',
  portfolio: 'Produto ativo',
  team: 'Execução de agente concluída',
  campaign: 'Campanha com cliques',
  archive: 'Acervo em expansão',
  software: 'Software ativo',
  physical: 'Primeiro produto físico observado',
  course: 'Curso ativo',
};
const cases = [
  'sale',
  'thousand',
  'ten',
  'hundred',
  'million',
  'portfolio',
  'team',
  'campaign',
  'archive',
] as const;
type Badge = keyof typeof badges17;
export type Heritage = Partial<Record<Badge, string>>;
export const thresholds = [1, 100000, 1000000, 10000000, 100000000];
export function revenueBadges(cents: number, on: string): Heritage {
  if (!Number.isSafeInteger(cents) || cents <= 0) return {};
  return Object.fromEntries(thresholds.flatMap((n, i) => (cents >= n ? [[cases[i], on]] : [])));
}
function day(s: unknown): s is string {
  return (
    typeof s === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().startsWith(s)
  );
}
export function observeCity(data?: CityData60): Heritage {
  if (!data || !day(data.period)) return {};
  const event: Heritage = {};
  const active = data.products.filter((p) => p.active);
  if (active.length) event.portfolio = data.period;
  if (active.some((p) => p.kind === 'saas')) event.software = data.period;
  if (active.some((p) => p.kind === 'physical')) event.physical = data.period;
  if (active.some((p) => p.kind === 'course')) event.course = data.period;
  if (active.length >= 6) event.archive = data.period;
  if (data.sales && data.sales > 0) event.sale = data.period;
  const cents = data.products.reduce(
    (sum, p) => sum + (Number.isFinite(p.revenue) && p.revenue! > 0 ? Math.round(p.revenue! * 100) : 0),
    0,
  );
  return { ...event, ...revenueBadges(cents, data.period) };
}
export function mergeArchive(...samples: unknown[]): Heritage {
  const out: Heritage = {};
  for (const sample of samples) {
    if (!sample || typeof sample !== 'object' || Array.isArray(sample)) continue;
    for (const k of Object.keys(badges17) as Badge[]) {
      const date = (sample as Heritage)[k];
      if (day(date) && (!out[k] || date < out[k]!)) out[k] = date;
    }
  }
  return out;
}
function read(key: string) {
  try {
    return mergeArchive(JSON.parse(localStorage.getItem(key) || '{}'));
  } catch {
    return {};
  }
}
export function useHeritage17(scope: string, data?: CityData60) {
  const key = scope ? 'hub.museum.17:' + scope : '';
  const [saved, set] = useState({ key: '', history: {} as Heritage });
  const [transient, temporary] = useState(false);
  const record = useCallback(
    (events: Heritage) => {
      if (!key) return;
      const next = mergeArchive(read(key), events);
      try {
        localStorage.setItem(key, JSON.stringify(next));
        temporary(false);
      } catch {
        temporary(true);
      }
      set((old) => ({ key, history: mergeArchive(old.key === key ? old.history : {}, next) }));
    },
    [key],
  );
  useEffect(() => {
    if (!key) return;
    record(observeCity(data));
    const sync = (event: StorageEvent) => {
      if (event.key === key) set({ key, history: read(key) });
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [key, data, record]);
  const history: Heritage = key && key === saved.key ? saved.history : {};
  return { history, record, transient, unlocked: key ? cases.map((k) => !!history[k]) : undefined };
}
export type Museum17 = ReturnType<typeof useHeritage17>;

export const declared17={
 founding:'Fundação da empresa',international:'Primeira venda internacional',autonomous:'Primeiro agente autônomo',retirement:'Primeiro produto descontinuado',brand:'Nova identidade visual'
}
export type Declaration=keyof typeof declared17
export function personalEvents(raw:unknown,today:string){
 const rows:Partial<Record<Declaration,string>>={}
 if(raw && typeof raw==='object')for(const k of Object.keys(declared17) as Declaration[]){
 const value=(raw as Record<string,unknown>)[k]
 if(day(value)&&value<=today)rows[k]=value
 }
 return rows
}
