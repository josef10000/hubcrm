import { uf } from './region';
import type { Item } from '../contract';
export const states: Record<string, string> = {
  pending: 'Aguardando confirmação',
  confirmed: 'Confirmado',
  revoked: 'Descadastrado',
  blocked: 'Bloqueado',
};
export const tagsOf = (value: string) =>
  [
    ...new Set(
      value
        .split(',')
        .map((s) => s.trim().slice(0, 50))
        .filter(Boolean),
    ),
  ].slice(0, 20);
export function match(c: Item, filter: Record<string, string> | Item) {
  const s = filter.kind === 'segment' ? filter.rule : filter;
  if (!s || typeof s !== 'object' || Array.isArray(s)) return false;
  return (
    (!s.uf || uf(c.region) === s.uf) &&
    (!s.status || s.status === c.status) &&
    (!s.source || c.source === s.source) &&
    (!s.tag || c.tags?.includes(s.tag)) &&
    (!s.listId || c.listIds?.includes(s.listId))
  );
}
export function download(text: string, file: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  a.download = file + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
