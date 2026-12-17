import { it, expect } from "vitest";
import { LiftRegistry, LiftTraffic, landing, reserveLobby } from "./liftTraffic";
import { starterFloors, floorTemplates, createTemplateFloor } from "../officeModel";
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

it("reserves the entire cabin outside closed rooms, even with an old lift saved in the meeting room", () => {
  const floors = [
    ...starterFloors,
    ...floorTemplates.map((item) => createTemplateFloor("op", 1, item.id, "oak")),
  ];
  for (const floor of floors) {
    const rooms = reserveLobby(floor.areas.map((a) => (a.y > 55 && !a.openPlan ? { ...a, y: 75 } : a)));
    if (rooms.some((a) => a.openPlan)) continue;
    const walls = rooms.flatMap((a) => roomPlan(a, rooms).walls);
    const moved = {
      id: "bad",
      name: "Elevador",
      kind: "elevator" as const,
      x: rooms[0].x,
      y: rooms[0].y,
      size: 88,
    };
    for (const props of [[moved], [], floor.props ?? []]) {
      const cabin = landing(props, walls, rooms)!;
      expect(cabin.y).toBe(624);
      for (const area of rooms) {
        expect(cabin.y - 56).toBeGreaterThan(Math.round(area.y * 6.4) + 103);
        if (area.y > 55) expect(Math.abs(cabin.x - area.x * 10)).toBeGreaterThanOrEqual(80);
      }
      expect(officeRoute({ x: 888, y: 600 }, cabin, walls).at(-1)).toEqual(cabin);
    }
  }
});

it("eases both ends of the lift travel while the visitor remains inside",()=>{
  const lift=new LiftTraffic();
  const people=new Map<string,Point>();
  const tick=(time:number)=>lift.step(new Set(["visitor"]),people,door,time,false,free);
  expect(tick(0).enter).toBe("visitor");
  people.set("visitor",door);
  expect(tick(95).hold).toBe("visitor");
  expect(lift.open).toBeCloseTo(.15625);
  tick(190);
  expect(lift.open).toBeCloseTo(.5);
  tick(285);
  expect(lift.open).toBeCloseTo(.84375);
  expect(tick(380).hold).toBeUndefined();
  expect(lift.open).toBe(1);
});
