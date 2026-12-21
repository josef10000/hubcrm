import type { OfficeLifePose } from './useOfficeLife';
import type { OfficeAgent } from './officeModel';

// Coordinates are in the 500 × 320 floor drawing. Feet and cups use the same anchors.
export const cafeStops = [
  [224, 145, 'Pedindo café', 'up'],
  [271, 145, 'Espresso', 'up'],
  [338, 145, 'Devolvendo xícara', 'up'],
  [164, 252, 'Café', 'up', true],
  [336, 252, 'Café', 'up', true],
  [99, 202, 'Conversando', 'left'],
  [401, 202, 'Conversando', 'right'],
  [202, 178, 'Na fila', 'up'],
  [250, 178, 'Na fila', 'up'],
  [298, 178, 'Na fila', 'up'],
  [124, 168, 'Na fila', 'up'],
  [376, 168, 'Na fila', 'up'],
] as const;
type Visit = { slot: number; since?: number };
export const sip = (age: number) => age % 6200 >= 3900;
export function cupPosition(slot: number) {
  const [x, y] = cafeStops[slot];
  return { x: x + (slot === 5 ? -18 : slot === 6 ? 18 : 0), y: y - (slot < 3 ? 30 : slot < 5 ? 24 : 3) };
}
export class CafeVisits {
  private visits = new Map<string, Visit>();
  clear() {
    this.visits.clear();
  }
  arrive(id: string, time: number) {
    const v = this.visits.get(id);
    if (v) v.since ??= time;
  }
  plan(cast: OfficeAgent[], now: number) {
    const result = new Map<string, OfficeLifePose>();
    const guests = cast.filter((a) => !a.walking && (a.status === 'idle' || a.status === 'break'));
    for (const id of this.visits.keys()) if (!guests.some((a) => a.id === id)) this.visits.delete(id);
    const used = new Set(Array.from(this.visits.values(), (v) => v.slot));
    const free = (slots: number[]) => slots.find((n) => !used.has(n));
    const queue = [7, 8, 9, 10, 11];
    for (const [id, v] of this.visits) {
      const age = now - (v.since ?? now);
      let next: number | undefined;
      if (v.slot >= 7) next = free([0, 1]);
      else if (v.slot < 2 && age >= 4700) next = free([3, 4, 5, 6]);
      else if (v.slot === 2 && age >= 1400) {
        used.delete(2);
        this.visits.delete(id);
        continue;
      } else if (v.slot >= 3 && age >= 14800) next = free([2]);
      if (next !== undefined) {
        used.delete(v.slot);
        used.add(next);
        v.slot = next;
        v.since = undefined;
      }
    }
    for (const a of guests) {
      if (!this.visits.has(a.id)) {
        const slot = free([0, 1, ...queue]);
        if (slot === undefined) continue;
        used.add(slot);
        this.visits.set(a.id, { slot });
      }
      const { slot } = this.visits.get(a.id)!;
      const [x, y, label, facing] = cafeStops[slot];
      result.set(a.id, {
        x: x / 5,
        y: y / 3.2,
        label,
        facing,
        stationIndex: slot,
        seated: slot === 3 || slot === 4,
        social: false,
        moving: false,
      });
    }
    return result;
  }
}
