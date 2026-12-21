import type Phaser from "phaser";
import { amenitySize, isAmenity, type AmenityKind } from "../commonsFloor";
import type { OfficePropKind } from "../officeModel";

type Surface = CanvasRenderingContext2D | Phaser.GameObjects.Graphics;
const ink = 0x312939,
  steel = 0x64677f,
  cool = 0xb0bfce,
  white = 0xfff4d7,
  teal = 0x33928e,
  mint = 0x77ebe0,
  coral = 0xe75656,
  honey = 0xf7aa46,
  wood = 0x9a5641;
const flavors = [coral, honey, 0x90c452, 0xf8a4bc, 0x80cfe3, 0xab79b4];
function palette(surface: Surface) {
  const r = (x: number, y: number, w: number, h: number, c: number, a = 1) => {
    if ("fillStyle" in surface && typeof surface.fillStyle === "function") {
      surface.fillStyle(c, a).fillRect(x, y, w, h);
    } else {
      const ctx = surface as CanvasRenderingContext2D;
      ctx.fillStyle = "#" + c.toString(16).padStart(6, "0");
      ctx.globalAlpha = a;
      ctx.fillRect(x, y, w, h);
    }
  };
  const panel = (x: number, y: number, w: number, h: number, face: number, edge = ink) => {
    r(x, y, w, h, edge);
    r(x + 2, y + 2, w - 4, h - 4, face);
    r(x + 2, y + 2, w - 4, 2, white, 0.37);
    r(x + 2, y + h - 4, w - 4, 2, ink, 0.23);
  };
  const round = (x: number, y: number, d: number, c: number) => {
    r(x + 2, y, d - 4, d, c);
    r(x, y + 2, d, d - 4, c);
    r(x + 2, y + 2, 3, 2, white, 0.5);
    r(x + 3, y + d - 2, d - 6, 2, ink, 0.32);
  };
  const cup = (x: number, y: number, c: number) => {
    r(x, y, 7, 9, ink);
    r(x + 1, y, 5, 8, c);
    r(x + 1, y + 3, 5, 2, white);
    r(x - 1, y, 9, 2, white);
    r(x + 3, y - 3, 1, 3, coral);
  };
  return { r, panel, round, cup };
}
type Tools = ReturnType<typeof palette>;

function treadmill({ r, panel }: Tools) {
  panel(4, 26, 56, 70, steel);
  panel(10, 31, 44, 61, 0x393747);
  for (let y = 39; y < 89; y += 6) r(14, y, 36, 2, 0x4d4c61);
  for (const x of [7, 54]) {
    r(x, 39, 3, 47, cool);
    r(x - 4, 7, 9, 45, ink);
    r(x - 2, 9, 5, 40, steel);
    r(x - 2, 9, 2, 35, cool);
    r(x - 3, 48, 7, 3, coral);
  }
  panel(0, 0, 64, 30, steel);
  panel(10, 4, 44, 16, 0x17364b);
  for (let i = 0; i < 9; i++) r(15 + i * 4, 12 - [1, 1, 3, 6, 1, 0, 3, 2, 1][i], 3, 2, mint);
  r(10, 22, 12, 4, coral);
  r(42, 22, 12, 4, mint);
  for (let i = 0; i < 3; i++) r(25 + i * 5, 22, 3, 3, white);
  panel(7, 87, 50, 9, cool);
  r(22, 90, 20, 2, steel);
}

function weights({ panel, r }: Tools) {
  panel(1, 4, 108, 62, 0x383947);
  for (const x of [2, 101]) {
    panel(x, 0, 8, 67, cool);
    r(x - 1, 65, 10, 5, ink);
  }
  for (let j = 0; j < 3; j++) {
    const y = 4 + j * 20;
    panel(4, y + 12, 102, 8, steel);
    for (let i = 0; i < 4; i++) {
      const x = 11 + i * 23;
      r(x, y + 5, 19, 6, ink);
      r(x, y + 6, 19, 2, cool);
      const weight = i > 1 ? flavors[(j * 2 + i - 2) % 6] : steel;
      for (const dx of [0, 13]) {
        r(x + dx - 1, y, 8, 16, ink);
        r(x + dx, y + 2, 6, 11, weight);
        r(x + dx + 1, y + 3, 4, 2, white, 0.58);
        r(x + dx + 2, y + 8, 4, 4, ink, 0.35);
      }
    }
  }
}

