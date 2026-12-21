import { expect, it } from 'vitest';
import { servicePhase, collectionShift } from './curbside';
import { siteStage, birdFlight, shopTrip } from './dayLife';
import { lane } from './streetClock';
import { position, routes } from './transit';

it('only opens the taxi door and exchanges parcels while stopped at a red light', () => {
  for (const swap of [false, true]) {
    let seen = 0;
    for (let i = 0; i < 720; i++) {
      const t = i / 20;
      const phase = servicePhase(t, swap, 7);
      if (!phase) continue;
      expect(lane(t, swap).signal).toBe('red');
      expect(phase.door).toBeGreaterThanOrEqual(0);
      expect(phase.door).toBeLessThanOrEqual(1);
      seen++;
    }
    expect(seen).toBeGreaterThan(200);
  }
  expect([4, 5, 8.9, 9, 19, 20, 22.5, 23].map(collectionShift)).toEqual([
    false,
    true,
    true,
    false,
    false,
    true,
    true,
    false,
  ]);
});

it('queues passengers at actual stops before boarding starts and clears the lane on departure', () => {
  for (const route of routes) {
    let waiting = false,
      boarding = false;
    for (let t = 0; t < route.duration; t += 0.25) {
      const p = position(route, t);
      if (p.queue) {
        expect(p.waiting && route.segments[p.stop].p.station).toBe(true);
        if (!p.boarding) waiting = true;
      }
      if (p.boarding) {
        boarding = true;
        expect(p.queue).toBe(true);
      }
    }
    expect(waiting && boarding).toBe(true);
  }
});

it('renovates one lot at a time with local midnight changes and a stable finished stage', () => {
  const day = 86400000;
  for (let k = 1; k <= 28; k++) {
    const t = k * day + 10800000;
    const plots = [0, 1, 2, 3].map((i) => siteStage(t, i));
    expect(plots.filter((v) => v < 6).length).toBeLessThanOrEqual(1);
    expect(plots[0]).toBe(Math.min(6, k % 28));
    expect(siteStage(t - 1, 0)).toBe(Math.min(6, (k - 1) % 28));
  }
});

it('lands exactly at the perch, pauses, then takes off without a positional jump', () => {
  expect(birdFlight(3.999, 0)?.x).toBeCloseTo(0);
  expect(birdFlight(4, 0)?.perched).toBe(true);
  expect(birdFlight(10.99, 0)?.perched).toBe(true);
  expect(birdFlight(11.001, 0)?.x).toBeCloseTo(0);
  expect(birdFlight(12, 0)?.y).toBeLessThan(0);
  expect(birdFlight(16, 0)).toBeUndefined();
});
it('visits cafés only during opening hours, leaving through the same door', () => {
  expect(shopTrip('cafe', 5.99, 4, 0)).toBeUndefined();
  expect(shopTrip('cafe', 22, 4, 0)).toBeUndefined();
  expect(shopTrip('cafe', 6, 4, 0)?.leaving).toBe(false);
  expect(shopTrip('cafe', 12, 12, 0)).toBeUndefined();
  const entry = shopTrip('cafe', 12, 6, 0)!;
  const exit = shopTrip('cafe', 12, 14, 0)!;
  expect(exit.leaving).toBe(true);
  expect(exit.x).toBe(entry.x);
  expect(exit.y).toBe(entry.y);
});
