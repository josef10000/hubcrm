import { gymFloor, gymItem } from "../commonsFloor";
import { paintCommons } from "./commonsEffects";
import { expect, it } from "vitest";
import { amenityCatalog, amenitySize, isAmenity } from "../commonsFloor";
import { drawAmenity } from "./commonsArt";

it("keeps every piece of equipment within the texture allocated to it", () => {
  for (const { kind } of amenityCatalog) {
    if (!isAmenity(kind)) throw new Error(kind);
    const pixels: number[][] = [];
    const g = {
      fillStyle() {
        return this;
      },
      fillRect(x: number, y: number, w: number, h: number) {
        pixels.push([x, y, w, h]);
        return this;
      },
    };
    const size = drawAmenity(g as unknown as Parameters<typeof drawAmenity>[0], kind);
    const { w, h } = amenitySize(kind);
    expect(size).toEqual({ width: w, height: h });
    expect(pixels.length).toBeGreaterThan(0);
    expect(
      pixels.filter(([x, y, b, d]) => x < 0 || y < 0 || x + b > w || y + d > h),
      kind,
    ).toEqual([]);
  }
});

it("animates all eight workouts and respects reduced motion", () => {
  const machines = gymFloor("main").props!.filter((p) => gymItem(p.kind));
  expect(new Set(machines.map((p) => p.kind)).size).toBe(8);
  for (const prop of machines) {
    const frame = (elapsed: number, time: number) => {
      const commands: unknown[][] = [];
      const ink = new Proxy(
        {},
        {
          get:
            (_, name) =>
            (...args: unknown[]) => {
              commands.push([name, ...args]);
              return ink;
            },
        },
      ) as Parameters<typeof paintCommons>[0];
      expect(
        paintCommons(
          ink,
          { time, elapsed, x: 100, y: 100, stretch: 1, dir: "up", meeting: false },
          prop,
          0xffccaa,
        ),
      ).toBe(true);
      return commands;
    };
    expect(frame(0, 1), prop.name).not.toEqual(frame(242, 243));
    expect(frame(0, 0), prop.name).toEqual(frame(242, 0));
  }
});
