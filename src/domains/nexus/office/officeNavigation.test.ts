import { describe, it, expect } from "vitest";
import { officeRoute } from "./officeNavigation";
describe("office navigation", () => {
  it("walks around a desk instead of crossing its footprint", () => {
    const desk = { x: 480, y: 300, w: 120, h: 72 };
    const route = officeRoute({ x: 360, y: 300 }, { x: 600, y: 300 }, [desk]);
    expect(route.length).toBeGreaterThan(0);
    expect(route.at(-1)).toEqual({ x: 600, y: 300 });
    expect(
      route.every(
        (p) =>
          Math.abs(p.x - desk.x) >= desk.w / 2 + 9 ||
          Math.abs(p.y - desk.y) >= desk.h / 2 + 9,
      ),
    ).toBe(true);
    expect(route.some((p) => Math.abs(p.y - 300) > 45)).toBe(true);
  });
  it("reserves different standing positions for two agents", () => {
    const first = officeRoute({ x: 120, y: 120 }, { x: 480, y: 300 }, []).at(
      -1,
    )!;
    const second = officeRoute(
      { x: 120, y: 120 },
      { x: 480, y: 300 },
      [],
      [first],
    ).at(-1)!;
    expect(
      Math.hypot(first.x - second.x, first.y - second.y),
    ).toBeGreaterThanOrEqual(32);
  });
  it("recalculates the path after moving a piece of furniture", () => {
    const start = { x: 360, y: 300 },
      end = { x: 600, y: 300 };
    const before = officeRoute(start, end, []);
    const after = officeRoute(start, end, [{ x: 480, y: 300, w: 120, h: 72 }]);
    expect(after.length).toBeGreaterThan(before.length);
  });
});
