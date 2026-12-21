import { expect, it } from 'vitest';
import { activity, crossing, lane } from './streetClock';
import { position, routes } from './transit';
import { parkingPosition } from './parks';
import { localLight } from './layout';

it('holds cars on red and lets walkers finish before their street reopens', () => {
  for (const swap of [false, true]) {
    for (let i = 0; i < 480; i++) {
      const t = i / 20;
      const lights = lane(t, swap);
      if (crossing(t, swap).walking) expect(lights.signal).toBe('red');
      if (lights.signal === 'green') expect(lane(t, !swap).signal).toBe('red');
      else expect(lane(t + 0.04, swap).blocks).toBe(lights.blocks);
    }
  }
});

it('only boards at scheduled stops and moves on the incoming green', () => {
  for (const route of routes) {
    const served = new Set<number>();
    for (let i = 0; i < route.duration * 5; i++) {
      const t = i / 5;
      const p = position(route, t);
      const leg = route.segments[p.stop];
      if (p.boarding) {
        expect(p.waiting && leg.p.station).toBe(true);
        served.add(p.stop);
      }
      if (!p.waiting) expect(lane(t, leg.swap).signal).toBe('green');
    }
    expect(served.size).toBe(route.segments.filter((s) => s.p.station).length);
  }
});

it('uses Carapicuíba commute hours, including the evening peak', () => {
  const buses = [5, 10, 16, 20, 23].map((utc) => activity(localLight(Date.UTC(2026, 3, 10, utc)).hour).buses);
  expect(buses).toEqual([1, 3, 2, 3, 2]);
});

it('enters the aisle before turning into the reserved bay and reversing out', () => {
  expect(parkingPosition(2).v).toBe(0);
  expect(parkingPosition(16)).toEqual({ u: 12, v: 23, parked: true });
  expect(parkingPosition(7)).toEqual(parkingPosition(25));
});
