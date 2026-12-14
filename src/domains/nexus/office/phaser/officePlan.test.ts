import { expect, it } from "vitest";
import { starterFloors, createOperationFloor } from "../officeModel";
import { officeRoute } from "../officeNavigation";
import { roomPlan, advanceDoor } from "./officePlan";

it("connects every room and the lift lobby through walkable doorways", () => {
  for (const floor of [starterFloors[0], createOperationFloor("test", "Demo")]) {
    const walls = floor.areas.flatMap((a) => roomPlan(a, floor.areas).walls);
    const props = (floor.props ?? []).map((p) => ({
      x: p.x * 10,
      y: p.y * 6.4 + 5,
      w: p.size * 0.75 * 0.85,
      h: Math.min(42, p.size * 0.36),
    }));
    const destinations = [
      ...floor.areas.map((a) => ({
        x: Math.round((a.x * 10 - 85) / 12) * 12,
        y: Math.round((a.y * 6.4 + 6) / 12) * 12,
      })),
      { x: 888, y: 600 },
    ];
    for (const from of destinations)
      for (const to of destinations) {
        if (from === to) continue;
        const route = officeRoute(from, to, [...walls, ...props]);
        expect(route.at(-1), JSON.stringify({ from, to })).toEqual(to);
      }
  }
});
it("keeps a door open until the last person has cleared the threshold", () => {
  const d = { x: 500, y: 280, until: 0, open: 0 };
  const first = { x: 510, y: 270 },
    second = { x: 515, y: 303 };
  advanceDoor(d, [first, second], 100, 80, false);
  expect(d.open).toBeGreaterThan(0);
  advanceDoor(d, [second], 600, 80, true);
  advanceDoor(d, [], 1000, 100, false);
  expect(d.open).toBe(1);
  advanceDoor(d, [], 1100, 80, false);
  expect(d.open).toBeLessThan(1);
  advanceDoor(d, [], 1400, 16, true);
  expect(d.open).toBe(0);
});
