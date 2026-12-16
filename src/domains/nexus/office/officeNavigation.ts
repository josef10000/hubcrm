export interface Point {
  x: number;
  y: number;
}
export interface Obstacle extends Point {
  w: number;
  h: number;
}

const step = 12,
  cols = 84,
  rows = 55, // Last navigable row at y=624, below the ground-floor facades.
  count = cols * rows;
const point = (id: number) => ({
  x: (id % cols) * step,
  y: Math.floor(id / cols) * step,
});
const cell = (p: Point) =>
  Math.max(2, Math.min(cols - 3, Math.round(p.x / step))) +
  Math.max(7, Math.min(rows - 3, Math.round(p.y / step))) * cols;
const directions = [
  1,
  -1,
  cols,
  -cols,
  cols + 1,
  cols - 1,
  -cols + 1,
  -cols - 1,
];
const free = (p: Point, obstacles: Obstacle[], occupied: Point[]) =>
  !obstacles.some(
    (o) =>
      Math.abs(p.x - o.x) < o.w / 2 + 9 && Math.abs(p.y - o.y) < o.h / 2 + 9,
  ) && !occupied.some((o) => (p.x - o.x) ** 2 + (p.y - o.y) ** 2 < 32 ** 2);

// Search outwards only when a chair, actor or recently moved prop blocks the target.
function nearest(goal: Point, available: (id: number) => boolean) {
  const center = cell(goal);
  if (available(center)) return center;
  let best = -1,
    distance = Infinity;
  for (
    let radius = 1;
    radius < cols && (radius - 1) * step < distance;
    radius++
  ) {
    const check = (x: number, y: number) => {
      if (x < 2 || x >= cols - 2 || y < 7 || y >= rows - 2) return;
      const id = y * cols + x;
      const d = Math.hypot(x * step - goal.x, y * step - goal.y);
      if (d < distance && available(id)) {
        best = id;
        distance = d;
      }
    };
    const x = center % cols,
      y = Math.floor(center / cols);
    for (let offset = -radius; offset <= radius; offset++) {
      check(x + offset, y - radius);
      check(x + offset, y + radius);
      if (Math.abs(offset) < radius) {
        check(x - radius, y + offset);
        check(x + radius, y + offset);
      }
    }
  }
  return best;
}

export function officeSpot(
  goal: Point,
  obstacles: Obstacle[],
  occupied: Point[],
) {
  const id = nearest(goal, (id) => free(point(id), obstacles, occupied));
  return id < 0 ? undefined : point(id);
}

// Octile A*. A diagonal must clear both side cells, even through a doorway.
export function officeRoute(
  start: Point,
  goal: Point,
  obstacles: Obstacle[],
  occupied: Point[] = [],
): Point[] {
  const cells = new Int8Array(count);
  const available = (id: number) => {
    if (cells[id]) return cells[id] > 0;
    const x = id % cols,
      y = Math.floor(id / cols);
    const ok =
      x >= 2 &&
      x < cols - 2 &&
      y >= 7 &&
      y < rows - 2 &&
      free(point(id), obstacles, occupied);
    cells[id] = ok ? 1 : -1;
    return ok;
  };
  const source = cell(start),
    target = nearest(goal, available);
  if (target < 0 || target === source) return [];
  const hx = target % cols,
    hy = Math.floor(target / cols);
  function heuristic(id: number) {
    const dx = Math.abs((id % cols) - hx),
      dy = Math.abs(Math.floor(id / cols) - hy);
    return 10 * Math.max(dx, dy) + 4 * Math.min(dx, dy);
  }
  const cost = new Uint16Array(count).fill(65535);
  const parent = new Int16Array(count).fill(-1);
  const closed = new Uint8Array(count);
  const queue = [source];
  cost[source] = 0;
  let closest = source;
  while (queue.length) {
    let index = 0,
      score = Infinity;
    for (let i = 0; i < queue.length; i++) {
      const value = cost[queue[i]] + heuristic(queue[i]);
      if (value <= score) {
        score = value;
        index = i;
      }
    }
    const current = queue[index];
    queue[index] = queue[queue.length - 1];
    queue.pop();
    closed[current] = 1;
    if (heuristic(current) < heuristic(closest)) closest = current;
    if (current === target) break;
    for (const offset of directions) {
      const id = current + offset;
      if (closed[id] || !available(id)) continue;
      const diagonal = Math.abs(offset) !== 1 && Math.abs(offset) !== cols;
      if (diagonal) {
        const vertical = Math.sign(offset) * cols;
        if (!available(current + vertical) || !available(id - vertical))
          continue;
      }
      const next = cost[current] + (diagonal ? 14 : 10);
      if (next >= cost[id]) continue;
      if (parent[id] === -1) queue.push(id);
      cost[id] = next;
      parent[id] = current;
    }
  }
  const route: Point[] = [];
  for (let id = closest; id !== source; id = parent[id]) route.push(point(id));
  return route.reverse();
}
