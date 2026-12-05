export interface Point {
  x: number;
  y: number;
}
export interface Obstacle {
  x: number;
  y: number;
  w: number;
  h: number;
}
const step = 12;
export function officeRoute(
  start: Point,
  goal: Point,
  obstacles: Obstacle[],
  occupied: Point[] = [],
): Point[] {
  const cols = 84,
    rows = 54;
  const cell = (p: Point) => ({
    x: Math.max(1, Math.min(cols - 2, Math.round(p.x / step))),
    y: Math.max(7, Math.min(rows - 2, Math.round(p.y / step))),
  });
  const blocked = (x: number, y: number) =>
    obstacles.some(
      (o) =>
        Math.abs(x * step - o.x) < o.w / 2 + 9 &&
        Math.abs(y * step - o.y) < o.h / 2 + 9,
    ) || occupied.some((p) => Math.hypot(x * step - p.x, y * step - p.y) < 32);
  const source = cell(start),
    target = cell(goal);
  const queue = [source],
    previous = new Map<string, Point | null>([
      [source.x + "," + source.y, null],
    ]);
  let closest = source,
    distance = Infinity;
  for (let i = 0; i < queue.length; i++) {
    const current = queue[i];
    const d = Math.hypot(current.x - target.x, current.y - target.y);
    if (d < distance) {
      closest = current;
      distance = d;
    }
    if (d === 0) break;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const next = { x: current.x + dx, y: current.y + dy },
        key = next.x + "," + next.y;
      if (
        next.x < 1 ||
        next.x >= cols - 1 ||
        next.y < 7 ||
        next.y >= rows - 1 ||
        previous.has(key) ||
        blocked(next.x, next.y)
      )
        continue;
      previous.set(key, current);
      queue.push(next);
    }
  }
  const path: Point[] = [];
  let cursor: Point | null = closest;
  while (cursor && (cursor.x !== source.x || cursor.y !== source.y)) {
    path.unshift({ x: cursor.x * step, y: cursor.y * step });
    cursor = previous.get(cursor.x + "," + cursor.y) ?? null;
  }
  return path;
}
