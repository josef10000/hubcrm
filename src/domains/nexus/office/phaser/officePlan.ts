import type { OfficeArea } from "../officeModel";
import type { Obstacle, Point } from "../officeNavigation";

// Maximum width, left and right cutaways and depth of the recessed facade, in world pixels.
const profiles: Record<string, [number, number, number, number]> = {
  finance: [300, 0, 70, 58],
  content: [330, 78, 0, 44],
  development: [370, 0, 62, 38],
  lounge: [350, 54, 32, 46],
  kitchen: [330, 0, 68, 52],
  game: [410, 42, 0, 34],
  presentation: [390, 74, 0, 56],
  "private-office": [300, 0, 54, 46],
  meeting: [440, 0, 0, 0],
  "team-office": [420, 58, 0, 50],
};
export const opening = 40;
export function roomPlan(area: OfficeArea, areas: OfficeArea[]) {
  const x = Math.round(area.x * 10),
    y = Math.round(area.y * 6.4);
  const neighbors = areas.filter((a) => a !== area && Math.abs(a.y - area.y) < 5);
  const kind =
    (area.kind ?? "bay") === "bay" && ["finance", "content", "development"].includes(area.id)
      ? area.id
      : (area.kind ?? "bay");
  const [limit, left, right, depth] = profiles[kind] ?? [400, 0, 0, 0];
  const width = neighbors.length
    ? Math.max(270, Math.min(limit, ...neighbors.map((a) => Math.round(Math.abs(a.x - area.x) * 10))))
    : Math.max(270,Math.min(limit,kind==='meeting'?390:320));
  const lower = y >= 355;
  const walls: Obstacle[] = [];
  const doors = [{ x, y: y + 98 }];
  if (lower) doors.push({ x, y: y - 62 });
  else walls.push({ x, y: y - 76, w: width, h: 54 });
  const wing = width / 2 - opening;
  for (const side of [-1, 1]) {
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
  return { kind, width, lower, walls, doors, facade: { left, right, depth } };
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
