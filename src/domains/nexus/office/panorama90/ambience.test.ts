import { expect, it } from 'vitest';
import { commuter, flyby } from './ambience';

it('boards only at the terminus, slows to a stop, and reverses beyond the platform', () => {
  for (const side of [-1, 1]) {
    for (const hour of [3, 8, 12]) {
      let previous = commuter(0, side, hour);
      let boarded = false;
      for (let i = 1; i < 800; i++) {
        const next = commuter(i / 10, side, hour);
        if (Math.abs(next.x - previous.x) > 4.81) throw Error('Train jumped');
        if (next.doors > 0 && next.x !== 0) throw Error('Train departed with doors open');
        if (next.outbound !== previous.outbound && next.x > 0 && next.x < 510)
          throw Error('Train reversed on the bridge');
        boarded ||= next.doors === 1;
        previous = next;
      }
      expect(boarded).toBe(true);
    }
  }
  expect([3, 12, 8].map((hour) => commuter(0, 1, hour).cars)).toEqual([3, 4, 6]);
});

it('lets the balloon follow the wind and leaves the sky clear between passes', () => {
  const offsets: number[] = [];
  const c = {
    save() {},
    restore() {},
    fillRect() {},
    translate(x: number) {
      offsets.push(x);
    },
  } as unknown as CanvasRenderingContext2D;
  for (const drift of [-1, 1]) flyby(c, 0, 0, drift);
  expect(offsets).toEqual([672, -672]);
  flyby(c, 90, 0, 1);
  flyby(c, 90, 1, 1);
  expect(offsets).toHaveLength(2);
});
