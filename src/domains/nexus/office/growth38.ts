import type { CityData60 } from './cityTypes60';
export const milestones38 = [0, 1, 10, 50, 200];
type History38 = { day: string; today: number; prior: number };
export function evolve38(snapshot: CityData60, previous: Map<string, History38>) {
  const history = new Map(previous);
  const products = snapshot.products.map((p) => {
    if (!p.active) return p;
    const old = history.get(p.id);
    const observed = Number.isSafeInteger(p.sales) && p.sales! >= 0 ? p.sales : undefined;
    if (observed !== undefined && (!old || snapshot.period >= old.day)) {
      history.delete(p.id);
      history.set(p.id, {
        day: snapshot.period,
        today: old?.day === snapshot.period ? Math.max(observed, old.today) : observed,
        prior: old ? old.prior + (old.day !== snapshot.period ? old.today : 0) : 0,
      });
    }
    const entry = history.get(p.id);
    if (!entry) return p;
    const total = entry.prior + entry.today;
    return { ...p, observed38: total, stage38: milestones38.filter((n) => n <= total).length - 1 };
  });
  while (history.size > 3000) history.delete(history.keys().next().value!);
  return { history, products };
}
export function history38(key: string) {
  try {
    const stored = JSON.parse(localStorage.getItem(key) || '[]');
    return new Map<string, History38>(
      stored.filter(
        ([id, v]: [string, History38]) =>
          typeof id === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(v.day) &&
          Number.isSafeInteger(v.today) &&
          v.today >= 0 &&
          Number.isSafeInteger(v.prior) &&
          v.prior >= 0,
      ),
    );
  } catch {
    return new Map<string, History38>();
  }
}
