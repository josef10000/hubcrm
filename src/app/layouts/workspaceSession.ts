import { navGroups } from '@/constants/navigation';

export interface WorkspaceState { tabs: string[]; favorites: string[]; last: string; expanded: boolean }
export const empty: WorkspaceState = { tabs: [], favorites: [], last: '/', expanded: false };
export const destinations = [...navGroups.flatMap(group => group.items).filter(item => !item.newTab), { path: '/growth', label: 'Crescimento' }, { path: '/operation-desk', label: 'Operações' }, { path: '/map', label: 'Mapa de Clientes' }];
const allowed = new Set(destinations.map(item => item.path));
export function valid(value: unknown): value is string {
  if (typeof value !== 'string' || value.length >= 300 || value.includes('#') || value.indexOf('?') !== value.lastIndexOf('?') || !allowed.has(value.split('?')[0])) return false;
  const parameters = new URLSearchParams(value.split('?')[1]);
  return [...parameters].every(([name, section]) =>
    (name === 'tab' || name === 'view') && /^[\p{L}\p{N} _-]{1,72}$/u.test(section)
  );
}
export function readWorkspace(raw: string | null): WorkspaceState {
  try {
    const saved = JSON.parse(raw || 'null');
    if (!saved) return empty;
    return { tabs: (saved.tabs || []).filter(valid).slice(0, 12), favorites: (saved.favorites || []).filter(valid).slice(0, 12), last: valid(saved.last) ? saved.last : '/', expanded: saved.expanded === true };
  } catch { return empty; }
}

export interface Trail { keys: string[]; index: number }
export function visit(previous: Trail, key: string, action: 'PUSH' | 'REPLACE' | 'POP'): Trail {
  if (previous.keys[previous.index] === key) return previous;
  if (action === 'POP') {
    const index = previous.keys.indexOf(key);
    return index < 0 ? { keys: [key], index: 0 } : { ...previous, index };
  }
  if (action === 'REPLACE' && previous.index >= 0) {
    const keys = [...previous.keys];
    keys[previous.index] = key;
    return { keys, index: previous.index };
  }
  const keys = [...previous.keys.slice(0, previous.index + 1), key].slice(-40);
  return { keys, index: keys.length - 1 };
}
