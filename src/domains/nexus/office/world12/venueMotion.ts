import type { FloorKit } from '../floorKit';

type G = Parameters<FloorKit['animate']>[0];
export function light(g: G, x: number, y: number, w: number, h: number, color: number, alpha = 1) {
  g.fillStyle(color, alpha).fillRect(
    2 * Math.round(x),
    2 * Math.round(y),
    2 * Math.round(w),
    2 * Math.round(h),
  );
}
export function line(g: G, x: number, y: number, x2: number, y2: number, width: number, color: number, alpha = 1) {
  g.lineStyle(2 * width, color, alpha).lineBetween(x * 2, y * 2, x2 * 2, y2 * 2);
}
export function oval(g: G, x: number, y: number, w: number, h: number, color: number, alpha = 1) {
  g.fillStyle(color, alpha).fillEllipse(2 * x, 2 * y, 2 * w, 2 * h, 16);
}
function smooth(n: number) {
  const p = Math.max(0, Math.min(n, 1));
  return p * p * (3 - 2 * p);
}

// The forklift never enters a pedestrian lane. Loading and unloading share the bay's wall footprint.
export function forklift(g: G, t: number) {
  const s = (t % 16000) / 1000;
  const progress = smooth((s - 2) / 5) - smooth((s - 9) / 5);
  const x = 162 + 132 * progress;
  const lift = 6 * (smooth(s / 2) - smooth((s - 7) / 2));
  const cargoX = s > 9 ? 326 : x + 32;
  const steel = 0x20283c;
  oval(g, x + 5, 75, 69, 7, steel, 0.5);
  light(g, x - 21, 52, 39, 17, steel);
  light(g, x - 20, 53, 37, 12, 0xea8733);
  light(g, x - 18, 54, 28, 3, 0xffd370);
  light(g, x - 15, 32, 27, 22, steel);
  light(g, x - 12, 34, 21, 18, 0x6ba6ab);
  light(g, x - 2, 34, 2, 19, steel);
  light(g, x - 11, 30, 19, 3, 0xffc753);
  light(g, x - 9, 27, 5, 3, Math.sin(t / 250) > 0 ? 0xfff791 : 0xef8744);
  light(g, x + 14, 29, 4, 41, steel);
  light(g, x + 17, 63 - lift, 30, 3, steel);
  for (const d of [-12, 11]) {
    oval(g, x + d, 68, 13, 13, steel);
    oval(g, x + d, 68, 6, 6, 0x929ab2);
    light(g, x + d + Math.cos(progress * 23) * 2 - 1, 67 + Math.sin(progress * 23) * 2, 2, 2, steel);
  }
  const opacity = 1 - smooth((s - 12) / 2);
  for (const [a, alpha] of [
    [cargoX, opacity],
    [194, smooth((s - 14) / 2)],
  ]) {
    light(g, a - 13, 44 - lift, 26, 19, 0x984832, alpha);
    light(g, a - 12, 45 - lift, 24, 15, 0xd98650, alpha);
    light(g, a - 2, 45 - lift, 5, 10, 0xffd583, alpha);
    light(g, a + 4, 54 - lift, 6, 4, 0xffe5d8, alpha);
  }
}

