import { it, expect } from 'vitest';
import { nextStamp, outings, disposeCredits, restorePocket, price, stampCount } from './pocket17';
import { stories } from './stories';
import { calendar } from './calendar';
import { interest, choose } from './director';
import { extraFloors } from './venues';
import { starterAgents } from '../officeModel';
import { kits } from '../floorKit';
import { serviceRound } from '../phaser/rounds16';
it('charges only for established visits, bounded by the fictional balance', () => {
  const a = disposeCredits(undefined, 0, 0, 'cafe');
  expect(disposeCredits(a, 19999, 0, 'cafe')).toBe(a);
  let p = disposeCredits(a, 20000, 0, 'cafe');
  expect(p.balance).toBe(18);
  expect(disposeCredits(p, 60000, 0, 'cafe')).toBe(p);
  for (const k of ['trucks', 'sushi', 'bowling']) p = disposeCredits(p, p.visit + 60000, p.visit + 30000, k);
  expect(p.balance).toBe(11);
  expect(stampCount(p.stamps)).toBe(4);
  for (let i = 0; i < 4; i++) p = disposeCredits(p, p.visit + 60000, p.visit + 30000, 'cinema');
  expect(p.balance).toBe(1);
  expect(p.log).toHaveLength(4);
  expect(disposeCredits(p, 500000, 460000, 'cafe')).toBe(p);
  expect(disposeCredits(p, 86400000, 86400000, 'library').balance).toBe(15);
  expect(price('library')).toBe(0);
  expect(restorePocket(p, 900000)).toEqual(p);
  expect(restorePocket({ ...p, log: [666] }, 900000)).toBeUndefined();
  expect(restorePocket({ ...p, balance: -30 }, 900000)).toBeUndefined();
});
it('creates a shared meal from hunger and preserves the outcome when needs change', () => {
  const rooms = ['reception', 'cafe', 'greenhouse', 'sushi', 'cinema', 'foodcourt', 'library', 'bowling'].map(
    (key, level) => ({ key, level, outside: false }),
  );
  const director = stories(rooms);
  const cast = Array.from({ length: 18 }, () => ({ room: 0, next: -1, remaining: 1, friends: [], hunger: 80 }));
  const date = calendar(Date.UTC(2027, 1, 1, 13));
  let found = false;
  for (let step = 1; step < 120; step++) {
    const ep = director.begin(step, date, false, cast, []);
    if (!ep || director.play(ep, step)?.title !== 'Do quintal para o balcão') continue;
    cast.forEach((p) => (p.hunger = 0));
    const other = director.begin(step, date, false, cast, [])!;
    expect(other.script).not.toBe(ep.script);
    expect(director.play(ep, step + 12)).toMatchObject({ room: 3, action: 'meal' });
    found = true;
    break;
  }
  expect(found).toBe(true);
});
it('anticipates a gathering without interrupting the fixed skyline or repeating a room', () => {
  const floors = extraFloors();
  const guests = floors.map((f, i) => ({
    ...starterAgents[0],
    id: 'p' + i,
    areaId: f.areas[0].id,
    floorId: f.id,
    status: 'idle' as const,
  }));
  const focus = guests[0];
  const e = { floorId: focus.floorId, areaId: focus.areaId, title: 'Festival', starts: 10000, until: 130000 };
  expect(choose('cinema', 2, floors, guests, [], e, undefined, 0)).toMatchObject({
    starts: 10000,
    hold: 46000,
    follow: focus.id,
  });
  expect(choose('cinema', 2, floors, guests, [focus.floorId], e, undefined, 0).id).not.toBe(e.floorId);
  expect(choose('city', 2, floors, guests, [], e).id).toBe('city');
  expect(interest('bowling', [focus, { ...focus, id: 'player2' }])).toBeGreaterThan(
    interest('library', [focus]),
  );
});
it('only leaves a table ring after a long visit and clears it when staff finish', () => {
  const { stations, walls } = kits.cafe;
  const run = serviceRound('cafe', stations, walls)!;
  for (let t = 50; t < 8000; t += 50) run.update(t, stations);
  for (let t = 8000; t < 9200; t += 50) run.update(t, [stations[4]]);
  expect(run.traces[0].waiting).toBe(true);
  expect(run.traces[1].waiting).toBe(false);
  for (let t = 9200; t < 45000; t += 50) run.update(t, [stations[4]]);
  expect(run.traces[0].waiting).toBe(false);
  expect(run.traces[0].cleared).toBeGreaterThan(9000);
});

it('matches a personal goal to every unvisited venue before retiring the passport', () => {
  let pocket = disposeCredits(undefined, 0, 0, 'library');
  for (let i = 0; i < outings.length; i++) {
    const goal = nextStamp(451, pocket)!;
    pocket = disposeCredits(pocket, (i + 1) * 900000, (i + 1) * 900000 - 20000, goal[0]);
    expect(stampCount(pocket.stamps)).toBe(i + 1);
  }
  expect(nextStamp(451, pocket)).toBeUndefined();
});
