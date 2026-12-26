import { expect, it } from 'vitest';
import { observeChronicle, restoreChronicle, activeLandmarks } from './cityChronicle';
import { serviceRound } from './phaser/rounds16';
import { campusWalls } from './campus';
const day = '2026-03-01';
const row = (day: string, sales: number) => ({ day, sales, level: 1, products: 4, goals: 0 });
it('counts each observed day once and preserves historical milestones after the local window rolls', () => {
  const history = [row(day, 99), row(day, 1), row('2026-03-02', 100), row('2026-02-28', 98)];
  const first = observeChronicle(restoreChronicle(null), history, day, 1, 3);
  expect(first.dates).toEqual({ store: '2026-02-28', district: day });
  const next = observeChronicle(first, [...history, row(day, 2)], day, 1, 4);
  expect(next.dates).toMatchObject({ arcade: day, wing: day });
  expect(observeChronicle(next, [], day, 0, 0).dates).toEqual(next.dates);
});
it('shows anniversaries on the correct day and respects individual and global privacy choices', () => {
  const c = observeChronicle(
    restoreChronicle({
      foundation: '2025-03-01',
      blocked: ['port'],
      dates: { port: day, store: '2026-02-30' },
    }),
    [],
    day,
    0,
    0,
  );
  expect(activeLandmarks(c, day)).toEqual(['festival']);
  expect(activeLandmarks(c, '2026-03-02')).toEqual([]);
  expect(activeLandmarks({ ...c, enabled: false }, day)).toEqual([]);
});
it('delivers a parcel at reception and leaves empty handed through the gates', () => {
  const route = serviceRound(
    'reception',
    [
      { x: 377, y: 264 },
      { x: 269, y: 264 },
    ],
    campusWalls('reception'),
  )!;
  const start = { ...route.pos };
  let delivered = false,
    returned = false;
  for (let t = 50; t < 30000; t += 50) {
    route.update(t, []);
    const frame = route.frame(t);
    if (frame.working && route.pos.y === 264 && frame.held === 'box') delivered = true;
    if (delivered && frame.held === undefined && Math.abs(route.pos.y - start.y) < 10) returned = true;
  }
  expect(delivered && returned).toBe(true);
});
