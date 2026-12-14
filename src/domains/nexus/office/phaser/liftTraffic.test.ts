import { it, expect } from "vitest";
import { LiftRegistry, LiftTraffic, landing } from "./liftTraffic";
import { starterFloors } from "../officeModel";
import { gamesFloor } from "../gamesFloor";
import { roomPlan } from "./officePlan";
import { officeRoute, type Point } from "../officeNavigation";

const door = { x: 744, y: 612 };
const free = () => true;
it("queues simultaneous arrivals at the entrance until the previous visitor walks away", () => {
  const lift = new LiftTraffic();
  const active = new Set(["a", "b", "c"]);
  const occupants = new Map<string, Point>();
  const tick = (time: number) => lift.step(active, occupants, door, time, false, free);
  expect(tick(0).enter).toBe("a");
  occupants.set("a", door);
  expect(tick(150).hold).toBe("a");
  expect(lift.open).toBeGreaterThan(0);
  expect(tick(400).hold).toBeUndefined();
  expect(tick(1600).enter).toBeUndefined();
  occupants.set("a", { x: 684, y: 600 });
  active.delete("b");
  expect(tick(1700).enter).toBeUndefined();
  expect(tick(2020).enter).toBe("c");
});
it("keeps the old floor occupied until the passenger reaches the lift and the shutters close", () => {
  const lift = new LiftTraffic(),
    registry = new LiftRegistry(),
    origin = {},
    destination = {};
  registry.claim("a", origin);
  const passengers = new Map([["a", { x: 624, y: 600 }]]);
  const tick = (t: number) => lift.step(new Set(), passengers, door, t, false, free);
  expect(tick(0).leave).toBeUndefined();
  passengers.set("a", door);
  expect(tick(1000).hold).toBe("a");
  expect(tick(1100).leave).toBeUndefined();
  expect(registry.available("a", destination)).toBe(false);
  expect(tick(1400).leave).toBe("a");
  expect(lift.open).toBe(0);
  registry.release("a", origin);
  expect(registry.available("a", destination)).toBe(true);
});
it("cancels a departure if the agent returns before boarding", () => {
  const lift = new LiftTraffic();
  const positions = new Map([["a", door]]);
  lift.step(new Set(), positions, door, 0, false, free);
  expect(lift.step(new Set(["a"]), positions, door, 200, false, free).leave).toBeUndefined();
  expect(lift.step(new Set(["a"]), positions, door, 900, false, free).enter).toBeUndefined();
});
it("connects the lobby to every room with a fallback door for custom floors", () => {
  for (const floor of [starterFloors[0], gamesFloor("main")]) {
    const walls = floor.areas.flatMap((a) => (a.openPlan ? [] : roomPlan(a, floor.areas).walls));
    for (const props of [floor.props!, []]) {
      const entrance = landing(props, walls)!;
      for (const area of floor.areas) {
        const from = { x: Math.round((area.x * 10) / 12) * 12, y: Math.round((area.y * 6.4) / 12) * 12 };
        expect(officeRoute(from, entrance, walls).at(-1)).toEqual(entrance);
      }
    }
  }
});
