import type { OfficeArea, OfficeFloor, OfficeProp, OfficePropKind } from "./officeModel";
import type { Obstacle } from "./officeNavigation";

// World coordinates, before the camera adapts to a wide screen.
const amenities = {
  weights: { w: 110, h: 70, name: "Halteres" },
  "punching-bag": { w: 62, h: 98, name: "Saco de treino" },
  treadmill: { w: 64, h: 96, name: "Esteira" },
  bike: { w: 58, h: 92, name: "Bicicleta ergométrica" },
  rower: { w: 66, h: 116, name: "Remo" },
  pulley: { w: 92, h: 110, name: "Puxada alta" },
  press: { w: 108, h: 104, name: "Supino" },
  elliptical: { w: 68, h: 104, name: "Elíptico" },
  bakery: { w: 155, h: 110, name: "Padaria" },
  juice: { w: 155, h: 110, name: "Sucos e café" },
  shop: { w: 155, h: 110, name: "Balcão da lojinha" },
  kitchen: { w: 170, h: 110, name: "Cozinha" },
  "dining-table": { w: 116, h: 68, name: "Mesa do refeitório" },
};
export type AmenityKind = keyof typeof amenities;
export function isAmenity(kind: OfficePropKind): kind is AmenityKind {
  return Object.hasOwn(amenities, kind);
}
export function amenitySize(kind: AmenityKind) {
  const { w, h } = amenities[kind];
  return { w, h };
}
export const amenityCatalog = Object.entries(amenities).map(([kind, { name }]) => ({
  kind: kind as AmenityKind,
  name,
}));
export const commonsWalls: Obstacle[] = [
  { x: 150, y: 325, w: 260, h: 12 },
  { x: 865, y: 310, w: 230, h: 12 },
];
export const gymAreas = [{ kind: "gym", name: "Academia", color: "#73c7d8", x: 50, y: 50 }] as const;
export const commonsAreas = [
  { kind: "shop", name: "Lojinha e cozinha", color: "#e58e61", x: 69, y: 42 },
  { kind: "dining", name: "Refeitório", color: "#d9b45c", x: 72, y: 74 },
] as const;
export function isGym(areas: OfficeArea[]) {
  return areas.some((a) => a.openPlan && a.kind === "gym");
}
export function gymItem(kind: OfficePropKind) {
  return isAmenity(kind) && !["dining-table", "kitchen", "shop", "bakery", "juice"].includes(kind);
}
export function isCommonsFloor(areas: OfficeArea[]) {
  return isGym(areas) || commonsAreas.every(({ kind }) => areas.some((a) => a.openPlan && a.kind === kind));
}
export function gymFloor(operationId: string, id = "office-gym") {
  return makeFloor(operationId, id, true);
}
export function commonsFloor(operationId: string, id = "office-commons") {
  return makeFloor(operationId, id, false);
}
function makeFloor(operationId: string, id: string, gym: boolean): OfficeFloor {
  const props: OfficeProp[] = [];
  function add(kind: AmenityKind, x: number, y: number, suffix = "") {
    const { name, w } = amenities[kind];
    props.push({
      id: id + "-" + kind + suffix,
      kind,
      name: name + (suffix ? " " + suffix : ""),
      x: x / 10,
      y: y / 6.4,
      size: Math.round(w / 0.75),
    });
  }
  if (gym) {
    add("treadmill", 77, 207, "1");
    add("pulley", 604, 205, "1");
    add("bike", 85, 426, "1");
    add("punching-bag", 854, 421);
    add("rower", 716, 422);
    add("press", 881, 205);
    add("weights", 572, 419);
    add("elliptical", 401, 205);
    add("treadmill", 183, 207, "2");
    add("treadmill", 289, 207, "3");
    add("bike", 185, 426, "2");
    add("bike", 285, 426, "3");
    add("elliptical", 401, 426, "2");
    add("pulley", 736, 205, "2");
  } else {
    add("bakery", 124, 194);
    add("juice", 348, 194);
    add("shop", 655, 194);
    add("kitchen", 878, 194);
    add("dining-table", 620, 400, "1");
    add("dining-table", 820, 400, "2");
    add("dining-table", 145, 400, "3");
    add("dining-table", 345, 400, "4");
  }
  props.push({ id: id + "-elevator", kind: "elevator", name: "Elevador", x: 50, y: 94, size: 88 });
  return {
    id,
    operationId,
    name: gym ? "Academia" : "Refeitório",
    purpose: gym ? "Cardio, musculação e boxe" : "Lojinha, cozinha e mesas",
    floorStyle: "stone",
    floorColor: "#aaa098",
    areas: (gym ? gymAreas : commonsAreas).map((area) => ({
      ...area,
      id: id + "-" + area.kind,
      openPlan: true,
    })),
    props,
  };
}

