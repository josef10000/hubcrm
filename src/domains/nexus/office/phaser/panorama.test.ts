import { expect, it } from 'vitest';
import { cameraWidth, officeViewport } from './panorama';

it.each([
  [1178, 405],
  [1920, 1080],
  [3440, 1440],
  [960, 510],
])('fits the whole floor in a %i × %i landscape viewport', (width, height) => {
  const { worldWidth, stretch, labelSize } = officeViewport(width, height);
  expect(Math.abs((worldWidth * height) / 640 - width)).toBeLessThan(2);
  expect(500 * stretch).toBeCloseTo(worldWidth / 2);
  expect((labelSize * height) / 640).toBeGreaterThanOrEqual(12);
});

it('preserves the original layout on narrow screens and limits extreme canvas sizes', () => {
  expect(officeViewport(380, 700).stretch).toBe(1);
  expect(officeViewport(3840, 300).worldWidth).toBe(2560);
});

it('frames portrait scenes without compressing the floor or losing the overview', () => {
  expect(cameraWidth(390, 650)).toBe(384);
  expect(cameraWidth(390, 650, true)).toBe(1000);
  expect(cameraWidth(1920, 1080)).toBe(officeViewport(1920, 1080).worldWidth);
});
