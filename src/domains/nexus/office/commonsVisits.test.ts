import { expect, it } from "vitest";
import { amenityObstacle, gymFloor, commonsFloor, commonsWalls, isAmenity } from "./commonsFloor";
import { CommonsVisits, checkoutDuration, mealDuration, returnDuration, setDuration, waterDuration } from "./commonsVisits";
import { starterAgents, starterFloors } from "./officeModel";
import { planOfficeLife } from "./useOfficeLife";
import { simulationStep } from "./useOfficeSimulation";
import { officeRoute, officeSpot } from "./officeNavigation";
import { officeActivity } from "./phaser/officeActivities";

const floor = commonsFloor(starterFloors[0].operationId);
const gymLevel = gymFloor(floor.operationId);
const props = floor.props!;
const visitors = (kind: string) =>
  starterAgents.slice(0, 4).map((a, i) => ({
    ...a,
    look: i,
    floorId: kind === "gym" ? gymLevel.id : floor.id,
    areaId: (kind === "gym" ? gymLevel : floor).areas.find((a) => a.kind === kind)!.id,
    status: "break" as const,
  }));

it("reserves seats, pays only after reaching a counter and keeps each tray with its owner", () => {
  const visitorsState = visitors("shop");
  const before = JSON.stringify(visitorsState);
  const visits = new CommonsVisits();
  const plan = () => planOfficeLife(visitorsState, floor.areas, props, true, 100000, visits);
  const queue = plan();
  const ids = visitorsState.map((a) => a.id);
  expect(new Set([...queue.values()].map((p) => p.x))).toHaveLength(4);
  for (const id of ids) {
    const choice = queue.get(id)!;
    expect(choice.label).toBe("Escolhendo o lanche");
    expect(officeActivity(choice.label, 3100).label).toBe("Pagando");
    visits.arrive(id, choice, 5000);
    visits.arrive(id, choice, 5000 + checkoutDuration - 1);
    expect(plan().get(id)?.seated).toBe(false);
    visits.arrive(id, choice, 5000 + checkoutDuration);
  }
  const served = plan();
  expect([...served.values()].every((p) => p.seated && p.tray)).toBe(true);
  expect(new Set([...served.values()].map((p) => p.x))).toHaveLength(4);
  expect(JSON.stringify(visitorsState)).toEqual(before);
  expect(planOfficeLife(visitorsState.reverse(), floor.areas, props, true, 100000, visits)).toEqual(served);
  visits.clear();
  expect(plan().get(ids[0])?.tray).toBeFalsy();
});

it("places visitors at accessible positions around the gym, store, and dining tables", () => {
  const obstacles = [...commonsWalls, ...props.filter((p) => isAmenity(p.kind)).map(amenityObstacle)];
  for (const kind of ["shop", "dining"]) {
    const plans = planOfficeLife(visitors(kind), floor.areas, props, true, 0);
    expect(plans.size).toBe(4);
    for (const p of plans.values()) {
      const goal = { x: p.x * 10, y: p.y * 6.4 };
      const spot = officeSpot(goal, obstacles, [])!;
      expect(Math.hypot(goal.x - spot.x, goal.y - spot.y)).toBeLessThan(14);
      expect(officeRoute({ x: 504, y: 600 }, goal, obstacles).at(-1)).toEqual(spot);
    }
  }
});

it("keeps simulated visits inside the current operation and clears them on return", () => {
  const a = starterAgents[0];
  const floors = [...starterFloors, floor, gymLevel];
  expect(simulationStep(a, floors, 2, 1).preview).toMatchObject({
    activity: "meal",
    floorId: floor.id,
    status: "break",
  });
  const gym = simulationStep(a, floors, 4, 3).preview;
  expect(gym).toMatchObject({ floorId: gymLevel.id, areaId: gymLevel.areas[0].id, status: "break" });
  expect(simulationStep({ ...a, ...gym }, floors, 11, 3).preview.floorId).toBe(a.floorId);
  expect(simulationStep(a, [...starterFloors, commonsFloor("other")], 2, 1).preview.floorId).not.toBe(
    floor.id,
  );
});

