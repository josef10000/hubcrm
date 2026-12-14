import type { OfficeArea } from "../officeModel";
import type { Obstacle, Point } from "../officeNavigation";

export const opening = 40;
export function roomPlan(area: OfficeArea, areas: OfficeArea[]) {
  const x = Math.round(area.x * 10),
    y = Math.round(area.y * 6.4);
  const neighbors = areas.filter((a) => a !== area && Math.abs(a.y - area.y) < 2);
  const width = neighbors.length
    ? Math.max(270, Math.min(440, ...neighbors.map((a) => Math.round(Math.abs(a.x - area.x) * 10))))
    : 270;
  const lower = y >= 355;
  const walls: Obstacle[] = [];
  const doors = [{ x, y: y + 98 }];
  if (lower) doors.push({ x, y: y - 62 });
  else walls.push({ x, y: y - 76, w: width, h: 54 });
  const wing = width / 2 - opening;
  for (const side of [-1, 1]) {
    const center = x + side * (opening + wing / 2);
    walls.push(
      { x: center, y: y + 94, w: wing, h: 14 },
      { x: x + side * (width / 2 - 6), y, w: 12, h: 200 },
      { x: x + side * (width / 2 - 25), y: y - 24, w: 22, h: 20 },
    );
    if (lower) walls.push({ x: center, y: y - 76, w: wing, h: 54 });
  }
  return { width, lower, walls, doors };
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
