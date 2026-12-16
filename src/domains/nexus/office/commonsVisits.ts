import type { OfficeAgent, OfficeArea, OfficeProp } from "./officeModel";
import type { OfficeLifePose } from "./useOfficeLife";

type Spot = { key: string; pose: OfficeLifePose };
type Visit = {
  areaId: string;
  destination?: Spot;
  counter?: Spot;
  paid: boolean;
  arrivedAt?: number;
  exercise?: number;
};

function spot(prop: OfficeProp, dx: number, dy: number, label: string, seated = false): Spot {
  const angle = ((prop.rotation ?? 0) * Math.PI) / 180;
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const x = dx * cos - dy * sin,
    y = dx * sin + dy * cos;
  const fx = prop.kind === "punching-bag" ? -cos : prop.kind === "weights" ? -sin : sin;
  const fy = prop.kind === "punching-bag" ? -sin : prop.kind === "weights" ? cos : -cos;
  return {
    key: prop.id + ":" + dx,
    pose: {
      x: prop.x + x / 10,
      y: prop.y + y / 6.4,
      propId: prop.id,
      label,
      seated,
      social: false,
      moving: false,
      facing: Math.abs(fx) > Math.abs(fy) ? (fx > 0 ? "right" : "left") : fy > 0 ? "down" : "up",
    },
  };
}

export const setDuration = 18500;
export const checkoutDuration = 5200;

// Local to one Phaser floor. The checkout timer begins only after arrival.
// Reserve a chair before handing out a tray and retain reservations across runtime reordering.
export class CommonsVisits {
  private visitors = new Map<string, Visit>();
  clear() {
    this.visitors.clear();
  }

  arrive(id: string, plan: OfficeLifePose | undefined, time: number) {
    const visit = this.visitors.get(id);
    if (
      visit?.exercise !== undefined &&
      visit.destination &&
      visit.destination.pose.propId === plan?.propId
    ) {
      visit.arrivedAt ??= time;
      if (time - visit.arrivedAt >= setDuration) {
        visit.exercise++;
        visit.destination = undefined;
        visit.arrivedAt = undefined;
      }
      return;
    }
    if (!visit?.counter || visit.paid || visit.counter.pose.propId !== plan?.propId) return;
    visit.arrivedAt ??= time;
    if (time - visit.arrivedAt >= checkoutDuration) {
      visit.paid = true;
      visit.counter = undefined;
    }
  }

  plan(agents: OfficeAgent[], areas: OfficeArea[], props: OfficeProp[]) {
    const poses = new Map<string, OfficeLifePose>();
    const gym: Spot[] = [],
      seats: Spot[] = [],
      counters: Spot[] = [];
    for (const p of props) {
      if (p.hidden) continue;
      switch (p.kind) {
        case "treadmill":
          gym.push(spot(p, 0, 18, "Na esteira"));
          break;
        case "bike":
          gym.push(spot(p, 0, 20, "Pedalando", true));
          break;
        case "elliptical":
          gym.push(spot(p, 0, 19, "No elíptico"));
          break;
        case "rower":
          gym.push(spot(p, 0, 29, "Remando", true));
          break;
        case "press":
          gym.push(spot(p, 0, 26, "No supino", true));
          break;
        case "pulley":
          gym.push(spot(p, 0, 30, "Na puxada", true));
          break;
        case "weights":
          gym.push(spot(p, -27, 55, "Com halteres"), spot(p, 27, 55, "Com halteres"));
          break;
        case "punching-bag":
          gym.push(spot(p, 48, 16, "Treino de boxe"));
          break;
        case "dining-table":
          seats.push(spot(p, -27, 36, "Almoçando", true), spot(p, 27, 36, "Almoçando", true));
          break;
        case "juice":
        case "bakery":
        case "shop":
        case "kitchen": {
          const pair = [spot(p, 27, 70, "Escolhendo o lanche"), spot(p, -27, 70, "Escolhendo o lanche")];
          if (p.kind === "shop") counters.unshift(...pair);
          else counters.push(...pair);
          break;
        }
      }
    }
    const active = agents.filter((agent) => agent.status === "break" || agent.status === "idle");
    for (const [id, v] of this.visitors) {
      if (!active.some((a) => a.id === id && a.areaId === v.areaId)) this.visitors.delete(id);
    }
    const reserved = new Set<string>();
    for (const v of this.visitors.values()) {
      const before = v.counter;
      v.counter = counters.find((s) => s.key === before?.key);
      if (!v.counter && v.exercise === undefined) v.arrivedAt = undefined;
      if (v.counter) reserved.add(v.counter.key);
      v.destination = [...seats, ...gym].find((s) => s.key === v.destination?.key);
      if (v.destination) reserved.add(v.destination.key);
    }
    const take = (spots: Spot[], seed = 0) => {
      for (let i = 0; i < spots.length; i++) {
        const item = spots[(seed + i) % spots.length];
        if (reserved.has(item.key)) continue;
        reserved.add(item.key);
        return item;
      }
    };
    let waiting = 0;
    for (const agent of active) {
      const v: Visit = this.visitors.get(agent.id) ?? { areaId: agent.areaId, paid: false };
      const room = areas.find((a) => a.id === agent.areaId);
      const training = room?.kind === "gym";
      if (training) {
        v.exercise ??= Math.abs(Math.trunc(agent.look));
        if (!v.destination) {
          v.destination = take(gym, v.exercise);
          if (v.destination) v.exercise = gym.indexOf(v.destination);
        }
      } else {
        v.destination ??= take(seats);
        if (room?.kind === "dining" && agent.activity !== "meal") v.paid = true;
        if (!v.paid && (v.destination || !seats.length)) v.counter ??= take(counters);
      }
      this.visitors.set(agent.id, v);
      if (v.counter) poses.set(agent.id, v.counter.pose);
      else if (v.destination && (training || v.paid || !counters.length)) {
        poses.set(agent.id, { ...v.destination.pose, tray: !training && v.paid && !!counters.length });
      } else {
        poses.set(agent.id, {
          x: 47 + (waiting % 2) * 6,
          y: 39 + (Math.floor(waiting / 2) % 7) * 7,
          label: v.paid ? "Lanchando" : "Aguardando",
          facing: "right",
          moving: false,
          seated: false,
          social: false,
        });
        waiting++;
      }
    }
    return poses;
  }
}
