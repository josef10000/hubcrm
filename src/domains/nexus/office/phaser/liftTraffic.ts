import { officeSpot, type Point, type Obstacle } from "../officeNavigation";
import type { OfficeProp } from "../officeModel";

export const isAccess = (p: OfficeProp) => p.kind === "elevator" || p.kind === "stairs";
export function landing(props: OfficeProp[], obstacles: Obstacle[]) {
  const prop = props.find((p) => p.kind === "elevator") ?? props.find(isAccess);
  const preferred = prop ? { x: prop.x * 10, y: prop.y * 6.4 + 12 } : { x: 708, y: 612 };
  return officeSpot(preferred, obstacles, []) ?? null;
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
        this.open = this.exiting ? 1 - progress : progress;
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
