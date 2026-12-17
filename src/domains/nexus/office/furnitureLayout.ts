import {fitCommonsFloor, isGym, isCommonsFloor, isAmenity} from "./commonsFloor";
import {fitGamesFloor,isGamesFloor} from "./gamesFloor";
import type { OfficeArea, OfficeProp, OfficePropKind, OfficeRoomKind } from "./officeModel";
import { roomPlan } from "./phaser/officePlan";
import { campusOf, fitCampus } from "./campus";

const rooms: Partial<Record<OfficePropKind, OfficeRoomKind[]>> = {
  "meeting-table": ["meeting"],
  "coffee-table": ["lounge"],
  sofa: ["lounge"],
  pouf: ["lounge"],
  "pool-table": ["game"],
  arcade:["game"],foosball:["game"],"air-hockey":["game"],
  fridge: ["kitchen"],
  "kitchen-counter": ["kitchen"],
  desk: ["bay", "private-office", "team-office"],
  workstation: ["bay", "private-office", "team-office"],
  whiteboard: ["bay", "presentation", "team-office", "meeting"],
};

const lobby = (p: OfficeProp) => p.kind === "stairs" || p.kind === "elevator";

// Logical canvas pixels. Reserve the whole tabletop, including seats, not just its walking obstacle.
function footprint(p: OfficeProp) {
  const width = (p.kind === "meeting-table" ? 144 : p.size) * 0.75;
  const ratio =
    p.kind === "workstation"
      ? 0.74
      : p.kind === "sofa"
        ? 0.53
        : ["plant", "bookshelf", "coffee-table", "whiteboard"].includes(p.kind)
          ? 1
          : 0.61;
  const height = width * ratio;
  return (p.rotation ?? 0) % 180 ? { w: height, h: width } : { w: width, h: height };
}

export function fitFurniture(areas: OfficeArea[], props: OfficeProp[]) {
  if(areas[0]?.id.startsWith('club-'))return props.filter(lobby);
  const campus = campusOf(areas);
  if (campus) return fitCampus(campus, props);
  if (areas[0]?.id.startsWith("museum-")) return props;
  if(isCommonsFloor(areas)) return fitCommonsFloor(props,isGym(areas));
  if(isGamesFloor(areas))return fitGamesFloor(props);
  const plans = areas.map((area) => ({ area, ...roomPlan(area, areas) }));
  const placed: OfficeProp[] = [];
  const occupied: Array<{ x: number; y: number; w: number; h: number }> = [];
  for (const prop of props) {
    if(isAmenity(prop.kind))continue;
    if (prop.hidden || lobby(prop)) {
      placed.push(prop);
      continue;
    }
    const { w, h } = footprint(prop);
    const compatible = rooms[prop.kind];
    const choices = plans.filter(({ area }) => !compatible || compatible.includes(area.kind ?? "bay"));
    const distance = (a: OfficeArea) => Math.hypot((a.x - prop.x) * 10, (a.y - prop.y) * 6.4);
    choices.sort((a, b) => distance(a.area) - distance(b.area));
    for (const { area, width, facade } of choices) {
      const cx = area.x * 10,
        cy = area.y * 6.4;
      const fits = (x: number, y: number) => {
        const dx = Math.abs(x - cx),
          dy = y - cy;
        if (dx + w / 2 > width / 2 - 17 || dy - h / 2 < -44 || dy + h / 2 > 80) return false;
        // Furniture must stay inside the L or U shaped footprint even if the
        // entire object fits in the empty space beyond a recessed wall.
        if (dy + h / 2 > 84 - facade.depth &&
          (x - w / 2 < cx - width / 2 + facade.left ||
           x + w / 2 > cx + width / 2 - facade.right)) return false;
        if (dx < w / 2 + 48 && dy + h / 2 > 53) return false;
        if (x - w / 2 < 8 || x + w / 2 > 992 || y - h / 2 < 76 || y + h / 2 > 632) return false;
        if (
          plans.some((plan) =>
            plan.walls.some(
              (b) => Math.abs(b.x - x) < (b.w + w) / 2 + 3 && Math.abs(b.y - y) < (b.h + h) / 2 + 3,
            ),
          )
        )
          return false;
        return !occupied.some(
          (b) => Math.abs(b.x - x) < (b.w + w) / 2 + 5 && Math.abs(b.y - y) < (b.h + h) / 2 + 5,
        );
      };
      const side = prop.x < area.x ? -1 : 1;
      const edge = width / 2 - 50;
      const offsets =
        prop.kind === "sofa"
          ? [[0, -16]]
          : prop.kind === "coffee-table"
            ? [[0, 33]]
            : ["plant", "whiteboard", "bookshelf", "pouf", "fridge"].includes(prop.kind)
              ? [
                  [side * edge, 21],
                  [-side * edge, 21],
                  [side * edge, 51],
                  [-side * edge, 51],
                ]
              : [
                  [0, 3],
                  [-76, 4],
                  [76, 4],
                ];
      const legacySofa = prop.kind === "sofa" && prop.x === area.x && prop.y === area.y;
      const locations = [
        ...(legacySofa ? [] : [[prop.x, prop.y]]),
        ...offsets.map(([dx, dy]) => [(cx + dx) / 10, (cy + dy) / 6.4]),
      ];
      const spot = locations.find(([x, y]) => fits(x * 10, y * 6.4));
      if (!spot) continue;
      const [x, y] = spot;
      occupied.push({ x: x * 10, y: y * 6.4, w, h });
      placed.push({ ...prop, x, y });
      break;
    }
  }
  return placed;
}
