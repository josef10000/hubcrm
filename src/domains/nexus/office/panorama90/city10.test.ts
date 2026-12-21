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

it('prioritizes new storefronts, withholds inactive products and clears shelf alerts on privacy', () => {
  const signals = commerceSignals();
  const product = { id: 'p', active: true, name: 'P', kind: 'physical' as const };
  const data = { period: 'today', products: [product] };
  expect(signals(data, 1).launch).toBe(false);
  const next = { ...data, products: [product, { ...product, id: 'n', lowStock: true }, { ...product, active: false }] };
  const pulse = signals(next, 2);
  expect(pulse.shops.map(p => p.id)).toEqual(['n', 'p']);
  expect(pulse).toMatchObject({ launch: true, lowStock: true, dispatch: 0 });
  expect(signals(next, 19000).launch).toBe(false);
  expect(signals(undefined, 19001)).toMatchObject({ shops: [], lowStock: false });
  expect(signals(next, 19002).launch).toBe(false);
});

import { commerceLot } from './commerce';
it('draws parcels, shelves and repairs only on their designated lots with matching signals', () => {
  const signals = commerceSignals();
  const snapshot = (sales: number, lowStock = false) => ({
    period: 'today', sales,
    products: [{ id: 'p', name: 'P', kind: 'physical' as const, active: true, sales, lowStock }],
  });
  const colors: string[] = [];
  const c = {
    fillStyle: '',
    fillRect() { colors.push(String(c.fillStyle)); },
    save() {}, restore() {}, translate() {}, transform() {},
  } as unknown as CanvasRenderingContext2D;
  const warehouse = lots.find(lot => lot.kind === 'warehouse')!.seed;
  const server = lots.find(lot => lot.kind === 'server')!.seed;
  const first = signals(snapshot(1), 0);
  commerceLot(c, server, first, 0, false);
  commerceLot(c, warehouse, first, 0, false);
  expect(colors).toHaveLength(0);
  commerceLot(c, warehouse, signals(snapshot(2, true), 2000), 0, false);
  expect(colors).toContain('#edaa62');
  expect(colors).toContain('#ff7652');
  commerceLot(c, server, first, 0, true);
  expect(colors).toContain('#ffc641');
});
