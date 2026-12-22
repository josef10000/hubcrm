import { test, expect } from 'vitest';
import { resolveQueue } from './types';
test('preserva ordem e repetições com 10 mil mídias, ignorando ausentes e excluídas', () => {
  const items = Array.from({ length: 10000 }, (_, i) => ({ id: String(i) }));
  const list = items.map((i) => i.id).reverse();
  expect(resolveQueue(items, [...list, 'X', '0'])).toEqual([...items.reverse(), { id: '0' }]);
  expect(resolveQueue([{ id: 'A', deleted: 1 }], ['A'])).toEqual([]);
});
