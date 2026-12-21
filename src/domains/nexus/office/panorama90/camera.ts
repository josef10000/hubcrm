export type Camera = { zoom: number; x: number; y: number };
export const defaultView = (): Camera => ({ zoom: 1.45, x: 0, y: 0 });
export function limit(v: Camera, w: number, h: number) {
  v.zoom = Math.min(5, Math.max(1, v.zoom));
  if (v.zoom === 1) {
    v.x = 0;
    v.y = 0;
    return v;
  }
  const k = Math.min(w / 1920, h / 1080);
  const mx = Math.max(0, 960 * v.zoom - w / 2 / k),
    my = Math.max(0, 540 * v.zoom - h / 2 / k);
  v.x = Math.max(-mx, Math.min(mx, v.x));
  v.y = Math.max(-my, Math.min(my, v.y));
  return v;
}
export function magnify(v: Camera, factor: number, x = 0, y = 0) {
  const zoom = Math.max(1, Math.min(5, v.zoom * factor));
  return { zoom, x: x + ((v.x - x) * zoom) / v.zoom, y: y + ((v.y - y) * zoom) / v.zoom };
}
const key = 'hubcity-camera-v1';
export function restore(): Camera {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (v && [v.zoom, v.x, v.y].every(Number.isFinite)) return { zoom: v.zoom, x: v.x, y: v.y };
  } catch {
    /* Storage can be blocked. */
  }
  return defaultView();
}
export function persist(v: Camera) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* Session only. */
  }
}
