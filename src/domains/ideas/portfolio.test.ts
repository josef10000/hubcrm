import { expect, it } from 'vitest';
import { forecast, quadrant } from './portfolio';
it('models net gains in cents and rounds payback up', () => {
  expect(forecast(['100,01', '10', '5'])).toEqual({ year: 49999, months: 3, units: 11 });
  expect(forecast(['0', '0', '10'])).toBeNull();
  expect(forecast(['12', '3', '1.5'])).toBeNull();
});
it('places ideas by effort, demand and margin', () => {
  expect(quadrant([4, 2, 3, 4, 2])).toBe(0);
  expect(quadrant([3, 2, 4, 4, 2])).toBe(3);
});
