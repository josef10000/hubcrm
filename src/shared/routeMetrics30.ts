import { navGroups } from '@/constants/navigation';

const labels = new Map(
  navGroups.flatMap((group) => group.items.map((item) => [item.path, item.label] as const)),
);
export function routeLabel(pathname: string) {
  const path = pathname.split(/[?#]/, 1)[0];
  return labels.get(path) || labels.get('/' + path.split('/')[1]) || 'Outras telas';
}

type Stat = { name: string; frames: number[]; errors: number; rejections: number; stalls: number };
const listeners = new Set<() => void>();
let key = '';
let data: Stat[] = [];
const none: Stat[] = [];

export function observeMetrics(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function routeStats(scope: string) {
  return key === scope ? data : none;
}
function replace(next: Stat[]) {
  data = next;
  listeners.forEach((f) => f());
}
export function resetMetrics(scope: string) {
  key = scope;
  replace([]);
}
export function record(
  scope: string,
  path: string,
  type: 'frame' | 'errors' | 'rejections' | 'stalls',
  duration = 0,
) {
  if (!scope || scope !== key) return;
  const name = routeLabel(path);
  const stat = {
    ...(data.find((item) => item.name === name) || { name, frames: [], errors: 0, rejections: 0, stalls: 0 }),
  };
  if (type === 'frame') {
    if (!Number.isFinite(duration) || duration <= 0) return;
    stat.frames = [...stat.frames, Math.round(duration)].slice(-30);
  } else stat[type]++;
  replace([stat, ...data.filter((s) => s.name !== name)].slice(0, 40));
}