function bag({ panel, r }: Tools) {
  panel(2, 86, 58, 12, steel);
  panel(24, 3, 14, 89, steel);
  panel(5, 0, 52, 9, cool);
  for (let i = 0; i < 7; i++)
    for (const side of [-1, 1]) {
      const x = 29 + side * (i * 2 + 1);
      r(x, 7 + i * 2, 5, 5, ink);
      r(x + 1, 8 + i * 2, 2, 2, cool);
    }
  panel(12, 20, 38, 63, 0x962d47);
  r(16, 23, 25, 57, coral);
  r(19, 23, 4, 56, 0xff8b6c);
  for (const y of [24, 71]) {
    r(14, y, 34, 7, ink);
    r(16, y + 2, 30, 2, steel);
  }
  for (let i = 0; i < 7; i++) {
    r(31 - i, 38 + i * 2, 7, 2, white);
    r(30 - i, 50 + i * 2, 7 - i, 2, white);
  }
  r(24, 49, 13, 4, white);
}

function dining({ panel, r, round, cup }: Tools) {
  for (const x of [11, 65]) {
    panel(x + 4, 12, 28, 51, wood);
    panel(x, 42, 36, 25, 0xbb5d42);
    panel(x + 1, 42, 34, 17, 0x519496);
    panel(x, 57, 36, 11, 0x3a7376);
  }
  panel(0, 2, 116, 49, wood);
  panel(0, 0, 116, 44, 0xffca80);
  for (let y = 8; y < 43; y += 8) r(2, y, 112, 1, 0xc3774a, 0.37);
  r(49, 2, 18, 46, 0xb1494e);
  for (const x of [52, 62]) r(x, 2, 2, 44, 0xffeba4);
  for (const x of [20, 74]) {
    round(x - 1, 13, 24, 0xbb7753);
    round(x, 12, 22, white);
    round(x + 4, 16, 14, 0xe1d6be);
    for (const u of [-6, 25]) {
      r(x + u, 14, 3, 18, wood);
      r(x + u, 14, 2, 16, white);
    }
    cup(x + 19, 6, teal);
  }
  panel(53, 18, 11, 12, white);
  for (let i = 0; i < 3; i++) round(48 + i * 6, 12 + (i % 2) * 3, 8, i === 1 ? coral : 0x599152);
}
function shop({ panel, r, round, cup }: Tools) {
  panel(2, 0, 151, 106, teal);
  for (const x of [9, 107]) {
    panel(x, 12, 38, 48, 0x283949);
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 3; i++) cup(x + 5 + i * 10, 16 + j * 14, flavors[(i + j) % 6]);
      r(x + 2, 26 + j * 14, 34, 2, cool);
    }
  }
  panel(52, 14, 50, 31, 0x503248);
  for (let j = 0; j < 4; j++) {
    r(56, 19 + j * 6, 17 + (j % 3) * 4, 2, white);
    r(90, 19 + j * 6, 7, 2, honey);
  }
  for (const x of [61, 90]) {
    for (let i = 0; i < 6; i++) r(x + i, 51 + i * 2, 12 - i * 2, 2, honey);
    round(x - 1, 44, 14, 0xffb6bb);
    round(x + 2, 40, 9, white);
  }
  for (let i = 0; i < 15; i++) {
    const x = 3 + i * 10,
      c = i % 2 ? coral : white;
    r(x, 1, 10, 12, c);
    r(x + 1, 13, 8, 3, ink);
    r(x + 1, 11, 8, 3, c);
  }
  panel(0, 62, 155, 48, wood);
  panel(0, 59, 155, 31, 0xf5c67f);
  panel(4, 58, 91, 47, 0xdbe3df);
  panel(8, 61, 83, 32, 0x604355);
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 6; i++) {
      const x = 12 + i * 13,
        y = 65 + j * 13;
      r(x, y, 11, 11, flavors[(i + j * 2) % 6]);
      r(x + 1, y + 2, 6, 2, white, 0.58);
      r(x + 4, y + 5, 5, 3, ink, 0.24);
      r(x, y, 11, 1, white);
    }
  for (const x of [19, 61]) for (let i = 0; i < 14; i++) r(x + i, 62 + (13 - i) * 2, 5, 2, white, 0.26);
  for (let i = 0; i < 5; i++) r(9 + i * 16, 96, 13, 5, i % 2 ? 0xdd7355 : teal);
  panel(104, 68, 37, 21, steel);
  panel(109, 60, 28, 17, 0x17484b);
  r(114, 65, 18, 3, mint);
  r(120, 70, 12, 2, mint);
  for (let i = 0; i < 5; i++) r(109 + i * 5, 80, 3, 3, white);
  panel(103, 92, 39, 12, honey);
  r(116, 96, 13, 3, wood);
}

