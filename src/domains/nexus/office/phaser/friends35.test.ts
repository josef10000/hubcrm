import { expect, it } from 'vitest';
import { Friends35 } from './friends35';
it('conta a dupla uma vez ao dia e separa espaços', () => {
  const book = new Friends35();
  expect(book.meet('a', '1', '2', 0, 0)).toBe(0);
  expect(book.meet('a', '2', '1', 5000, 0)).toBe(1);
  expect(book.meet('a', '1', '2', 10000, 0)).toBe(1);
  expect(book.meet('a', '2', '1', 30000, 86400000)).toBe(1);
  expect(book.meet('a', '2', '1', 35000, 86400000)).toBe(2);
  expect(book.meet('b', '1', '2', 40000, 86400000)).toBe(0);
});
