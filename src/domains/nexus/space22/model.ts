import type { NexusNote, NexusTask, PersonalGoal, PersonalLink, NexusBook } from '@store/useNexusStore';
export function safeWeb(input: string) {
  const s = input.trim();
  if (!s || /\s/.test(s)) return '';
  try {
    const url = new URL(/^[\w+.-]+:/.test(s) ? s : 'https://' + s);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password && url.hostname
      ? url.href
      : '';
  } catch {
    return '';
  }
}
export const sections = {
  home: 'Meu espaço',
  notes: 'Notas',
  library: 'Biblioteca',
  tasks: 'Tarefas',
  goals: 'Metas',
  links: 'Favoritos',
} as const;
export type Tab = keyof typeof sections;
export const where = (tab: Tab, item = '', pane = '') =>
  '/workspace?' + new URLSearchParams({ tab, ...(item ? { item } : {}), ...(pane ? { pane } : {}) });
export const dateKey = (date = new Date()) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
export const shortDate = (key?: string) => (key ? key.split('-').reverse().join('/') : '');
export const progress = (g: PersonalGoal) =>
  g.target > 0 ? Math.min(100, Math.max(0, Math.round((100 * g.current) / g.target))) : 0;
export const active = <T extends { trashedAt?: number }>(list: T[]) => list.filter((item) => !item.trashedAt);
export const byDeadline = (a: NexusTask, b: NexusTask) =>
  Number(a.completed) - Number(b.completed) ||
  Number(!!b.priority) - Number(!!a.priority) ||
  (a.due || '9999').localeCompare(b.due || '9999');
export function revisions(n: NexusNote) {
  const history = [{ title: n.title, content: n.content, at: n.updatedAt }, ...(n.history || [])].slice(0, 8);
  while (history.length > 0 && JSON.stringify(history).length > 120000) history.pop();
  return history;
}
export function memoryCandidate(n: NexusNote) {
  return n.aiConsentAt && !n.trashedAt
    ? {
        type: 'personal_note',
        version: 1,
        id: n.id,
        title: n.title,
        content: n.content,
        consentAt: n.aiConsentAt,
        updatedAt: n.updatedAt,
      }
    : null;
}
export type Resource = { key: string; name: string; type: string; href: string };
export function resources(
  notes: NexusNote[],
  tasks: NexusTask[],
  goals: PersonalGoal[],
  links: PersonalLink[],
  books: NexusBook[],
): Resource[] {
  const item = (tab: Tab, id: string, name: string) => ({
    key: tab + '/' + id,
    name,
    type: sections[tab],
    href: where(tab, id),
  });
  return [
    ...active(notes).map((n) => item('notes', n.id, n.title)),
    ...active(tasks).map((n) => item('tasks', n.id, n.label)),
    ...active(goals).map((n) => item('goals', n.id, n.label)),
    ...active(links).map((n) => item('links', n.id, n.label)),
    ...books.map((n) => item('library', n.id, n.title)),
  ];
}

// Compare plain records from two independent Firestore snapshots, regardless of field order.
export function sameRecord(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) || Array.isArray(b))
    return (
      Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => sameRecord(v, b[i]))
    );
  if (a instanceof Date || b instanceof Date)
    return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
  if ('isEqual' in a && typeof a.isEqual === 'function') return a.isEqual(b);
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => Object.hasOwn(b, k) && sameRecord(Reflect.get(a, k), Reflect.get(b, k)))
  );
}