function kitchen({ panel, r, round }: Tools) {
  panel(2, 0, 166, 71, 0xcddbcf);
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 5; j++) r(5 + i * 10, 5 + j * 12, 9, 11, (i + j) % 2 ? 0xd8ddd7 : 0xf6efd6);
  panel(7, 3, 57, 22, wood);
  panel(11, 5, 22, 17, 0xed9856);
  panel(36, 5, 24, 17, 0xed9856);
  panel(73, 3, 50, 18, steel);
  for (let j = 0; j < 3; j++) r(80, 7 + j * 3, 37, 1, cool);
  panel(5, 35, 126, 29, cool);
  panel(10, 38, 36, 21, steel);
  r(17, 41, 24, 14, 0x50818b);
  r(18, 29, 4, 17, ink);
  r(18, 28, 16, 4, ink);
  r(30, 31, 4, 6, ink);
  r(20, 29, 12, 2, white);
  r(19, 29, 2, 16, white);
  panel(70, 37, 52, 23, 0x524451);
  for (const x of [75, 99]) {
    round(x, 34, 18, ink);
    round(x + 2, 33, 14, steel);
    round(x + 2, 30, 14, cool);
    r(x + 6, 34, 6, 3, ink);
  }
  panel(131, 4, 32, 62, cool);
  r(133, 29, 28, 3, steel);
  r(135, 15, 3, 9, ink);
  r(135, 35, 3, 12, ink);
  r(143, 11, 12, 11, white);
  r(146, 12, 4, 3, coral);
  panel(0, 66, 170, 44, wood);
  panel(0, 63, 170, 29, 0xd7d1be);
  for (let i = 0; i < 5; i++) {
    const x = 6 + i * 32;
    panel(x, 66, 29, 22, steel);
    r(x + 3, 69, 23, 16, [0x75a14d, white, 0xd37a3a, 0xb14345, 0xeab65c][i]);
    for (let j = 0; j < 7; j++)
      r(x + 4 + ((j * 9) % 18), 70 + ((j * 7) % 12), 4, 3, [white, honey, 0x904238][j % 3]);
    panel(x, 92, 29, 15, 0xdc834c);
    r(x + 9, 96, 11, 2, honey);
  }
}

