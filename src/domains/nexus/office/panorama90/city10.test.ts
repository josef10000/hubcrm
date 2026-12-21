import { expect, it } from 'vitest';
import { defaultView, magnify, limit } from './camera';
import { routes, position } from './transit';
import { lots, expansion } from './layout';

it('keeps the zoom focus and centers the overview on every screen', () => {
  const a = defaultView(),
    b = magnify(a, 2, 170, -122);
  expect((170 - b.x) / b.zoom).toBeCloseTo(170 / a.zoom);
  expect((-122 - b.y) / b.zoom).toBeCloseTo(-122 / a.zoom);
  for (const [w, h] of [
    [1280, 720],
    [600, 900],
    [2200, 900],
  ])
    expect(limit(magnify(b, 0.1), w, h)).toEqual({ zoom: 1, x: 0, y: 0 });
  expect(magnify(a, 30).zoom).toBe(5);
});
it('keeps a continuous circuit for each line, including boarding', () => {
  expect(routes).toHaveLength(3);
  for (const route of routes) {
    let previous = position(route, 0);
    const stops = new Set<number>();
    for (let step = 1; step < route.duration * 20 + 2; step++) {
      const p = position(route, step / 20);
      if (p.waiting) stops.add(p.stop);
      if (Math.hypot(previous.x - p.x, previous.y - p.y) > 2.1) throw Error('Discontinuous bus route');
      previous = p;
    }
    expect(stops.size).toBe(route.segments.length);
  }
  for (const seed of expansion)
    expect(['water', 'river']).not.toContain(lots.find((p) => p.seed === seed)?.kind);
});

import { commerceSignals } from './signals';
it('ignores initial totals, lost visibility, resets and new catalog items', () => {
  const pulse = commerceSignals();
  const snapshot = (sales: number, period = 'day') => ({
    period,
    sales,
    products: [
      { id: 'p', kind: 'physical' as const, name: 'P', active: true, sales },
      { id: 'd', kind: 'saas' as const, name: 'D', active: true, sales },
    ],
  });
  expect(pulse(snapshot(1), 1).dispatch).toBe(0);
  expect(pulse(snapshot(2), 500)).toMatchObject({ dispatch: 16000, digital: true });
  expect(pulse(undefined, 600)).toMatchObject({ dispatch: 0, digital: false });
  expect(pulse(snapshot(9), 700).digital).toBe(false);
  expect(pulse(snapshot(10, 'next'), 800).dispatch).toBe(0);
  expect(pulse({ ...snapshot(11, 'next'), products: [] }, 900).digital).toBe(false);
  expect(pulse(snapshot(12, 'next'), 1000).dispatch).toBe(0);
});
