import { it, expect } from 'vitest';
import { idleDeadline, idleInterval } from './security15';
it('permite apenas intervalos cadastrados', () => {
  expect(['-1', null, '1.2', '5', '120', 'Infinity'].map(idleInterval)).toEqual([0, 0, 0, 5, 120, 0]);
});
it('encerra ao vencer mesmo depois de suspensão ou retrocesso de relógio', () => {
  expect(idleDeadline(5, 1234, 301234)).toBe(0);
  expect(idleDeadline(5, 1234, 301233)).toBe(1);
  expect(idleDeadline(5, 500000, 0)).toBe(0);
  expect(idleDeadline(0, 0, 99999999)).toBe(Infinity);
});
