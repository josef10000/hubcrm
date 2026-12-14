import { simulationStep } from "./useOfficeSimulation";
import { expect, it } from "vitest";
import { gamesFloor, isGamesFloor, fitGamesFloor } from "./gamesFloor";
import {
  initialOfficeConfiguration,
  readSharedOfficeConfiguration,
  sharedOfficePayload,
} from "./officeConfiguration";
import { starterOperations, starterFloors, starterAgents } from "./officeModel";
import { planOfficeLife } from "./useOfficeLife";

it("adds the open arcade once and keeps an explicit deletion", () => {
  const old = sharedOfficePayload({
    ...initialOfficeConfiguration,
    operations: starterOperations,
    floors: starterFloors,
  });
  const migrated = readSharedOfficeConfiguration(old)!;
  expect(migrated.floors.filter((f) => isGamesFloor(f.areas))).toHaveLength(1);
  const restored = readSharedOfficeConfiguration(sharedOfficePayload(migrated))!;
  expect(restored.floors).toEqual(migrated.floors);
  expect(
    readSharedOfficeConfiguration(sharedOfficePayload({ ...restored, floors: starterFloors }))?.floors,
  ).toEqual(starterFloors);
});
it("keeps six machines and the open layout stable across saves", () => {
  const floor = gamesFloor("demo");
  const props = floor.props!;
  expect(props.filter((p) => p.kind === "arcade")).toHaveLength(6);
  expect(fitGamesFloor(props)).toEqual(props);
  expect(fitGamesFloor([...props, { ...props[0], id: "copy" }]).at(-1)?.x).not.toBe(props[0].x);
});
it("reserves separate positions for pool players and arcade visitors", () => {
  const { areas, props } = gamesFloor("demo");
  const agents = starterAgents
    .slice(0, 4)
    .map((a, i) => ({ ...a, status: "break" as const, activity: i < 2 ? ("pool" as const) : undefined }));
  const plans = [...planOfficeLife(agents, areas, props!, true, 1000).values()];
  expect(plans.filter((p) => p.label.includes("tacada"))).toHaveLength(2);
  expect(new Set(plans.map((p) => p.x + "," + p.y)).size).toBe(4);
});

it("visits the arcade only on a simulated break and returns for work",()=>{
 const [agent]=starterAgents;
 const floors=initialOfficeConfiguration.floors;
 const {preview}=simulationStep(agent,floors,1,0);
 expect(preview.floorId).toBe("office-arcade");
 const back=simulationStep({...agent,...preview},floors,3,0);
 expect(back.preview.status).toBe("working");
 expect(back.preview.floorId).toBe(agent.floorId);
});
