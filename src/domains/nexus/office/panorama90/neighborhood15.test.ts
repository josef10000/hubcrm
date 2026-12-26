import { it, expect } from 'vitest';
import { schedule } from './neighborhood15';
it('coordinates school, weekend markets and music with weather in Carapicuíba', () => {
  const monday = Date.UTC(2027, 6, 5, 11);
  const saturday = monday + 5 * 86400000;
  expect(schedule(monday, 7, false).school).toBe(true);
  expect(schedule(saturday, 7, false).school).toBe(false);
  expect(schedule(saturday, 11, false).market).toBe(true);
  expect(schedule(saturday, 18, false).concert).toBe(true);
  expect(schedule(saturday, 18, true).concert).toBe(false);
  expect(schedule(saturday, 23.95, false, 'Réveillon').fireworks).toBe(true);
  expect(schedule(saturday, 0.1, true, 'Ano-Novo').fireworks).toBe(false);
});
it('changes foliage at local midnight on southern hemisphere season boundaries', () => {
  const march = Date.UTC(2028, 2, 1, 3);
  expect(schedule(march - 1, 23.99, false).foliage).toBe('summer');
  expect(schedule(march, 0, false).foliage).toBe('autumn');
  expect(schedule(Date.UTC(2028, 5, 1, 3),0,false).foliage).toBe('winter');
  expect(schedule(Date.UTC(2028, 8, 1, 3),0,false).foliage).toBe('spring');
});
