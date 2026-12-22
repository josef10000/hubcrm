import { it, expect } from 'vitest';
import { kits } from '../floorKit';
import { serviceRound } from './rounds16';
it.each([
  'sushi','konbini','sauna','planetarium','robotics',
  'foodcourt',
  'cafe',
  'trucks',
  'warehouse',
  'market',
  'hotel',
  'hospital',
  'greenhouse',
  'innovation',
  'workshop',
  'servers',
  'atelier',
  'auditorium',
  'railway',
])('reaches and services an available station in %s', (key) => {
  const { stations, walls } = kits[key];
  const run = serviceRound(key, stations, walls)!;
  const start = { ...run.pos };
  let working = false;
  let walked = false;
  for (let t = 50; t <= 50000; t += 50) {
    run.update(t, []);
    if (run.frame(t).pose === 'walk') walked = true;
    if (run.frame(t).working) {
      working = true;
      expect(stations.some((p) => Math.hypot(p.x - run.pos.x, p.y - run.pos.y) < 15)).toBe(true);
      break;
    }
  }
  expect(walked).toBe(true);
  expect(working).toBe(true);
  expect(run.pos).not.toEqual(start);
});
it('waits for guests to leave before cleaning', () => {
  const { stations, walls } = kits.foodcourt;
  const run = serviceRound('foodcourt', stations, walls)!;
  const start = { ...run.pos };
  for (let t = 50; t <= 10000; t += 50) run.update(t, stations);
  expect(run.pos).toEqual(start);
});
