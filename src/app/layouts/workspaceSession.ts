import { navGroups } from '@/constants/navigation';

export interface WorkspaceState { tabs: string[]; favorites: string[]; last: string; expanded: boolean }
export const empty: WorkspaceState = { tabs: [], favorites: [], last: '/', expanded: false };
export const destinations = [...navGroups.flatMap(group => group.items).filter(item => !item.newTab), { path: '/business', label: 'Central de Negócios' }];
const allowed = new Set(destinations.map(item => item.path));
export function valid(value: unknown): value is string {
  if (typeof value !== 'string' || value.length >= 300 || value.includes('#') || !allowed.has(value.split('?')[0])) return false;
  const parameters = new URLSearchParams(value.split('?')[1]);
  return [...parameters.keys()].every(name => name === 'tab' || name === 'view');
}
export function readWorkspace(raw: string | null): WorkspaceState {
  try {
    const saved = JSON.parse(raw || 'null');
    if (!saved) return empty;
    return { tabs: (saved.tabs || []).filter(valid).slice(0, 12), favorites: (saved.favorites || []).filter(valid).slice(0, 12), last: valid(saved.last) ? saved.last : '/', expanded: saved.expanded === true };
  } catch { return empty; }
}
