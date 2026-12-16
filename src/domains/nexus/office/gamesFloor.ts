import type { OfficeArea, OfficeFloor, OfficeProp, OfficePropKind } from "./officeModel";
export const isGamesFloor = (areas: OfficeArea[]) =>
  areas.length === 1 && areas[0].kind === "game" && areas[0].openPlan === true;
export function gamesFloor(operationId: string, id = "office-arcade"): OfficeFloor {
  const props: OfficeProp[] = [];
  function add(kind: OfficePropKind, name: string, x: number, y: number, size: number) {
    props.push({ id: id + "-" + kind + "-" + props.length, kind, name, x, y, size });
  }
  ["Órbita", "Circuito", "Constelação", "Pista", "Pixel", "Turbo"].forEach((name, i) =>
    add("arcade", "Fliperama · " + name, [13, 23, 33, 67, 77, 87][i], 31, 84),
  );
  add("pool-table", "Mesa de sinuca", 28, 60, 200);
  add("foosball", "Pebolim", 13, 79, 128);
  add("air-hockey", "Air hockey", 48, 76, 166);
  add("sofa", "Sofá", 77, 56, 176);
  add("coffee-table", "Mesa de centro", 77, 72, 72);
  add("pouf", "Pufe", 66, 70, 70);
  add("pouf", "Pufe", 88, 70, 70);
  add("plant", "Planta", 60, 53, 60);
  add("plant", "Planta", 94, 53, 60);
  add("elevator", "Elevador", 74, 93, 88);
  return {
    id,
    operationId,
    name: "Jogos",
    purpose: "Diversão e pausas da equipe",
    floorStyle: "carpet",
    floorColor: "#453666",
    areas: [
      {
        id: id + "-hall",
        kind: "game",
        openPlan: true,
        x: 50,
        y: 50,
        name: "Salão de jogos",
        color: "#cc83d8",
      },
    ],
    props,
  };
}

export const gameItems: OfficePropKind[] = [
  "arcade",
  "foosball",
  "air-hockey",
  "pool-table",
  "sofa",
  "coffee-table",
  "pouf",
  "plant",
  "elevator",
  "stairs",
  "chair",
  "fridge",
];

export function fitGamesFloor(props: OfficeProp[]) {
  const used: Array<{ x: number; y: number; w: number; h: number }> = [];
  const result: OfficeProp[] = [];
  for (const p of props) {
    if (p.hidden) {
      result.push(p);
      continue;
    }
    if (!gameItems.includes(p.kind)) continue;
    if(p.kind==="stairs"||p.kind==="elevator"){
      if(!result.some(item=>!item.hidden && (item.kind==="stairs"||item.kind==="elevator")))
        result.push({...p,x:74,y:93});
      continue;
    }
    const width = p.size * 0.75;
    const height =
      width *
      (p.kind === "arcade" ? 1.55 : ["plant", "chair", "coffee-table"].includes(p.kind) ? 1.35 : 0.68);
    const [w, h] = (p.rotation ?? 0) % 180 ? [height, width] : [width, height];
    const free = (x: number, y: number) =>
      x - w / 2 > 16 &&
      x + w / 2 < 984 &&
      y - h / 2 > 133 &&
      y + h / 2 < 625 &&
      (Math.abs(x-744)>w/2+58 || y+h/2<528) &&
      !used.some((b) => Math.abs(x - b.x) < (w + b.w) / 2 + 14 && Math.abs(y - b.y) < (h + b.h) / 2 + 16);
    let x = p.x * 10,
      y = p.y * 6.4;
    if (!free(x, y)) {
      let distance = Infinity;
      for (let i = 60; i <= 940; i += 24)
        for (let j = 174; j < 586; j += 24) {
          const d = Math.hypot(p.x * 10 - i, p.y * 6.4 - j);
          if (d < distance && free(i, j)) {
            distance = d;
            x = i;
            y = j;
          }
        }
      if (!Number.isFinite(distance)) continue;
    }
    used.push({ x, y, w, h });
    result.push(x === p.x * 10 && y === p.y * 6.4 ? p : { ...p, x: x / 10, y: y / 6.4 });
  }
  return result;
}