// Keep the rear approach walkable and block the machine body and console.
export function amenityObstacle(prop: OfficeProp): Obstacle {
  if (!isAmenity(prop.kind)) throw Error("Equipamento desconhecido");
  const { w, h } = amenities[prop.kind];
  const angle = ((prop.rotation ?? 0) * Math.PI) / 180;
  const vertical = Boolean((prop.rotation ?? 0) % 180);
  const head =
    gymItem(prop.kind) && !["weights", "punching-bag"].includes(prop.kind)
      ? h / 2 + 2
      : prop.kind === "dining-table"
        ? 46
        : h;
  const offset = (h - head) / 2;
  return {
    x: prop.x * 10 + Math.sin(angle) * offset,
    y: prop.y * 6.4 - Math.cos(angle) * offset,
    w: vertical ? head : w,
    h: vertical ? w : head,
  };
}

// Keep each piece in its own zone, with a clear approach and the elevator corridor always free.
function zone(kind: AmenityKind) {
  if (kind === "dining-table") return [20, 330, 980, 516];
  if (!gymItem(kind)) return [20, 130, 980, 262];
  return [20, 130, 980, 512];
}
export function fitCommonsFloor(props: OfficeProp[], gym = false) {
  const used = gym ? [] : [...commonsWalls];
  const result: OfficeProp[] = [];
  for (const original of props) {
    if (original.hidden) {
      result.push(original);
      continue;
    }
    // A long service counter must face the dining area.
    const p =
      !gymItem(original.kind) &&
      original.kind !== "dining-table" &&
      isAmenity(original.kind) &&
      original.rotation
        ? { ...original, rotation: 0 }
        : original;

    if (p.kind === "stairs" || p.kind === "elevator") {
      if (!result.some((item) => !item.hidden && (item.kind === "stairs" || item.kind === "elevator")))
        result.push({ ...p, x: 50, y: 94 });
      continue;
    }
    if (!isAmenity(p.kind) || gymItem(p.kind) !== gym) continue;
    const size = amenitySize(p.kind);
    const [w, h] = (p.rotation ?? 0) % 180 ? [size.h, size.w] : [size.w, size.h];
    const [left, top, right, bottom] = zone(p.kind);

    const free = (x: number, y: number) =>
      x - w / 2 >= left &&
      x + w / 2 <= right &&
      y - h / 2 >= top &&
      y + h / 2 <= bottom &&
      !used.some((b) => Math.abs(x - b.x) < (b.w + w) / 2 + 34 && Math.abs(y - b.y) < (b.h + h) / 2 + 32);
    let x = p.x * 10,
      y = p.y * 6.4;
    if (!free(x, y)) {
      let best = Infinity;
      for (let i = left + w / 2; i <= right - w / 2; i += 12) {
        for (let j = top + h / 2; j <= bottom - h / 2; j += 12) {
          const d = Math.hypot(i - p.x * 10, j - p.y * 6.4);
          if (d < best && free(i, j)) {
            best = d;
            x = i;
            y = j;
          }
        }
      }
      if (!Number.isFinite(best)) continue;
    }
    used.push({ x, y, w, h });
    result.push(x === p.x * 10 && y === p.y * 6.4 ? p : { ...p, x: x / 10, y: y / 6.4 });
  }
  return result;
}
