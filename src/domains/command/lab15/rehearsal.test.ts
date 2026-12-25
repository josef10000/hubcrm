import { expect, it } from 'vitest';
import { incidentTimeline } from './rehearsal';

it('isola a automação, mantém vendas e só libera após autorização sem duplicação', () => {
  const [start, paid, repeated, paused, another, restored, sent] = incidentTimeline({
    price: 19.99,
    inventory: 4,
  });
  expect(paid).toMatchObject({ revenueCents: 1999, sales: 1, stock: 3, pending: 1 });
  expect(repeated).toMatchObject({ revenueCents: 1999, sales: 1, stock: 3, pending: 1 });
  expect(paused).toMatchObject({ paused: true, offline: true, failures: 3 });
  expect(another).toMatchObject({ paused: true, stock: 2, pending: 2, sales: 2 });
  expect(restored).toMatchObject({ paused: true, offline: false, pending: 2, delivered: 0 });
  expect(sent).toMatchObject({ paused: false, pending: 0, delivered: 2, revenueCents: 3998 });
  expect(start).toMatchObject({ sales: 0, stock: 4, delivered: 0, pending: 0 });
});
it('limita vendas ao estoque disponível, inclusive durante falha', () => {
  for (const inventory of [0, 1]) {
    expect(incidentTimeline({ price: 1, inventory }).at(-1)).toMatchObject({
      stock: 0,
      sales: inventory,
      delivered: inventory,
    });
  }
});