function cardio({ panel, r, round }: Tools, kind: "bike" | "elliptical" | "rower") {
  const row = kind === "rower",
    bike = kind === "bike",
    x = row ? 33 : bike ? 29 : 34,
    h = row ? 116 : bike ? 92 : 104;
  const accent = row ? honey : bike ? coral : mint;
  for (const y of [19, h - 10]) {
    panel(x - 25, y, 50, 10, steel);
    for (const j of [-25, 16]) panel(x + j, y, 9, 10, 0x393547);
  }
  panel(x - 7, 23, 14, h - 27, cool);
  r(x - 4, 25, 4, h - 33, steel);
  const fy = row ? 29 : 50;
  round(x - 17, fy - 17, 34, ink);
  round(x - 15, fy - 15, 30, accent);
  round(x - 12, fy - 12, 24, steel);
  round(x - 8, fy - 8, 16, ink);
  round(x - 4, fy - 4, 8, cool);
  for (const sign of [-1, 1]) {
    const xx = x + sign * 20;
    panel(xx - 4, 12, 8, bike ? 28 : row ? 18 : 58, cool);
    panel(xx - 6, bike ? 28 : row ? 42 : 52, 12, row ? 22 : bike ? 12 : 43, 0x404056);
    r(xx - 3, bike ? 32 : row ? 47 : 55, 6, 3, accent);
    if (!row && !bike) {
      panel(xx + sign * 8 - 4, 1, 8, 49, steel);
      r(xx + sign * 8 - 2, 4, 4, 18, mint);
    }
  }
  panel(x - 20, 9, 40, 8, cool);
  panel(x - 14, 0, 28, 20, steel);
  panel(x - 10, 3, 20, 12, 0x173345);
  for (let i = 0; i < 4; i++) r(x - 7 + i * 4, 7, 2, 3 + (i % 3), mint);
  if (row) {
    panel(8, 42, 50, 7, cool);
    panel(17, 78, 32, 17, steel);
    r(21, 81, 24, 5, 0x45465e);
  }
  if (bike) {
    panel(6, 60, 11, 14, steel);
    panel(41, 60, 11, 14, steel);
    panel(16, 64, 26, 15, 0x404056);
    r(21, 66, 16, 3, coral);
  }
}
function strength({ r, panel, round }: Tools, pulley: boolean) {
  const x = pulley ? 46 : 54,
    h = pulley ? 110 : 104;
  panel(4, h - 11, x * 2 - 8, 11, steel);
  panel(4, 8, x * 2 - 8, 10, cool);
  for (const sign of [-1, 1]) {
    const dx = x + sign * 30;
    panel(dx - 6, 4, 12, h - 7, steel);
    r(dx - 3, 7, 3, h - 14, cool);
    for (let j = 0; j < 7; j++) r(dx + 1, 23 + 8 * j, 3, 3, ink);
    if (pulley) {
      round(dx - 8, 0, 16, ink);
      round(dx - 5, 3, 10, honey);
      panel(dx - 13, 45, 26, 42, ink);
      for (let j = 0; j < 6; j++) {
        r(dx - 10, 48 + j * 6, 20, 4, steel);
        r(dx - 1, 49 + j * 6, 3, 2, j === 3 ? honey : cool);
      }
    } else {
      panel(dx - 4, 27, 8, 22, 0xbb4355);
      for (let i = 0; i < 3; i++)
        panel(x + sign * (39 + i * 6) - 3, 16 + i * 4, 6, 38 - i * 8, i === 1 ? coral : steel);
    }
  }
  if (pulley) {
    panel(13, 1, 66, 9, cool);
    r(x - 2, 8, 4, 28, ink);
    r(x - 1, 8, 1, 27, white);
    panel(7, 31, 78, 8, cool);
    for (const j of [5, 69]) panel(j, 30, 18, 10, steel);
    panel(30, 44, 32, 37, teal);
    panel(28, 79, 36, 18, 0x286c77);
  } else {
    panel(36, 15, 36, 80, 0xa03550);
    r(41, 20, 26, 64, coral);
    panel(35, 72, 38, 23, 0xb34a56);
    panel(0, 31, 108, 8, cool);
    for (const j of [23, 70]) r(j, 33, 15, 4, ink);
  }
}
function pastry(t: Tools, drinks: boolean) {
  const { r, panel, round, cup } = t;
  const accent = drinks ? teal : 0xbc5360;
  panel(2, 0, 151, 108, wood);
  panel(6, 7, 143, 53, 0x503546);
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 7; i++) {
      const x = 13 + i * 19,
        y = 14 + j * 21;
      if (drinks) {
        cup(x + 3, y + 4, flavors[(i + j) % 6]);
        r(x + 2, y + 1, 9, 3, white);
      } else {
        round(x, y, 14, j ? honey : 0xe58f54);
        r(x + 3, y + 4, 7, 2, white);
        r(x + 4, y + 8, 5, 2, wood);
      }
    }
    panel(7, 28 + j * 21, 141, 7, honey);
  }
  for (let j = 0; j < 11; j++) panel(6 + j * 13, 1, 13, 12, j % 2 ? white : accent);
  panel(0, 63, 155, 44, accent);
  panel(0, 57, 155, 14, 0xffdfa9);
  for (let i = 0; i < 3; i++) {
    panel(6 + i * 48, 74, 46, 28, wood);
    panel(9 + i * 48, 76, 40, 24, accent);
    round(25 + i * 48, 82, 10, honey);
  }
  panel(111, 40, 31, 24, steel);
  panel(115, 44, 23, 13, 0x174154);
  r(120, 48, 13, 4, mint);
  if (drinks) {
    for (let i = 0; i < 3; i++) {
      panel(10 + i * 27, 33, 24, 31, cool);
      panel(13 + i * 27, 36, 18, 20, flavors[i]);
      r(18 + i * 27, 54, 8, 6, ink);
    }
  } else {
    panel(9, 43, 86, 22, 0x9bbbc1);
    for (let i = 0; i < 5; i++) {
      round(13 + i * 16, 48, 13, flavors[i]);
      round(16 + i * 16, 51, 7, wood);
    }
  }
}

