import { useSyncExternalStore } from 'react';
import { navGroups } from '@/constants/navigation';

function subscribe(change: () => void) {
  window.addEventListener('hub-dock-order', change);
  window.addEventListener('storage', change);
  return () => {
    window.removeEventListener('hub-dock-order', change);
    window.removeEventListener('storage', change);
  };
}
export function useDockOrder(scope: string) {
  const key = scope + ':dock-order';
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key) || '';
      } catch {
        return '';
      }
    },
    () => '',
  );
  const ids = [...new Set([...raw.split(','), ...navGroups.map((g) => g.id)])].filter((id) =>
    navGroups.some((g) => g.id === id),
  );
  function move(id: string, other: string) {
    const next = ids.slice(),
      i = ids.indexOf(id),
      j = ids.indexOf(other);
    if (i < 0 || j < 0) return;
    next[i] = other;
    next[j] = id;
    try {
      localStorage.setItem(key, next.join(','));
      window.dispatchEvent(new Event('hub-dock-order'));
    } catch {
      return false;
    }
    return true;
  }
  return { order: ids.join(','), move };
}
