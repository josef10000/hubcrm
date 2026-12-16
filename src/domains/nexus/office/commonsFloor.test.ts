import { expect, it } from "vitest";
import {
  amenityObstacle,
  commonsFloor,
  gymFloor,
  commonsWalls,
  fitCommonsFloor,
  isAmenity,
  isCommonsFloor,
} from "./commonsFloor";
import {
  initialOfficeConfiguration,
  readSharedOfficeConfiguration,
  sharedOfficePayload,
} from "./officeConfiguration";
import {
  createTemplateFloor,
  MAIN_OPERATION_ID,
  normalizeOfficeFloor,
  starterAgents,
  starterFloors,
} from "./officeModel";
import { officeRoute, officeSpot } from "./officeNavigation";
import { landing } from "./phaser/liftTraffic";

it("installs the shared floor once without duplicating games, creating agents or undoing an explicit removal", () => {
  const prior = sharedOfficePayload({
    ...initialOfficeConfiguration,
    operations: [{ id: MAIN_OPERATION_ID, name: "Main", kind: "general", gamesAdded: true }],
    floors: starterFloors,
  });
  const migrated = readSharedOfficeConfiguration(prior)!;
  expect(migrated.agents.map((a) => a.id)).toEqual(starterAgents.map((a) => a.id));
  expect(migrated.floors).toHaveLength(3);
  expect(isCommonsFloor(migrated.floors[1].areas)).toBe(true);
  expect(readSharedOfficeConfiguration(sharedOfficePayload(migrated))?.floors).toEqual(migrated.floors);
  expect(
    readSharedOfficeConfiguration(sharedOfficePayload({ ...migrated, floors: starterFloors }))?.floors,
  ).toEqual(starterFloors);
});
it("keeps a customized floor stable and its elevator in the public corridor", () => {
  const floor = createTemplateFloor("op", 3, "commons", "oak");
  const props = floor.props!;
  expect(normalizeOfficeFloor(floor).props).toEqual(props);
  const access = props.find((p) => p.kind === "elevator")!;
  const equipment = props.filter((p) => isAmenity(p.kind));
  const fixed = fitCommonsFloor([...equipment, { ...access, x: 22, y: 35 }, access]);
  expect(fixed).toEqual(props);
  const copy = { ...equipment.find((p) => p.kind === "dining-table")!, id: "extra" };
  expect(fitCommonsFloor([...props, copy])).toEqual(props);
  const more = fitCommonsFloor([...props.filter((p) => p.id !== equipment.at(-1)?.id), copy]);
  expect(more.at(-1)?.id).toBe("extra");
  expect(more.at(-1)).not.toEqual(copy);
  expect(fitCommonsFloor(more)).toEqual(more);
  expect(normalizeOfficeFloor({ ...floor, props: [] }).props).toEqual([]);
});
it.each([false, true])(
  "routes from the lift to every exercise, food counter and seating position without crossing a partition",
  (gym) => {
    const { areas, props } = gym ? gymFloor("op") : commonsFloor("op");
    expect(fitCommonsFloor(props!, gym)).toEqual(props);
    if (gym) expect(props).toHaveLength(15);
    const equipment = props!.filter((p) => isAmenity(p.kind));
    const obstacles = [...(gym ? [] : commonsWalls), ...equipment.map(amenityObstacle)];
    const door = landing(props!, obstacles, areas)!;
    expect(door.y).toBeGreaterThan(590);
    for (const piece of equipment) {
      const places =
        piece.kind === "punching-bag"
          ? [[48, 16]]
          : piece.kind === "bike"
            ? [[0, 20]]
            : piece.kind === "elliptical"
              ? [[0, 19]]
              : piece.kind === "press"
                ? [[0, 26]]
                : piece.kind === "rower"
                  ? [[0, 29]]
                  : piece.kind === "pulley"
                    ? [[0, 30]]
                    : piece.kind === "treadmill"
                      ? [[0, 18]]
                      : [-27, 27].map((dx) => [
                          dx,
                          piece.kind === "dining-table" ? 36 : piece.kind === "weights" ? 55 : 70,
                        ]);
      for (const [dx, dy] of places) {
        const target = { x: piece.x * 10 + dx, y: piece.y * 6.4 + dy };
        const point = officeSpot(target, obstacles, [])!;
        expect(Math.hypot(point.x - target.x, point.y - target.y), piece.name).toBeLessThan(13);
        expect(officeRoute(door, point, obstacles).at(-1), piece.name).toEqual(point);
        expect(officeRoute(point, door, obstacles).at(-1), piece.name).toEqual(door);
      }
    }
  },
);
