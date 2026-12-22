import { it, expect } from 'vitest';
import { kits } from '../floorKit';
import { RoomVisits } from '../roomVisits';
import { starterAgents } from '../officeModel';
import { officeRoute, officeSpot } from '../officeNavigation';
import { servicePosts } from './serviceTeam';
import { placeKeys17 } from '../world12/places17';
import { campus14Keys } from '../world12/campus14';

const visitors = Array.from({ length: 12 }, (_, i) => ({
  ...starterAgents[0],
  look: i,
  id: 'v' + i,
  walking: false,
  status: 'idle' as const,
}));
for (const key of [...campus14Keys,...placeKeys17])
  it('reserves clear staff and visitor routes in ' + key, () => {
    const { walls, stations } = kits[key];
    const obstacles = [...walls];
    for (const p of servicePosts(key, [])) {
      const pos = officeSpot(p, obstacles, stations)!;
      expect(Math.hypot(pos.x - p.x, pos.y - p.y), key).toBeLessThanOrEqual(31);
      obstacles.push({ ...pos, w: 19, h: 18 });
    }
    for (const s of stations) {
      const end = officeRoute({ x: 500, y: 586 }, s, obstacles, []).at(-1)!;
      expect(Math.hypot(end.x - s.x, end.y - s.y), s.label).toBeLessThan(18);
    }
  });
it('gives priority to waiting visitors before a repeat booking', () => {
  const visits = new RoomVisits();
  const plan = (n: number) => visits.plan('photo', kits.photo, n ? [...visitors].reverse() : visitors, [], n)!;
  const start = plan(0);
  expect(start.size).toBe(4);
  for (const id of start.keys()) visits.arrive(id, 1000);
  expect([...plan(20000).keys()]).toEqual(['v4', 'v5', 'v6', 'v7']);
});
it('picks up food and takes a free seat before another order', () => {
  const visits = new RoomVisits();
  const person = visitors[0];
  const plan = (n: number) => visits.plan('foodcourt', kits.foodcourt, [person], [], n)!.get(person.id);
  expect(plan(0)?.label).toBe('Pedindo massas');
  visits.arrive(person.id, 3000);
  expect(plan(8999)?.label).toBe('Pedindo massas');
  expect(plan(9000)).toMatchObject({ seated: true, label: 'Lanche' });
});
it('does not set food on an empty table when a large group arrives', () => {
  const visits = new RoomVisits();
  const plan = visits.plan('foodcourt', kits.foodcourt, visitors, [], 0)!;
  expect(plan.size).toBe(4);
  expect([...plan.values()].every((p) => !p.seated)).toBe(true);
  for (const id of plan.keys()) visits.arrive(id, 1);
  const next = visits.plan('foodcourt', kits.foodcourt, visitors, [], 6001)!;
  expect(next.size).toBe(8);
  for (const id of plan.keys()) expect(next.get(id)?.seated).toBe(true);
});
it('keeps prepared orders at the counter if every table is in use', () => {
  const visits = new RoomVisits();
  const plan = (time: number) => visits.plan('foodcourt', kits.foodcourt, visitors, [], time)!;
  for (const id of plan(0).keys()) visits.arrive(id, 10);
  for (const id of plan(6010).keys()) visits.arrive(id, 6011);
  const full = plan(12011);
  expect(full.size).toBe(8);
  for (const v of visitors.slice(4, 8)) expect(full.get(v.id)?.seated).toBe(false);
  const served = plan(25000);
  for (const v of visitors.slice(4, 8)) expect(served.get(v.id)?.seated).toBe(true);
});