it("leaves live tasks untouched and switches gym poses to match the equipment", () => {
  const guests = visitors("gym");
  const floor = gymLevel,
    props = floor.props!;
  const plans = planOfficeLife(guests, floor.areas, props, true, 0);
  const poses = [...plans.values()].map((plan) => officeActivity(plan.label, 3000).pose);
  expect(poses).toContain("run");
  expect(poses).toContain("use");
  const workers = guests.map((guest) => ({ ...guest, status: "working" as const }));
  expect(planOfficeLife(workers, floor.areas, props, true, 0).size).toBe(0);
  expect(planOfficeLife(guests, floor.areas, props, false, 0).size).toBe(0);
});

it("changes stations after a completed set, skips occupied equipment and releases it when work resumes", () => {
  const state = new CommonsVisits();
  const guests = visitors("gym").slice(0, 2);
  const plan = () => state.plan(guests, gymLevel.areas, gymLevel.props!);
  const first = plan().get(guests[0].id)!;
  const other = plan().get(guests[1].id)!;
  state.arrive(guests[0].id, first, 100);
  state.arrive(guests[0].id, first, 18000);
  expect(plan().get(guests[0].id)).toEqual(first);
  state.arrive(guests[0].id, first, 20000);
  const next = plan().get(guests[0].id)!;
  expect([first.propId, other.propId]).not.toContain(next.propId);
  expect(plan().get(guests[1].id)).toEqual(other);
  expect(state.plan([{ ...guests[0], status: "working" }], gymLevel.areas, gymLevel.props!).size).toBe(0);
});
it("only schedules voluntary exercise for free agents", () => {
  const floors = [...starterFloors, gymLevel, floor];
  for (const status of ["working", "blocked", "review", "offline"] as const) {
    expect(simulationStep({ ...starterAgents[0], status }, floors, 4, 1).preview.floorId).not.toBe(
      gymLevel.id,
    );
  }
  const choices = starterAgents.map((a) => simulationStep(a, floors, 8, 1).preview.floorId === gymLevel.id);
  expect(new Set(choices).size).toBe(2);
});

it("keeps the empty tray until the visitor reaches a return counter", () => {
  const visits = new CommonsVisits();
  const guest = visitors("shop")[0];
  const plan = () => visits.plan([guest], floor.areas, props).get(guest.id)!;
  const counter = plan();
  visits.arrive(guest.id, counter, 0);
  visits.arrive(guest.id, counter, checkoutDuration);
  const chair = plan();
  visits.arrive(guest.id, chair, 10000);
  visits.arrive(guest.id, chair, 10000 + mealDuration - 1);
  expect(plan()).toEqual(chair);
  visits.arrive(guest.id, chair, 10000 + mealDuration);
  const drop = plan();
  expect(drop).toMatchObject({ label: "Devolvendo a bandeja", seated: false, tray: true });
  visits.arrive(guest.id, drop, 40000);
  expect(plan()).toEqual(drop);
  visits.arrive(guest.id, drop, 40000 + returnDuration);
  expect(plan().label).toBe("Escolhendo o lanche");
  expect(plan().tray).toBeFalsy();
});

it("adjusts the load, completes eight reps and pauses for water before the next station", () => {
  const visits = new CommonsVisits();
  const guest = visitors("gym")[1];
  const plan = () => visits.plan([guest], gymLevel.areas, gymLevel.props!).get(guest.id)!;
  const first = plan();
  expect(officeActivity(first.label, 0).label).toBe("Ajustando a carga");
  expect(officeActivity(first.label, setDuration - 1).label).toContain("8/8");
  visits.arrive(guest.id, first, 0);
  visits.arrive(guest.id, first, setDuration);
  const water = plan();
  expect(officeActivity(water.label, 1000).pose).toBe("drink");
  visits.arrive(guest.id, water, 23000);
  visits.arrive(guest.id, water, 23000 + waterDuration);
  expect(plan().label).toBe("Pedalando");
});
