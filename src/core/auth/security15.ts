export const idleMinutes = [0, 5, 15, 30, 60, 120] as const;
export const idleKey = (uid: string) => 'hub.security.idle:' + uid;
export const idleEvent = 'hub:security-idle';
export function idleInterval(raw: string | null) {
  const value = Number(raw);
  return idleMinutes.some((v) => v === value) ? value : 0;
}
export function idleDeadline(minutes: number, lastActivity: number, now: number) {
  if (!minutes) return Infinity;
  if (!Number.isFinite(lastActivity) || lastActivity > now + 60000) return 0;
  return Math.max(0, Math.min(now, lastActivity) + minutes * 60000 - now);
}
export function readInterval(uid: string) {
  try {
    return idleInterval(localStorage.getItem(idleKey(uid)));
  } catch {
    return 0;
  }
}
export type LoginEntry = { at: number; browser: string; platform: string; provider: string };
