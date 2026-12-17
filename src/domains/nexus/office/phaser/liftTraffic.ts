import { officeSpot, type Point, type Obstacle } from "../officeNavigation";
import type { OfficeArea, OfficeProp } from "../officeModel";

export const isAccess = (p: OfficeProp) => p.kind === "elevator" || p.kind === "stairs";
// Legacy layouts allowed a user to drag the cabin into a room.
// The bottom corridor must accommodate the whole frame and leave the doorways clear.
export const reserveLobby = (areas: OfficeArea[]) =>
  areas.map((area) => (!area.openPlan && area.y > 72.1 ? { ...area, y: 72.1 } : area));

export function landing(props: OfficeProp[], obstacles: Obstacle[], areas: OfficeArea[] = []) {
  const prop =
    props.find((p) => p.kind === "elevator" && !p.hidden) ?? props.find((p) => isAccess(p) && !p.hidden);
  const rooms = areas.filter((a) => !a.openPlan);
  const y = rooms.length ? 624 : 612;
  const preferred = rooms.length ? 660 : (prop?.x ?? 70) * 10;
  const candidates = Array.from({ length: 75 }, (_, i) => (i + 5) * 12);
  const distance = (x: number) => Math.abs(x - preferred);
  const clear = (x: number) =>
    !obstacles.some(
      (o) =>
        Math.abs(o.x - x) < o.w / 2 + 34 &&
        o.y + o.h / 2 > y - (rooms.length ? 56 : 65) &&
        o.y - o.h / 2 < y + 5,
    );
  const score = (x: number) =>
    distance(x) +
    (rooms.some((a) => a.y > 55 && Math.abs(a.x * 10 - x) < 80) ? 1000 : 0) +
    (x < 160 || x > 875 ? 500 : 0);
  const x = candidates.filter(clear).sort((a, b) => score(a) - score(b))[0];
  if (x !== undefined) return { x, y };
  // Never search into the inside of a room when a custom lobby is crowded.
  return (
    officeSpot({ x: preferred, y }, [...obstacles, { x: 500, y: 290, w: 1000, h: 2 * (y - 300) }], []) ?? null
  );
}

// In the overview, an agent must leave the first canvas before a second one can admit it.
export class LiftRegistry {
  private owners = new Map<string, object>();
  available(id: string, owner: object) {
    return !this.owners.has(id) || this.owners.get(id) === owner;
  }
  claim(id: string, owner: object) {
    this.owners.set(id, owner);
  }
  release(id: string, owner: object) {
    if (this.owners.get(id) === owner) this.owners.delete(id);
  }
  clear(owner: object) {
    for (const [id, current] of this.owners) if (current === owner) this.owners.delete(id);
  }
}

export class LiftTraffic {
  private queue = new Set<string>();
  private passenger?: string;
  private since = 0;
  private next = 0;
  private exiting = false;
  private lastTick = 0;
  open = 0;
  step(
    active: Set<string>,
    positions: Map<string, Point>,
    door: Point,
    time: number,
    instant: boolean,
    available: (id: string) => boolean,
  ) {
    const duration = instant ? 1 : 380;
    const slide = instant ? 1 : Math.min(1, (time - this.lastTick) / 270);
    this.lastTick = time;
    const result: { enter?: string; leave?: string; hold?: string } = {};
    const distance = (p: Point) => Math.hypot(p.x - door.x, p.y - door.y);
    for (const id of this.queue) if (!active.has(id) || positions.has(id)) this.queue.delete(id);
    for (const id of active) if (!positions.has(id)) this.queue.add(id);
    const approaching = [...positions]
      .filter(([id, p]) => !active.has(id) && distance(p) < 52)
      .sort((a, b) => distance(a[1]) - distance(b[1]))[0];
    if (this.passenger) {
      const id = this.passenger;
      if (this.exiting && active.has(id)) {
        this.passenger = undefined;
        this.open = 1;
      } else {
        const progress = Math.min(1, (time - this.since) / duration);
        const eased = progress * progress * (3 - 2 * progress);
        this.open = this.exiting ? 1 - eased : eased;
        if (progress < 1) {
          result.hold = id;
          return result;
        }
        if (this.exiting) result.leave = id;
        this.passenger = undefined;
        this.next = time + (instant ? 1 : 480);
        return result;
      }
    }
    if (approaching) {
      this.open = Math.min(1, this.open + slide);
      if (distance(approaching[1]) < 5 && this.open === 1) {
        this.passenger = approaching[0];
        this.since = time;
        this.exiting = true;
        result.hold = this.passenger;
      }
    } else if ([...positions.values()].some((p) => distance(p) < 43)) {
      this.open = Math.min(1, this.open + slide);
    } else if (time >= this.next) {
      this.open = Math.max(0, this.open - slide);
      if (this.open > 0) return result;
      const id = [...this.queue].find(available);
      this.open = 0;
      if (id) {
        this.passenger = id;
        this.queue.delete(id);
        this.exiting = false;
        this.since = time;
        result.enter = id;
        result.hold = id;
      }
    }
    return result;
  }
}
