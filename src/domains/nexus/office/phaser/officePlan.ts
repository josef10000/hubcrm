import type { OfficeArea } from "../officeModel";
import type { Obstacle, Point } from "../officeNavigation";

// Maximum width, left and right cutaways and depth of the recessed facade, in world pixels.
const profiles: Record<string, [number, number, number, number]> = {
  bay: [386, 66, 0, 55],
  finance: [300, 0, 82, 60],
  content: [330, 86, 0, 54],
  development: [370, 32, 78, 59],
  lounge: [350, 72, 32, 52],
  kitchen: [330, 0, 68, 52],
  game: [410, 42, 64, 34],
  presentation: [390, 74, 0, 56],
  "private-office": [300, 0, 54, 46],
  meeting: [440, 0, 0, 0],
  "team-office": [420, 76, 0, 55],
};
export const opening = 40;
// A 206 px room needs a full walking lane between facades. A 30 px gap
// accommodates the path grid (12 px), including the two 9 px wall margins.
const verticalPitch = 236;
const minWidth = 270;
const gutter = 10;

/** Pick the nearest legal centre without moving surrounding rooms or blocking the lift. */
export function nextRoomPosition(areas: OfficeArea[], preferred: Point = { x: 50, y: 32 }) {
  if (areas.some(a => a.openPlan)) return undefined;
  const fits = (x: number, y: number) => areas.every(a =>
    Math.abs(Math.round(a.y * 6.4) - Math.round(y * 6.4)) >= verticalPitch ||
    Math.abs(Math.round(a.x * 10) - Math.round(x * 10)) >= minWidth + gutter);
  const px = Math.max(14, Math.min(86, preferred.x));
  const py = Math.max(29, Math.min(72.1, preferred.y));
  if (fits(px, py)) return {x:px, y:py};
  let best: Point | undefined;
  let distance = Infinity;
  for (let y = 29; y <= 72; y++) {
    for (let x = 14; x <= 86; x++) {
      const d = ((px - x) * 10) ** 2 + ((py - y) * 6.4) ** 2;
      if (d < distance && fits(x, y)) {
        best = { x, y };
        distance = d;
      }
    }
  }
  return best;
}

export function roomPlan(area: OfficeArea, areas: OfficeArea[]) {
  const x = Math.round(area.x * 10),
    y = Math.round(area.y * 6.4);
  // Staggered rooms can share a side wall even if their centres are not aligned.
  const neighbors = areas.filter((a) => !a.openPlan && a.id !== area.id &&
    Math.abs(Math.round(a.y * 6.4) - y) < verticalPitch);
  const kind = area.decor && ["development","finance","content"].includes(area.decor) ? area.decor :
    (area.kind ?? "bay") === "bay" && ["finance", "content", "development"].includes(area.id)
      ? area.id
      : (area.kind ?? "bay");
  const [limit, left, right, depth] = profiles[kind] ?? [400, 0, 0, 0];
  const width = Math.max(minWidth, Math.min(
    limit, 2 * Math.min(x - 6, 994 - x),
    ...neighbors.map((a) => Math.abs(Math.round(a.x * 10) - x) - gutter),
  ));
  const lower = y >= 355;
  const walls: Obstacle[] = [];
  const doors: Point[] = [];
  // Recess the meeting-room slider between two projecting wings. The
  // returns stay inside the clearance already reserved for the doorway.
  const inset = kind === "meeting" ? 29 : 0;
  const facade = { left, right, depth, inset };
  if (area.openPlan) return { kind, width, lower, walls, doors, facade };
  doors.push({ x, y: y + 98 - inset });
  if (lower) doors.push({ x, y: y - 62 });
  else walls.push({ x, y: y - 76, w: width, h: 54 });
  const wing = width / 2 - opening;
  for (const side of [-1, 1]) {
    if (inset) walls.push({
      x: x + side * (opening + 4), y: y + 94 - inset / 2, w: 8, h: inset,
    });
    const cut = side < 0 ? left : right;
    const center = x + side * (opening + (wing - cut) / 2);
    if (cut) {
      const corner = x + side * (width / 2 - cut);
      walls.push(
        { x: corner + (side * cut) / 2, y: y + 94 - depth, w: cut, h: 14 },
        { x: corner, y: y + 98 - depth / 2, w: 10, h: depth },
      );
    }
    walls.push(
      { x: center, y: y + 94, w: wing - cut, h: 14 },
      { x: x + side * (width / 2 - 6), y: y - (cut ? depth / 2 : 0), w: 12, h: 200 - (cut ? depth : 0) },
      { x: x + side * (width / 2 - 25), y: y - 24, w: 22, h: 20 },
    );
    if (lower) walls.push({ x: x + side * (opening + wing / 2), y: y - 76, w: wing, h: 54 });
  }
  return { kind, width, lower, walls, doors, facade };
}

export function advanceDoor(
  door: Point & { until: number; open: number },
  points: Point[],
  time: number,
  delta: number,
  instant: boolean,
) {
  const near = points.some((p) => Math.abs(p.x - door.x) < 54 && Math.abs(p.y - door.y) < 42);
  if (near) door.until = time + 420;
  const target = time < door.until ? 1 : 0;
  const step = instant ? 1 : Math.min(delta, 100) / 235;
  door.open = target ? Math.min(1, door.open + step) : Math.max(0, door.open - step);
}