export function helicopter(g: G, t: number, grounded: boolean) {
  const s = grounded ? 0 : (t % 26500) / 1000;
  const rise = smooth((s - 5) / 4) - smooth((s - 18) / 5);
  const transit = s < 14 ? -smooth((s - 8) / 6) : 1 - smooth((s - 14) / 6);
  const x = 235 + transit * 354;
  const y = 157 - rise * 66 - Math.abs(transit) * 43;
  const black = 0x182038,
    yellow = 0xffbf4e,
    orange = 0xd86f2e;
  const blade = t / 135;
  const beacon = (Math.sin(t / 260) + 1) / 2;
  for (const d of [-1, 1]) {
    light(g, 248 + d * 87, 161, 4, 3, 0xffe396, beacon);
    light(g, 248, 161 + d * 61, 4, 3, 0xffe396, beacon);
  }
  if (x < -103 || x > 574) return;
  oval(g, x + 5, 176, 105 - 32 * rise, 20 - 7 * rise, 0x1b1723, 0.44 - 0.3 * rise);
  if (rise > 0.05)
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        wind = (t / 1400 + i * 0.27) % 1;
      light(
        g,
        x + 6 + Math.cos(a) * (40 + wind * 40),
        165 + Math.sin(a) * (27 + wind * 22),
        3,
        1,
        0xf4edbd,
        (1 - wind) * 0.58,
      );
    }
  for (const dx of [-17, 20]) line(g, x + dx, y + 9, x + dx + 3, y + 21, 3, black);
  line(g, x - 31, y + 21, x + 35, y + 21, 3, black);
  line(g, x - 31, y + 21, x - 36, y + 17, 3, black);
  line(g, x + 24, y - 1, x + 92, y - 10, 10, black);
  line(g, x + 24, y - 2, x + 92, y - 11, 6, yellow);
  line(g, x + 93, y - 7, x + 101, y - 25, 8, black);
  line(g, x + 93, y - 7, x + 101, y - 25, 5, orange);
  light(g, x + 99, y - 27, 5, 3, 0xff5555, beacon);
  light(g, x + 6, y - 30, 5, 18, black);
  light(g, x - 6, y - 23, 32, 10, black);
  light(g, x - 4, y - 22, 27, 6, orange);
  for (let i = 0; i < 4; i++) light(g, x + 10 + i * 3, y - 21, 2, 4, black);
  oval(g, x + 3, y, 91, 38, black);
  oval(g, x + 3, y - 1, 87, 33, yellow);
  oval(g, x + 3, y + 8, 73, 12, orange);
  oval(g, x - 20, y - 3, 38, 19, black);
  oval(g, x - 20, y - 3, 34, 15, 0x58adc1);
  light(g, x - 16, y - 13, 3, 23, black);
  light(g, x + 1, y - 13, 23, 27, black);
  light(g, x + 2, y - 12, 21, 25, yellow);
  light(g, x + 3, y - 11, 19, 14, 0x307895);
  light(g, x + 5, y + 5, 6, 2, black);
  for (const dx of [-21, 10]) line(g, x + dx, y - 9, x + dx - 5, y - 4, 2, 0xe1ffff, 0.7);
  light(g, x - 36, y + 5, 6, 3, 0xfffeed);
  oval(g, x + 8, y - 29, 143, 19, 0x8ac6cd, 0.12);
  for (const d of [-1, 1]) {
    line(g, x + 8, y - 29, x + 8 + 69 * d * Math.cos(blade), y - 29 + 9 * d * Math.sin(blade), 3, black);
    line(
      g,
      x + 92,
      y - 9,
      x + 92 + 12 * d * Math.cos(blade * 1.7),
      y - 9 + 12 * d * Math.sin(blade * 1.7),
      2,
      black,
    );
  }
  oval(g, x + 8, y - 29, 10, 5, 0x596478);
  oval(g, x + 92, y - 9, 5, 5, 0xffeaa5);
}

export function bloom(
  g: G,
  x: number,
  y: number,
  t: number,
  i: number,
  watering: boolean,
  harvesting: boolean,
) {
  const phase = (t / 26000 + i * 0.31) % 1;
  const h = 6 + 20 * (smooth(phase / 0.72) - smooth((phase - 0.88) / 0.12));
  const a = x - 11;
  light(g, a, y - h, 2, h, 0x215b48);
  for (const d of [-1, 1]) oval(g, a + 4 * d, y - h * 0.6, 8, 4, 0x93cd50);
  if (h > 16) {
    oval(g, a + 1, y - h, Math.min(10, h - 16), Math.min(10, h - 16), 0xf792ad);
    oval(g, a + 1, y - h, 3, 3, 0xffeb76);
  }
  if (watering) {
    const dx = Math.sin(t / 780) * 25;
    light(g, x + 8, y + 8, 10, 7, 0x497598);
    light(g, x + 8, y + 8, 10, 2, 0xa7e2ee);
    line(g, x + 16, y + 10, x + 22, y + 3, 2, 0x8ab9ce);
    for (let j = 0; j < 12; j++) {
      const p = (t / 520 + j * 0.083) % 1;
      light(g, x + 22 + (dx - 22) * p, y + 3 - p * 10 - 39 * p * (1 - p), 2, 2, 0xb4faff, 0.9);
    }
  }
  if (harvesting) {
    light(g, x - 21, y + 7, 12, 8, 0x9c4926);
    light(g, x - 22, y + 7, 14, 2, 0xffc772);
    for (let k = 0; k < 4; k++) oval(g, x - 20 + k * 3, y + 6 - Math.sin(k) * 2, 4, 5, 0x7aca51);
    const p = (t / 1250) % 1;
    oval(g, x + 18 - 33 * p, y - 17 + 22 * p - 30 * p * (1 - p), 7, 5, 0xc9e66d);
  }
}

export function butterfly(g: G, x: number, y: number, t: number, i: number) {
  const width = 1 + 4 * Math.abs(Math.sin(t / 114 + i));
  for (const d of [-1, 1]) {
    oval(g, x + d * width * 0.5, y - 2, width, 5, i % 2 ? 0x9461c3 : 0xd76b37);
    oval(g, x + d * width * 0.52, y + 1, width, 4, i % 2 ? 0xe0b4ff : 0xffd761);
  }
  light(g, x, y - 3, 1, 6, 0x452656);
}
