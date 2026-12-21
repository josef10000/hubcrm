import { it, expect } from 'vitest';
import { CafeVisits, cafeStops, sip, cupPosition } from './cafeVisit';
import { starterAgents } from './officeModel';
import { amenities } from './amenities';
import { officeRoute } from './officeNavigation';

const guests = starterAgents.slice(0, 4).map((a) => ({ ...a, walking: false, status: 'idle' as const }));
it('waits for pickup, reserves seats and releases them for real work', () => {
  const v = new CafeVisits(),
    id = guests[0].id;
  const plan = (t: number) => v.plan(guests, t).get(id)?.stationIndex;
  expect(plan(0)).toBe(0);
  expect(plan(80000)).toBe(0);
  v.arrive(id, 80000);
  expect(plan(84000)).toBe(0);
  expect(plan(85000)).toBe(3);
  expect(plan(110000)).toBe(3);
  v.arrive(id, 110000);
  expect(plan(125000)).toBe(2);
  const working = v.plan(
    guests.map((a) => (a.id === id ? { ...a, status: 'working' } : a)),
    126000,
  );
  expect(working.has(id)).toBe(false);
  expect(new Set([...working.values()].map((s) => s.stationIndex)).size).toBe(working.size);
  expect(sip(100)).toBe(false);
  expect(sip(4600)).toBe(true);
});
it('keeps every cafe position reachable with dishes in reach', () => {
  const { stations, walls } = amenities.cafe;
  cafeStops.forEach(([x, y], i) => {
    const spot = stations[i];
    const end = officeRoute({ x: 500, y: 586 }, spot, walls, []).at(-1)!;
    expect(Math.hypot(end.x - spot.x, end.y - spot.y)).toBeLessThan(14);
    if (i < 7) expect(Math.hypot(x - cupPosition(i).x, y - cupPosition(i).y)).toBeLessThanOrEqual(30);
  });
});
