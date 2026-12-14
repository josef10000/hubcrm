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
    // Diagonal steps cover more ground even when both paths have as many nodes.
    const distance = (route:typeof before) => route.reduce((sum,point,index)=>{
      const previous = route[index-1] ?? start;
      return sum+Math.hypot(point.x-previous.x,point.y-previous.y);
    },0);
    expect(distance(after)).toBeGreaterThan(distance(before));
  });
});

it("takes direct diagonal routes but cannot slip through blocked corners", () => {
  const a = { x: 120, y: 120 },
    b = { x: 144, y: 144 };
  expect(officeRoute(a, b, [])).toEqual([{ x: 132, y: 132 }, b]);
  const walls = [
    { x: 132, y: 120, w: 4, h: 4 },
    { x: 120, y: 132, w: 4, h: 4 },
  ];
  const route = officeRoute(a, b, walls);
  expect(route[0]).not.toEqual({ x: 132, y: 132 });
  expect(route.at(-1)).toEqual(b);
});

it("stops at a reachable boundary if a floor is divided", () => {
  const route = officeRoute({ x: 120, y: 120 }, { x: 360, y: 120 }, [
    { x: 240, y: 320, w: 6, h: 640 },
  ]);
  expect(route.at(-1)).toEqual({ x: 228, y: 120 });
});
