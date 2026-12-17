import { describe, expect, it } from "vitest";
import { gamesFloor } from "../gamesFloor";
import { starterAgents, starterFloors } from "../officeModel";
import { planOfficeLife } from "../useOfficeLife";
import { officeActivity } from "./officeActivities";
import { paintActivity } from "./activityEffects";

const players = starterAgents
  .slice(0, 2)
  .map((a) => ({ ...a, status: "break" as const, activity: "pool" as const }));
const { areas, props } = gamesFloor("main");
const table = props!.find((p) => p.kind === "pool-table")!;

describe("interactive office", () => {
  it("trades turns at a rotated pool table without swapping positions", () => {
    const rotated = [{ ...table, rotation: 90 }];
    const plans = (now: number) => Array.from(planOfficeLife(players, areas, rotated, true, now).values());
    const first = plans(1000);
    const second = plans(9000);
    expect(first.map((p) => p.facing)).toEqual(["down", "up"]);
    expect(first.map((p) => officeActivity(p.label, 100).pose)).toEqual(["play", "stand"]);
    expect(second.map((p) => p.turn)).toEqual([false, true]);
    expect(first.map((p) => p.y)).toEqual(second.map((p) => p.y));
  });
  it("allows only the active player to draw balls and keeps reduced motion still", () => {
    const draw = (at: number, player: number, time: number) => {
      const p = planOfficeLife(players, areas, [table], true, at).get(players[player].id)!;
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
      ) as Parameters<typeof paintActivity>[0];
      paintActivity(ink, {
        x: p.x * 10,
        y: p.y * 6.4,
        stretch: 1,
        plan: p,
        prop: table,
        elapsed: at,
        time,
        dir: "right",
        meeting: false,
      });
      return commands;
    };
    expect(draw(1000, 1, 1000)).toHaveLength(0);
    expect(draw(1000, 0, 1000)).not.toEqual(draw(3900, 0, 3900));
    expect(draw(1000, 0, 0)).toEqual(draw(3900, 0, 0));
  });
  it("pauses facing the wall panel on upper rows and keeps corridor doors clear", () => {
    const visit = (y: number) =>
      planOfficeLife(players.slice(0, 1), [{ ...starterFloors[0].areas[0], y }], [], true, 0).get(
        players[0].id,
      );
    expect(visit(31)).toMatchObject({ label: "Em pausa", facing: "up", y: 26 });
    expect(visit(70)?.label).not.toBe("Em pausa");
  });
});
