import { venue, wall, post, viewerKits } from './venueArt';
import { line, oval, light } from './venueMotion';
import type { FloorKit } from '../floorKit';

type Brush = Parameters<Parameters<typeof venue>[4]>[0];
type Layer = Parameters<FloorKit['animate']>[0];
const dark = '#192137',
  linen = '#ffe8b7',
  coral = '#ef7054',
  teal = '#61ddd3',
  wood = '#ba7351',
  walnut = '#733f36';
const ends = [83, 417],
  row = [73, 191, 309, 427];
const sit = (x: number, y: number, label: string) => ({ ...post(x, y, label), seated: true });
function backdrop(p: Brush, wall: string, tiles: string, spacing = 18) {
  p.floor(tiles, 42, spacing);
  p.r(0, 0, 500, 80, wall);
  for (let x = 6; x < 500; x += spacing) p.r(x, 0, 2, 80, '#11172633');
  p.block(0, 71, 500, 9, dark, '#ffffff40');
  for (const x of [13, 487]) {
    p.frame(x - 6, 26, 12, 29, linen);
    p.r(x - 3, 27, 2, 27, '#ffffff');
    p.r(x - 9, 21, 18, 38, '#ffd79225');
  }
}
// Patterns are baked into the background. Keep walkable space clear of new furniture.
function mat(p: Brush, x: number, y: number, w: number, h: number, color: string, edge: string) {
  p.r(x + 2, y + 3, w, h, '#17203336');
  for (let i = 3; i < w - 2; i += 4) for (const end of [y - 2, y + h]) p.r(x + i, end, 2, 2, edge);
  p.r(x, y, w, h, color);
  p.r(x + 3, y + 3, w - 6, h - 6, edge);
  p.r(x + 5, y + 5, w - 10, h - 10, color);
  for (let i = 10; i < w - 9; i += 10) for (const end of [y + 7, y + h - 9]) p.r(x + i, end, 2, 2, edge);
}
function hanging(p: Brush, x: number, y: number) {
  for (const dx of [-6, 6]) p.r(x + dx, 0, 1, y, '#483947');
  p.oval(x, y, 11, 8, walnut);
  p.r(x - 12, y - 6, 24, 4, wood);
  for (let j = 0; j < 15; j++) {
    const u = x - 13 + ((j * 7) % 27),
      v = y - 8 + ((j * 17) % 23);
    p.r(u, y - 7, 1, v - y + 10, '#336057');
    p.oval(u, v, 3, 3, j % 3 ? '#4b915e' : '#a6c967');
    p.r(u - 1, v - 2, 2, 1, '#ccde8c');
  }
}
function vapor(g: Layer, t: number, x: number, y: number, n: number) {
  for (let i = 0; i < n; i++) {
    const u = (i / n + t / 3100) % 1;
    oval(g, x + Math.cos(i * 14 + u * 4) * 10, y - u * 32, 4 + u * 14, 6 + u * 11, 0xfff6ef, (1 - u) * 0.27);
  }
}
function seat(p: Brush, x: number, y: number, tone: string) {
  p.oval(x, y + 4, 17, 5, '#11172a66');
  p.block(x - 14, y - 14, 28, 16, dark, tone);
  p.r(x - 11, y - 3, 22, 3, tone);
}
const sushi = venue(
  'Casa de sushi',
  '#aa593c',
  [wall(250, 103, 422, 48), ...ends.map((x) => wall(x, 207, 103, 30))],
  [
    ...row.map((x) => post(x, 143, 'Escolhendo sushi')),
    ...ends.flatMap((x) => [-23, 23].map((dx) => sit(x + dx, 239, 'Provando sushi'))),
  ],
  (p) => {
    backdrop(p, walnut, '#cb9965', 11);
    for (const x of ends) mat(p, x - 61, 181, 122, 67, '#93423e', '#dfab71');
    mat(p, 188, 151, 124, 86, '#304651', '#d89d67');
    for (let j = 0; j < 5; j++)
      p.oval(
        250 + Math.round(12 * Math.sin(1.257 * j)),
        194 + Math.round(11 * Math.cos(1.257 * j)),
        6,
        5,
        '#e7a78d',
      );
    p.oval(250, 194, 5, 5, linen);
    for (const x of [26, 474]) hanging(p, x, 52);

    for (let i = 0; i < 7; i++) {
      const x = 82 + i * 49;
      p.frame(x, 3, 48, 43, '#283956');
      p.r(x + 2, 36, 44, 3, linen);
      p.oval(x + 24, 20, 9, 9, linen);
      p.oval(x + 24, 20, 6, 6, coral);
    }
    for (const x of [51, 449]) {
      p.r(x - 1, 0, 2, 46, dark);
      p.oval(x, 39, 15, 21, '#923a3d');
      p.oval(x, 37, 13, 18, coral);
      for (let j = 0; j < 7; j++) p.r(x - 12, 23 + j * 5, 25, 1, '#f7d39d99');
      p.r(x - 6, 31, 12, 12, linen);
      p.r(x - 5, 56, 10, 5, dark);
    }
    p.block(39, 78, 422, 48, walnut, linen);
    p.frame(42, 61, 416, 32, '#386067');
    for (let i = 0; i < 32; i++) {
      const x = 47 + i * 12.7;
      p.block(x, 71, 11, 13, i % 3 ? coral : '#e8b359', i % 2 ? linen : teal);
      p.r(x, 63, 2, 27, '#ffffff55');
    }
    for (let x = 48; x < 454; x += 7) p.r(x, 106, 3, 17, wood);
    for (const x of ends) {
      p.block(x - 51, 192, 102, 30, walnut, wood);
      for (const d of [-23, 23]) {
        seat(p, x + d, 234, coral);
        p.frame(x + d - 18, 194, 36, 17, dark);
        p.oval(x + d + 11, 198, 4, 3, '#89af88');
        p.r(x + d - 15, 208, 19, 1, linen);
      }
    }
  },
  (g, t, o, _on, ages) => {
    for (let j = 0; j < 13; j++) {
      const x = 56 + ((j * 30 + t / 75) % 390);
      oval(g, x, 96, 21, 5, 0x25354a);
      oval(g, x, 93, 13, 5, 0xffedcd);
      light(g, x - 6, 89, 13, 3, j % 2 ? 0xfd714d : 0xffb659);
    }
    o.forEach((i) => {
      const ms = ages?.get(i) ?? 0;
      if (i < 4) {
        const x = row[i];
        light(g, x - 13, 109, 26, 10, 0x2d3543);
        light(g, x - 11, 112, Math.min(22, ms / 210), 3, 0xbaffbe);
      } else {
        const x = ends[Math.floor((i - 4) / 2)] + (i % 2 ? 23 : -23);
        for (let j = 0; j < 3 - Math.floor(ms / 4300); j++) {
          oval(g, x - 10 + 8 * j, 202, 7, 6, 0xfdf7dd);
          light(g, x - 13 + 8 * j, 198, 6, 3, 0xf46d4a);
        }
        vapor(g, t, x + 10, 197, 3);
      }
    });
  },
);
const sauna = venue(
  'Spa e sauna',
  '#a96247',
  [...ends.map((x) => wall(x, 114, 125, 60)), wall(250, 109, 80, 57), ...ends.map((x) => wall(x, 218, 85, 32))],
  [
    ...ends.flatMap((x) => [-30, 30].map((dx) => sit(x + dx, 159, 'Sauna'))),
    ...ends.map((x) => post(x, 250, 'Pegando toalha')),
  ],
  (p) => {
    backdrop(p, '#965734', '#bf865b', 9);
    for (const x of [170, 330]) hanging(p, x, 35);
    for (const x of ends) mat(p, x - 66, 143, 132, 42, '#476963', '#a8cab0');
    for (let j = 0; j < 7; j++) {
      const x = 222 + (j % 2) * 28,
        y = 154 + j * 16;
      p.oval(x, y + 2, 19, 7, '#52382c66');
      p.oval(x, y, 19, 7, '#8d7770');
      p.oval(x - 2, y - 2, 15, 4, '#b29a8a');
    }
    for (const x of ends) {
      for (let j = 0; j < 3; j++) {
        p.block(x - 62, 76 + j * 20, 124, 25, walnut, '#edb677');
        for (let s = -55; s < 60; s += 9) p.r(x + s, 77 + j * 20, 1, 9, wood);
      }
      p.block(x - 42, 198, 84, 36, '#455557', '#85bbb0');
      for (let j = 0; j < 5; j++) {
        p.block(x - 39 + j * 16, 188, 14, 24, '#a9bdaf', '#f6f2d8');
        p.oval(x - 32 + j * 16, 203, 5, 5, linen);
        p.oval(x - 32 + j * 16, 203, 3, 3, '#cbbca7');
      }
      for (let j = 0; j < 3; j++) {
        p.frame(x - 54 + j * 38, 23, 31, 31, walnut);
        p.frame(x - 52 + j * 38, 25, 27, 27, '#fbbe70');
        p.oval(x - 39 + j * 38, 37, 7, 7, linen);
      }
    }
    p.frame(219, 1, 62, 92, '#53505c');
    p.block(211, 80, 78, 57, '#454559', '#897981');
    for (let j = 0; j < 27; j++)
      p.oval(222 + ((j * 23) % 59), 79 + ((j * 13) % 23), 7, 4, ['#4d4850', '#766361', '#9f8882'][j % 3]);
    for (let j = 0; j < 5; j++) p.r(215, 106 + j * 6, 70, 3, dark);
  },
  (g, t, o) => {
    for (let i = 0; i < 5; i++)
      light(g, 223, 106 + i * 6, 54, 2, 0xff9e50, 0.64 + 0.24 * Math.sin(t / 380 + i));
    for (const x of [227, 250, 273]) vapor(g, t + x * 15, x, 89, 8);
    o.forEach((i) => {
      if (i < 4) vapor(g, t, ends[i >> 1] + (i % 2 ? 30 : -30), 134, 6);
      else light(g, ends[i - 4] - 13, 216, 26, 4, 0xe0fbf8);
    });
  },
);
const konbini = venue(
  'Loja de conveniência',
  '#336c72',
  [...row.map((x) => wall(x, 100, 88, 40)), ...ends.map((x) => wall(x, 212, 100, 36))],
  [
    ...row.map((x) =>
      post(
        x,
        136,
        ['Escolhendo suco', 'Escolhendo lanche', 'Escolhendo fruta', 'Repondo bebidas'][row.indexOf(x)],
      ),
    ),
    ...ends.map((x) => post(x, 246, 'Pagando no caixa')),
  ],
  (p) => {
    backdrop(p, '#2e7472', '#b8aa93', 24);
    for (const x of ends) {
      mat(p, x - 56, 223, 112, 40, '#2f5658', '#91d3b2');
      for (const d of [-1, 1]) for (let i = 0; i < 5; i++) p.r(x + d * i * 3, 234 + i * 2, 3, 4, linen);
    }
    for (const x of row)
      for (let i = 0; i < 6; i++) p.r(x - 42, 120 + i * 5, 84, 5, 'rgba(211,255,253,' + (6 - i) * 0.035 + ')');

    row.forEach((x, i) => {
      p.block(x - 43, 6, 86, 113, dark, '#38536b');
      p.frame(x - 39, 9, 78, 13, i % 2 ? coral : teal);
      for (let j = 0; j < 4; j++) {
        p.r(x - 39, 41 + j * 20, 78, 4, linen);
        for (let k = 0; k < 8; k++) {
          const u = x - 38 + k * 10,
            v = 28 + j * 20;
          p.block(u, v, 7, 13, [teal, wood, coral, '#8eabd7', linen][(k + j + i) % 5], linen);
          p.r(u + 2, v - 3, 3, 3, coral);
        }
      }
      p.r(x - 34, 24, 4, 79, '#ffffff44');
      p.r(x + 20, 24, 2, 79, '#ffffff44');
    });
    for (const x of ends) {
      p.block(x - 50, 194, 100, 36, '#305e60', '#ced2bb');
      p.monitor(x + 22, 195, teal);
      p.frame(x - 41, 197, 48, 10, '#373945');
      p.block(x - 12, 207, 24, 14, dark, teal);
    }
  },
  (g, t, o, _on, ages) =>
    o.forEach((i) => {
      const ms = ages?.get(i) ?? 0;
      if (i < 4) light(g, row[i] - 39, 23, 78, 80, 0xffec9b, 0.12);
      else {
        const x = ends[i - 4];
        light(g, x - 39 + Math.min(28, ms / 100), 193, 13, 10, 0xff9f66);
        light(g, x - 11, 212, 22, 5, ms > 3100 ? 0x5affbb : 0xffc36d);
        if (ms > 3500) light(g, x + 18, 198, 10, Math.min(12, (ms - 3500) / 70), 0xfff4d6);
        else line(g, x - 42, 202, x + 7, 202, 1, 0xff5366, Math.sin(t / 110) * 0.45 + 0.5);
      }
    }),
);
const planetarium = venue(
  'Planetário',
  '#453361',
  [wall(250, 100, 428, 44), ...row.map((x) => wall(x, 192, 48, 23))],
  [
    ...row.map((x) => sit(x, 154, 'Observando constelações')),
    ...row.map((x) => sit(x, 222, 'Assistindo à projeção')),
  ],
  (p) => {
    backdrop(p, '#14132a', '#393051', 26);
    p.oval(250, 98, 218, 97, '#8271b1');
    p.oval(250, 98, 213, 93, '#121832');
    p.r(0, 111, 500, 209, '#2d2947');
    for (const x of [24, 250, 476]) mat(p, x - 12, 124, 24, 140, '#413858', '#70619c');
    for (const x of row) for (const y of [156, 225]) p.oval(x, y + 3, 26, 7, '#17102e');
    p.oval(357, 59, 24, 19, '#5b62b8');
    p.oval(352, 54, 18, 14, '#868add');
    for (let j = -35; j <= 35; j++) p.r(357 + j, 60 - Math.round(j * 0.22), 1, 3, linen);

    p.block(36, 106, 428, 16, '#564778', '#766597');
    for (let i = 0; i < 174; i++) {
      const x = ((i * 191) % 390) - 195,
        y = (i * 67) % 95;
      if ((x * x) / 43000 + ((y - 95) * (y - 95)) / 8300 < 1)
        p.r(250 + x, 9 + y, i % 4 ? 1 : 2, 1, i % 3 ? linen : '#83aaff');
    }
    for (const x of row) {
      p.block(x - 24, 181, 48, 22, '#35274f', '#645389');
      for (const y of [150, 219]) seat(p, x, y, '#976394');
    }
    for (const x of [24, 476, 250]) for (let y = 126; y <= 260; y += 14) p.r(x, y, 3, 7, '#7e78cf');
  },
  (g, t, o) => {
    for (let j = 0; j < 4; j++) {
      const x = 250 + Math.sin(t / (9500 + j * 2200) + j * 1.7) * (61 + j * 31),
        y = 38 + j * 17;
      oval(g, x, y, 12 + j * 3, 12 + j * 3, [0xfdd09f, 0x5cb0fa, 0xff8f61, 0x8b97ea][j]);
      oval(g, x + 4, y + 1, 10 + j * 3, 10 + j * 3, 0x1a193a, 0.5);
      if (j === 2) line(g, x - 19, y + 5, x + 19, y - 5, 2, 0xffd594);
    }
    if (o.size)
      for (let i = 0; i < 6; i++) {
        const x = 123 + i * 33;
        line(
          g,
          x,
          64 + Math.sin(i * 2) * 13,
          x + 33,
          64 + Math.sin((i + 1) * 2) * 13,
          1,
          0x88c5ef,
          0.45 + 0.27 * Math.sin(t / 810),
        );
      }
  },
);
const robotics = venue(
  'Oficina de robótica',
  '#4c6377',
  [...row.map((x) => wall(x, 113, 91, 52)), ...ends.map((x) => wall(x, 222, 102, 36))],
  [...row.map((x) => post(x, 156, 'Montando robô')), ...ends.map((x) => post(x, 256, 'Testando robô'))],
  (p) => {
    backdrop(p, '#283850', '#6d7c8b', 25);
    for (const x of row) {
      p.r(x - 50, 136, 100, 6, dark);
      for (let i = 0; i < 11; i++)
        for (let j = 0; j < 6; j++) p.r(x - 50 + 9 * i + j, 136 + j, 4, 1, '#e0a43b');
    }
    for (const x of [186, 314]) {
      p.r(x, 142, 4, 119, '#394859');
      for (let j = 149; j <= 252; j += 17) p.r(x, j, 4, 8, teal);
    }

    for (const x of row) {
      p.frame(x - 41, 10, 82, 49, '#163342');
      for (let i = 0; i < 7; i++) p.r(x - 33, 17 + 5 * i, 16 + ((17 * i) % 45), 2, i % 2 ? teal : '#819bce');
      p.block(x - 45, 87, 90, 51, dark, '#8b9caa');
      p.frame(x - 21, 92, 43, 23, '#315956');
      for (const d of [-34, 34]) p.block(x + d - 6, 70, 12, 35, '#d97939', '#ffca68');
      for (let j = 0; j < 8; j++) p.r(x - 35 + 9 * j, 124, 5, 4, j % 2 ? teal : coral);
    }
    for (const x of ends) {
      p.block(x - 51, 204, 102, 36, dark, '#93a7b5');
      p.frame(x - 43, 205, 86, 16, '#375668');
      for (let i = 0; i < 7; i++) p.r(x - 40 + i * 12, 212, 7, 1, linen);
    }
  },
  (g, t, o, _on, ages) => {
    o.forEach((i) => {
      const age = ages?.get(i) ?? 0;
      const x = i < 4 ? row[i] : ends[i - 4] + Math.sin(age / 850) * 31,
        y = i < 4 ? 103 : 214;
      if (i < 4)
        for (const d of [-1, 1]) {
          const arm = x + d * (21 + Math.sin(t / 400) * 8);
          line(g, x + d * 34, 76, arm, 64, 5, 0xfca243);
          line(g, arm, 64, x + d * 7, 88, 3, 0xadbfd4);
        }
      light(g, x - 10, y - 10, 20, 10, 0x172335);
      if (i >= 4 || age > 2500) {
        light(g, x - 8, y - 18, 16, 12, 0xd2dedd);
        light(g, x - 7, y - 16, 14, 6, 0x233d49);
        for (const d of [-4, 3]) light(g, x + d, y - 14, 2, 2, 0x88fede);
      }
      if (i >= 4 || age > 6600) light(g, x - 4, y - 5, 8, 2, 0x92ffa3);
    });
  },
);
export const places17 = {
  sushi,
  sauna,
  konbini,
  planetarium,
  robotics,
  arena: viewerKits.arena,
  atelier: viewerKits.atelier,
  greenhouse: viewerKits.greenhouse,
};
export const placeKeys17 = Object.keys(places17);