const renderers: Record<AmenityKind, (t: Tools) => void> = {
  bike: (t) => cardio(t, "bike"),
  rower: (t) => cardio(t, "rower"),
  elliptical: (t) => cardio(t, "elliptical"),
  press: (t) => strength(t, false),
  pulley: (t) => strength(t, true),
  juice: (t) => pastry(t, true),
  bakery: (t) => pastry(t, false),
  treadmill,
  weights,
  "punching-bag": bag,
  "dining-table": dining,
  shop,
  kitchen,
};
export function drawAmenity(g: Phaser.GameObjects.Graphics, kind: OfficePropKind) {
  if (!isAmenity(kind)) return;
  renderers[kind](palette(g));
  const { w, h } = amenitySize(kind);
  return { width: w, height: h };
}

function planter({ panel, r }: Tools, x: number, y: number) {
  panel(x - 11, y - 10, 22, 14, wood);
  r(x - 8, y - 8, 15, 3, honey);
  for (let i = 0; i < 9; i++) {
    const dx = x + ((i * 5) % 3) * 10 - 10;
    const dy = y - 19 - Math.floor(i / 3) * 7 + (i % 3 === 0 ? -3 : 0);
    r(dx - 7, dy, 14, 9, 0x234c48);
    r(dx - 4, dy - 3, 9, 13, 0x234c48);
    r(dx - 5, dy, 10, 6, 0x518450);
    r(dx - 2, dy - 2, 6, 5, i % 2 ? 0x79ae53 : 0x98bb51);
  }
}

function tiles(
  { r }: Tools,
  x: number,
  y: number,
  w: number,
  h: number,
  d: number,
  base: number,
  grout: number,
) {
  r(x, y, w, h, grout);
  for (let i = 0; i < w; i += d)
    for (let j = 0; j < h; j += d) {
      const dx = x + i,
        dy = y + j,
        b = Math.min(w - i, d) - 1,
        t = Math.min(h - j, d) - 1;
      r(dx, dy, b, t, base);
      r(dx, dy, b, 1, white, 0.25);
      r(dx, dy, 1, t, white, 0.15);
      if (((i + j) / d) % 2 === 0) r(dx, dy, b, t, ink, 0.04);
    }
}

