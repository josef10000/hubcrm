import type { Item } from '../contract';

// Position the states on a compact tile map, keeping labels readable on mobile.
export const statesBR = [
  ['RR', 'Roraima', 2, 1],
  ['AP', 'Amapá', 4, 1],
  ['AM', 'Amazonas', 2, 2],
  ['PA', 'Pará', 4, 2],
  ['MA', 'Maranhão', 5, 2],
  ['CE', 'Ceará', 7, 2],
  ['RN', 'Rio Grande do Norte', 8, 2],
  ['AC', 'Acre', 1, 3],
  ['RO', 'Rondônia', 2, 3],
  ['MT', 'Mato Grosso', 3, 3],
  ['TO', 'Tocantins', 5, 3],
  ['PI', 'Piauí', 6, 3],
  ['PB', 'Paraíba', 8, 3],
  ['GO', 'Goiás', 4, 4],
  ['DF', 'Distrito Federal', 5, 4],
  ['BA', 'Bahia', 6, 4],
  ['PE', 'Pernambuco', 7, 4],
  ['AL', 'Alagoas', 8, 4],
  ['MS', 'Mato Grosso do Sul', 3, 5],
  ['MG', 'Minas Gerais', 5, 5],
  ['ES', 'Espírito Santo', 6, 5],
  ['SE', 'Sergipe', 7, 5],
  ['SP', 'São Paulo', 4, 6],
  ['RJ', 'Rio de Janeiro', 5, 6],
  ['PR', 'Paraná', 4, 7],
  ['SC', 'Santa Catarina', 4, 8],
  ['RS', 'Rio Grande do Sul', 3, 9],
] as const;
const norm = (s: string) =>
  s
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
const codes = new Map<string, string>();
for (const [code, name] of statesBR) {
  codes.set(code, code);
  codes.set(norm(name), code);
}
export function uf(region: unknown) {
  if (typeof region !== 'string') return '';
  const value = norm(region);
  return codes.get(value) || codes.get(value.match(/[-/,]\s*([A-Z]{2})$/)?.[1] || '') || '';
}
export function regionalStats(contacts: Item[]) {
  const groups = new Map<string, Item[]>();

  let unknown = 0;
  for (const c of contacts) {
    const code = uf(c.region);
    if (!code) unknown++;
    if (!groups.has(code)) groups.set(code, []);
    groups.get(code)!.push(c);
  }
  return { groups, unknown };
}
export function opportunities(rows: Item[]) {
  let pending = 0,
    withoutList = 0,
    confirmed = 0,
    blocked = 0;
  const topics = new Map<string, number>();
  for (const c of rows) {
    if (c.status === 'pending') pending++;
    if (['blocked', 'revoked'].includes(c.status)) blocked++;
    if (c.status !== 'confirmed') continue;
    confirmed++;
    if (!c.listIds?.length) withoutList++;
    for (const tag of new Set<string>(c.tags || [])) topics.set(tag, 1 + (topics.get(tag) || 0));
  }
  const leading = [...topics].sort((a, b) => b[1] - a[1])[0];
  return { pending, confirmed, blocked, withoutList, leading };
}