// Static flooring is painted once into the hall backing canvas. No partition
// runs through the central aisle, so the tiled paths double as wayfinding.
export function drawCommons(surface: Surface, stretch: number, gym: boolean, showSigns = true) {
  const canvas = typeof surface.fillStyle !== "function" ? (surface as CanvasRenderingContext2D) : undefined;
  surface.save();
  if (canvas) canvas.scale(stretch, 1);
  else (surface as Phaser.GameObjects.Graphics).scaleCanvas(stretch, 1);
  const tools = palette(surface);
  const { r, panel } = tools;
  tiles(tools, 0, 76, 1000, 498, 32, 0xc5b6a1, 0xa39486);
  if (gym) {
    tiles(tools, 0, 125, 1000, 422, 32, 0x8e97a8, 0x777986);
    // Raised platforms beside a clear route from the lift
    for (const [x, y, w, h, accent] of [
      [17, 137, 441, 152, mint],
      [23, 350, 434, 163, mint],
      [535, 137, 425, 157, coral],
      [505, 349, 291, 163, honey],
      [809, 337, 164, 180, coral],
    ]) {
      r(x + 5, y + 6, w + 2, h, ink, 0.21);
      r(x + 1, y + h, w - 2, 5, 0x34344e);
      r(x + 3, y + h, w - 6, 1, steel);
      for (let off = 8; off < w - 8; off += 28) r(x + off, y + h + 1, 2, 2, cool, 0.5);
      panel(x, y, w, h, 0x34344e, 0x4f4f65);
      tiles(tools, x + 4, y + 4, w - 8, h - 8, 24, 0x50566e, 0x343650);
      for (const side of [x + 5, x + w - 23]) {
        r(side, y + 5, 18, 3, accent);
        r(side, y + h - 8, 18, 3, accent);
      }
    }
    for (let i = 0; i < 18; i++) {
      r(17 + i * 54, 316, 32, 4, white, 0.55);
      r(17 + i * 54, 324, 32, 2, ink, 0.21);
    }
    for (const x of [475, 494]) r(x, 129, 3, 399, white, 0.45);
  } else {
    tiles(tools, 12, 112, 438, 194, 24, 0xe3d9be, 0xbda68e);
    // Terrazzo shop with a projecting tongue into the dining floor.
    tiles(tools, 548, 112, 440, 192, 24, 0xe3d9be, 0xbda68e);
    tiles(tools, 548, 304, 200, 36, 24, 0xe3d9be, 0xbda68e);
    for (let i = 0; i < 96; i++) {
      const x = 556 + ((i * 131 + i * i * 17) % 418),
        y = 127 + ((i * 47) % 165);
      r(x, y, 3, 2, i % 2 ? 0xb56558 : 0x2d7776, 0.2);
    }
    for (const start of [12, 508]) {
      r(start, 338, 480, 204, wood);
      for (let j = 0; j < 12; j++)
        for (let i = 0; i < 5; i++) {
          const x = start + i * 96,
            y = 338 + j * 17;
          r(x, y, 95, 16, (j + i) % 2 ? 0xd59a6b : 0xdca576);
          r(x, y, 95, 2, white, 0.25);
          r(x + 5 + ((i + j) % 5) * 9, y + 10, 36, 1, wood, 0.26);
        }
    }
    // Soft rugs frame the tables without enclosing separate rooms.
    for (const x of [61, 261, 536, 736]) {
      for (let i = 4; i < 165; i += 5) {
        r(x + i, 351, 3, 149, 0xf4c991, 0.82);
        r(x + i + 2, 352, 1, 149, wood, 0.6);
      }
      r(x + 4, 359, 168, 141, ink, 0.2);
      panel(x, 355, 168, 141, 0x4c7774, 0x795341);
      for (const off of [5, 132]) r(x + 5, 355 + off, 158, 3, 0xf4c991);
      for (const off of [6, 160]) {
        r(x + off, 362, 2, 126, 0xf4c991);
        for (let i = 0; i < 12; i++) r(x + off - 1, 368 + 10 * i, 4, 3, 0xf4c991);
      }
    }
    // Slatted half-walls with herb planters on the caps.
    for (const [x, y, w] of [
      [20, 325, 260],
      [750, 310, 230],
    ]) {
      r(x + 3, y - 1, w, 14, ink, 0.28);
      panel(x, y - 15, w, 22, wood);
      for (let j = 3; j < w - 8; j += 10) r(x + j, y - 11, 6, 15, 0xc98855);
      panel(x - 1, y - 21, w + 2, 12, honey);
      for (const dx of [x + 16, x + w - 16]) planter(tools, dx, y - 14);
    }
  }
  for (const [x, y] of [
    [4, 76],
    [448, 76],
    [548, 76],
    [984, 76],
  ]) {
    panel(x, y, 12, 50, 0x96614a);
  }
  for (const [x, w, c] of [
    [12, 436, gym ? 0x314159 : 0x974558],
    [458, 84, 0x614538],
    [558, 426, gym ? 0x783848 : 0x308c86],
  ]) {
    panel(x, 76, w, 51, c);
    for (let i = x + 5; i < x + w - 6; i += 15) r(i, 80, 2, 42, ink, 0.25);
    r(x + 3, 117, w - 6, 4, honey);
    r(x, 127, w, 8, ink, 0.15);
  }
  // All mounted details stay within the solid back wall.
  for (const x of [62, 309, 606, 864]) {
    if (gym) {
      // Long silver panels reflect equipment silhouettes and diagonal highlights.
      panel(x, 81, 94, 33, 0x61788e);
      for (let i = 0; i < 3; i++) {
        const a = x + 3 + i * 30;
        r(a, 84, 28, 27, 0xb8d1d6);
        r(a, 97, 28, 14, 0x96a9b8);
        r(a + 4, 95, 3, 16, 0x60788a);
        r(a + 21, 95, 3, 16, 0x60788a);
        r(a + 4, 98, 20, 2, ink, 0.48);
        for (let j = 0; j < 3; j++) {
          r(a + 7 + j * 5, 94, 4, 8, 0x637081);
          r(a + 8 + j * 5, 95, 1, 5, mint, 0.43);
        }
        for (let j = 0; j < 25; j++) {
          r(a + 14 - Math.floor(j / 2), 85 + j, 5, 1, white, 0.38);
          r(a + 23 - Math.floor(j / 2), 85 + j, 2, 1, white, 0.51);
        }
      }
    } else {
      // Hand-painted canopies and tiny wall-mounted display shelves.
      const stripe = x < 500 ? 0xdb7856 : 0x489c8d;
      panel(x, 80, 94, 34, 0x70443e);
      r(x + 3, 82, 88, 26, 0x573234);
      for (let i = 0; i < 8; i++) {
        const a = x + 3 + i * 11;
        r(a, 81, 11, 6, i % 2 ? white : stripe);
        r(a + 1, 87, 9, 2, i % 2 ? 0xe0bf8e : stripe);
        if (x < 500) {
          r(a, 102, 10, 6, 0xe5ab62);
          r(a + 1, 100, 8, 4, 0xf5c879);
          r(a + 3, 101, 1, 3, wood);
          r(a + 6, 101, 1, 3, wood);
        } else {
          const height = 8 + ((i * 3) % 6);
          r(a + 2, 108 - height, 7, height, flavors[i % flavors.length]);
          r(a + 3, 106 - height, 5, 2, steel);
          r(a + 2, 102, 7, 3, white);
          r(a + 3, 109 - height, 1, height - 2, white, 0.39);
        }
      }
      r(x + 2, 108, 90, 3, 0xf2bb74);
    }
  }
  for (const x of [38, 419, 584, 958]) {
    panel(x - 7, 86, 14, 20, wood);
    r(x - 4, 89, 8, 14, white);
    for (let j = 0; j < 4; j++) r(x - 10 - j * 4, 82 - j, 20 + j * 8, 31 + j * 4, honey, 0.06);
  }
  if (canvas && showSigns) {
    canvas.globalAlpha = 1;
    canvas.textAlign = "center";
    canvas.textBaseline = "middle";
    for (const [x, y, title, c] of [
      [223, 100, gym ? "CARDIO" : "PADARIA  •  CAFÉ", mint],
      [773, 100, gym ? "MUSCULAÇÃO" : "LOJINHA  •  COZINHA", 0xffda85],
      [gym ? 890 : 864, gym ? 319 : 302, gym ? "BOXE" : "REFEITÓRIO", white],
    ] as const) {
      const factor = Math.max(1, stretch / 1.18);
      const b = (title.length * 11 + 26) / factor;
      panel(x - b / 2, y - 15, b, 30, 0x253447);
      canvas.globalAlpha = 1;
      canvas.font = "bold 16px monospace";
      canvas.fillStyle = "#" + c.toString(16);
      canvas.save();
      canvas.scale(1 / factor, 1);
      canvas.fillText(title, x * factor, y + 1);
      canvas.restore();
      for (const s of [-1, 1]) r(x + s * (b / 2 - 10) - 2, y - 2, 4, 4, c);
    }
  }
  for (const center of [380, 619]) {
    if (gym) {
      r(center - 28, 559, 56, 3, steel);
      for (const side of [-1, 1]) {
        const x = center + side * 16;
        panel(x - 4, 551, 8, 18, steel);
        panel(x + side * 7 - 3, 554, 6, 12, coral);
      }
    } else {
      panel(center - 7, 553, 14, 15, white, wood);
      r(center + 7, 555, 5, 9, wood);
      r(center + 7, 557, 3, 5, white);
      for (let i = 0; i < 3; i++) r(center - 5 + i * 4, 548, 2, 4, wood, 0.65);
    }
  }
  surface.restore();
}
