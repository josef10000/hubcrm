import { bloom, butterfly, forklift, helicopter, light } from './venueMotion';
import type { FloorKit } from '../floorKit';

const ink = '#182036',
  ivory = '#fff4ce',
  amber = '#ffb94c',
  mint = '#79ffe4',
  pink = '#ff6b99';

// Draw in 500 × 320 pixels. Furniture footprints and actor targets use the same grid.
function px(c: CanvasRenderingContext2D) {
  function r(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function oval(x: number, y: number, w: number, h: number, color: string) {
    for (let row = -h; row <= h; row++) {
      const span = Math.round(w * Math.sqrt(1 - (row / h) ** 2));
      r(x - span, y + row, 2 * span + 1, 1, color);
    }
  }
  function frame(x: number, y: number, w: number, h: number, color: string) {
    r(x, y, w, h, ink);
    r(x + 1, y + 1, w - 2, h - 2, color);
  }
  function block(x: number, y: number, w: number, h: number, color: string, top: string) {
    r(x + 3, y + 2, w, h + 2, '#17122f50');
    frame(x, y, w, h, color);
    r(x + 1, y + 1, w - 2, Math.floor(h * 0.4), top);
    r(x + 1, y + 1, w - 2, 1, '#ffffff65');
    r(x + 2, y + h - 3, w - 4, 2, '#1c172c40');
  }
  function floor(color: string, width = 32, height = 20) {
    r(0, 0, 500, 320, color);
    for (let y = 80; y < 320; y += height) {
      r(0, y, 500, 1, '#16112a25');
      for (let x = 0; x < 500; x += width) {
        r(x, y, 1, height, '#16112a25');
        r(x + 1, y + 1, width - 1, 1, '#ffffff13');
      }
    }
    r(0, 80, 500, 6, '#16112a35');
  }
  function skyline(sky: string, sun: string) {
    r(0, 0, 500, 80, sky);
    oval(344, 27, 20, 20, sun);
    for (let i = 0; i < 2; i++)
      for (let x = 0; x < 500; x += 14) {
        const h = 8 + ((x * 37 + i * 13) % 29) + i * 12;
        r(x, 80 - h, 14, h, i ? '#4b4872' : '#2e354e');
        for (let y = 84 - h; y < 80; y += 5) r(x + 4, y, 6, 2, (x + y) % 3 ? amber : '#789cbc');
      }
    r(0, 76, 500, 4, ink);
  }
  function monitor(x: number, y: number, accent: string) {
    r(x - 2, y - 8, 4, 9, ink);
    r(x - 7, y, 14, 2, ink);
    frame(x - 14, y - 20, 28, 16, '#23345a');
    for (let i = 0; i < 5; i++) r(x - 10 + i * 4, y - 8 - ((i * 7) % 8), 3, 2 + ((i * 7) % 8), accent);
    frame(x - 10, y + 3, 20, 5, '#a4b4be');
  }
  return { r, oval, frame, block, floor, skyline, monitor };
}

export const wall = (x: number, y: number, w: number, h: number) => ({ x: 2 * x, y: 2 * y, w: 2 * w, h: 2 * h });
export const post = (x: number, y: number, label: string) => ({ x: 2 * x, y: 2 * y, label, facing: 'up' as const });
export function venue(
  name: string,
  color: string,
  walls: FloorKit['walls'],
  stations: FloorKit['stations'],
  paint: (tools: ReturnType<typeof px>) => void,
  animate: FloorKit['animate'],
): FloorKit {
  return {
    name,
    color,
    walls: [wall(250, 40, 500, 80), ...walls],
    stations,
    animate,
    draw(c) {
      c.save();
      c.scale(2, 2);
      paint(px(c));
      c.restore();
    },
  };
}

const racks = [62, 186, 314, 438];
const warehouse = venue(
  'Centro de distribuição',
  '#556076',
  [wall(250, 134, 440, 34), ...racks.map((x) => wall(x, 220, 86, 40))],
  [
    ...racks.map((x) => post(x, 164, 'Conferindo entregas')),
    ...racks.map((x) => post(x, 254, 'Separando pedidos')),
  ],
  ({ floor, r, frame, block }) => {
    floor('#606776', 50, 40);
    r(0, 0, 500, 79, '#33435a');
    for (let x = 0; x < 500; x += 6) r(x, 0, 1, 79, '#192835');
    for (const x of racks) {
      frame(x - 44, 11, 88, 69, '#131d34');
      for (let y = 14; y < 40; y += 5) r(x - 41, y, 82, 4, '#78909b');
      // Vans backed up to the loading docks.
      block(x - 29, 36, 58, 46, '#b7cad3', ivory);
      for (const d of [-1, 1]) {
        frame(x + d * 13 - 10, 43, 20, 14, '#476380');
        r(x + d * 24 - 2, 70, 5, 7, '#fe6351');
        r(x + d * 23 - 5, 82, 10, 5, ink);
        r(x + d * 44 - 2, 57, 4, 23, amber);
      }
      r(x - 22, 61, 44, 4, '#ec7338');
      r(x, 39, 1, 39, ink);
      r(x - 6, 72, 12, 5, ivory);
      for (let y = 88; y < 117; y += 7) r(x - 1, y, 2, 4, ivory);
      frame(x - 43, 189, 86, 51, '#353847');
      for (const y of [190, 215]) {
        for (let j = 0; j < 4; j++) {
          const a = x - 40 + j * 20;
          block(a, y, 20, 22, j === 2 ? '#bc7343' : '#9d5838', '#e7a35f');
          r(a + 8, y + 1, 4, 13, '#fbd799');
          r(a + 3, y + 14, 6, 4, ivory);
        }
        r(x - 43, y + 22, 86, 3, '#e67935');
      }
    }
    // Recessed bay, separated from the crew's walkway with a striped bumper.
    frame(128, 9, 244, 70, '#384456');
    for (let j = 0; j < 12; j++) {
      block(131 + j * 20, 13, 18, 22, '#795538', '#cd8d53');
      r(138 + j * 20, 13, 4, 15, '#ebc994');
    }
    r(129, 35, 241, 4, '#fa914a');
    r(129, 63, 241, 15, '#566271');
    for (let j = 0; j < 24; j++) r(130 + j * 10, 76, 5, 2, amber);
    for (const y of [97, 177]) for (let j = 0; j < 25; j++) r(j * 20, y, 12, 1, '#fed66daa');
    block(30, 117, 440, 34, ink, '#434f60');
    for (let x = 34; x < 464; x += 7) r(x, 120, 4, 20, '#899aa1');
    for (let x = 34; x < 464; x += 12) r(x, 144, 6, 4, amber);
  },
  (g, t, active) => {
    forklift(g, t);
    racks.forEach((x, i) => {
      if (active.has(i)) light(g, x - 10, 122 + Math.sin(t / 430) * 7, 20, 1, 0x70ffbc);
      if (active.has(i + 4)) light(g, x - 17, 226 + Math.sin(t / 480) * 7, 34, 1, 0xff695c);
    });
    for (let i = 0; i < 7; i++) {
      const x = 38 + ((i * 58 + t / 55) % 406);
      light(g, x, 116, 20, 21, 0x87442c);
      light(g, x, 116, 20, 10, 0xffb65a);
      light(g, x + 8, 116, 4, 14, 0xffdf99);
      light(g, x + 3, 132, 6, 3, 0xffffff);
    }
    for (const x of racks) light(g, x - 4, 13, 8, 3, Math.floor(t / 1300 + x / 8) % 2 ? 0x75ffbf : 0xff7659);
  },
);

const pods = [80, 250, 420];
const benches = [104, 396];
const innovation = venue(
  'Laboratório de inovação',
  '#537e91',
  [...pods.map((x) => wall(x, 87, 118, 25)), ...benches.map((x) => wall(x, 208, 136, 44))],
  [
    ...pods.map((x) => post(x, 118, 'Testando protótipo')),
    ...benches.flatMap((x) => [-30, 30].map((dx) => post(x + dx, 246, 'Programando'))),
  ],
  ({ floor, r, frame, block, oval, monitor }) => {
    floor('#789bad');
    r(0, 0, 500, 80, '#264158');
    for (const x of pods) {
      for (const d of [-1, 1]) {
        r(x + d * 44, 95, 2, 80, mint);
        r(x + d * 44 - 6, 170, 14, 3, ink);
      }
      frame(x - 58, 5, 116, 84, '#173953');
      for (let j = -50; j <= 50; j += 10) r(x + j, 10, 1, 70, '#24536a');
      for (let y = 12; y < 80; y += 8) r(x - 52, y, 104, 1, '#24536a');
      for (const y of [5, 81]) {
        block(x - 60, y, 120, 14, '#52758b', '#d9faff');
        r(x - 36, y + 8, 72, 2, mint);
      }
      oval(x, 75, 28, 4, '#63eed5');
      oval(x, 75, 19, 3, '#307b94');
    }
    for (const x of benches) {
      block(x - 68, 186, 136, 44, '#47677d', '#dcfbff');
      for (const dx of [-30, 30]) {
        monitor(x + dx, 194, mint);
        for (let j = 0; j < 5; j++) r(x + dx - 10 + j * 5, 211, 3, 10, ink);
      }
    }
  },
  (g, t, occupied) => {
    benches.forEach((x, i) => {
      for (let j = 0; j < 2; j++)
        if (occupied.has(3 + i * 2 + j)) {
          light(g, x - 41 + j * 60, 176 + (Math.floor(t / 390) % 10), 22, 1, 0xb8fff0);
          light(g, x - 40 + j * 60 + (Math.floor(t / 200) % 5) * 5, 211, 3, 8, 0x7effd4);
        }
    });
    pods.forEach((x, i) => {
      const y = 43 + Math.sin(t / 700 + i) * 5;
      const tint = [0x63ffdd, 0xffb557, 0x93aaff][i];
      for (let j = 0; j < 30; j++) {
        const a = (j * Math.PI) / 15;
        light(
          g,
          x + 23 * Math.cos(a),
          y + 14 * Math.sin(a) * Math.cos(t / 900 + i) + 7 * Math.cos(a),
          2,
          2,
          tint,
        );
      }
      light(g, x - 11, y - 9, 22, 18, tint, 0.3);
      light(g, x - 6, y - 5, 12, 10, tint);
      if (occupied.has(i)) {
        const a = Math.cos(t / 750) * 22;
        light(g, x - 35, 20, 4, 25, 0x879dac);
        g.lineStyle(6, 0xb2ccdf).lineBetween((x - 33) * 2, 82, (x + a) * 2, 54);
        light(g, x + a - 2, 26, 5, 7, 0x6688b0);
        light(g, x + a, 33, 1, 12, tint, 0.65);
      }
      light(g, x - 39, 20 + ((t / 70) % 55), 78, 1, tint, occupied.has(i) ? 1 : 0.38);
    });
  },
);

const easels = [80, 192, 308, 420];
const atelier = venue(
  'Ateliê de artes',
  '#bd8053',
  [...easels.map((x) => wall(x, 137, 76, 42)), ...benches.map((x) => wall(x, 234, 118, 32))],
  [...easels.map((x) => post(x, 174, 'Pintando')), ...benches.map((x) => post(x, 266, 'Misturando tintas'))],
  ({ floor, r, frame, block, oval }) => {
    floor('#c48e60', 60, 9);
    r(0, 0, 500, 80, '#ffd59e');
    const palette = ['#e64f4a', '#4679ab', '#fac24c', '#6bb792'];
    for (let i = 0; i < 16; i++) {
      const x = 12 + i * 31;
      frame(x, 9, 24, 52, i % 2 ? '#89c1c7' : '#aad6d3');
      r(x + 2, 36, 20, 2, ivory);
      r(x + 4, 12, 2, 20, '#ffffff77');
      for (let j = 0; j < 140; j++) r(x - j * 0.32, 61 + j, 20, 1, '#fff4b125');
    }
    easels.forEach((x, i) => {
      oval(x, 148, 43, 12, '#692f3444');
      r(x - 3, 75, 6, 82, '#764133');
      for (let j = 0; j < 24; j++) for (const d of [-1, 1]) r(x + d * (20 + j / 3), 135 + j, 4, 1, '#73382d');
      frame(x - 36, 81, 72, 55, ivory);
      r(x - 31, 86, 62, 44, palette[i]);
      oval(x + 14, 100, 10, 10, ivory);
      for (let j = -31; j < 31; j++) {
        const h = Math.round(15 + 8 * Math.cos(j / 10 + i));
        r(x + j, 130 - h, 1, h, palette[(i + 1) % 4]);
        r(x + j, 121 + Math.round(5 * Math.sin(j / 7)), 1, 4, ink);
      }
      block(x - 39, 136, 78, 7, '#794435', '#e19756');
    });
    for (const x of benches) {
      block(x - 59, 218, 118, 32, '#744034', '#f4bc74');
      palette.forEach((color, i) => {
        block(x - 48 + i * 21, 211, 15, 17, color, ivory);
        r(x - 46 + i * 21, 213, 11, 4, color);
      });
      oval(x + 36, 220, 16, 8, ivory);
      palette.forEach((color, i) => oval(x + 27 + i * 6, 219 + (i % 2) * 3, 2, 2, color));
    }
  },
  (g, t, occupied) => {
    for (let j = 0; j < 36; j++)
      light(g, (17 * j + Math.sin(t / 800 + j) * 5) % 500, (31 * j + t / 125) % 210, 1, 1, 0xfffaca, 0.72);
    easels.forEach((x, i) => {
      if (!occupied.has(i)) return;
      const progress = Math.floor((t / 100) % 46);
      for (let j = 0; j < Math.min(progress, 36); j++) {
        const y = 109 + Math.sin(j / 5 + i) * 4;
        light(g, x - 22 + j, y, 2, 2, 0xffefa1);
      }
      const dx = Math.min(36, progress);
      g.lineStyle(3, 0x613c30).lineBetween(
        (x - 22 + dx) * 2,
        218 + Math.sin(dx / 5 + i) * 8,
        (x - 10 + dx) * 2,
        249,
      );
    });
  },
);

const newsroom = venue(
  'Redação ao vivo',
  '#405273',
  [wall(250, 119, 204, 32), ...benches.map((x) => wall(x, 210, 166, 40))],
  [
    ...[202, 298].map((x) => ({ ...post(x, 96, 'Apresentando'), facing: 'down' as const })),
    ...benches.flatMap((x) =>
      [-52, 0, 52].map((d) => ({ ...post(x + d, 246, 'Editando notícias'), seated: true })),
    ),
  ],
  ({ floor, r, frame, block, oval, skyline, monitor }) => {
    floor('#414d68');
    skyline('#966991', '#ffc477');
    for (let x = 0; x < 500; x += 50) r(x, 0, 3, 80, ink);
    frame(121, 2, 258, 77, '#114375');
    for (let j = 0; j < 5; j++) oval(250, 40, 34 - j * 7, 34, j % 2 ? '#1767a2' : '#299ac1');
    for (let y = 16; y < 76; y += 12) r(216, y, 68, 1, '#8dddea');
    for (const x of [140, 292]) {
      r(x, 23, 70, 8, '#f75153');
      for (let i = 0; i < 4; i++) r(x, 36 + i * 6, 63 - i * 7, 2, ivory);
    }
    block(148, 103, 204, 32, '#193d64', '#bacee2');
    r(151, 122, 198, 4, '#ed575f');
    for (const x of [202, 298]) r(x - 12, 105, 24, 7, ivory);
    for (const x of benches) {
      block(x - 83, 190, 166, 40, '#24314c', '#8091ad');
      for (const dx of [-52, 0, 52]) monitor(x + dx, 197, '#7ce9fd');
      for (const dx of [-51, 51]) {
        frame(x + dx - 15, 113, 30, 20, '#253047');
        r(x + dx - 2, 133, 4, 18, ink);
        r(x + dx - 10, 149, 20, 4, ink);
        r(x + dx - 10, 116, 20, 11, '#568fad');
      }
    }
  },
  (g, t, active) => {
    for (let i = 0; i < 2; i++) {
      const x = benches[i];
      if (active.has(i)) {
        for (let j = 0; j < 9; j++)
          light(g, 142 + i * 152 + j * 7, 25, 4, 2 + Math.round(3 * Math.sin(t / 120 + j) ** 2), 0xffefca);
        light(g, 211 + i * 96, 105, 4, 4, 0xff5544);
      }
      for (let j = 0; j < 3; j++)
        if (active.has(2 + i * 3 + j)) {
          light(g, x - 62 + j * 52, 179 + (Math.floor(t / 400) % 10), 20, 1, 0x96f6ff);
        }
    }
    for (let j = 0; j < 17; j++) light(g, 127 + ((j * 14 + 238 - ((t / 45) % 238)) % 238), 72, 9, 2, 0xffeea7);
    for (const x of benches)
      for (const d of [-51, 51])
        light(g, x + d - 3, 110, 6, 3, Math.sin(t / 2200) * d > 0 ? 0xff373d : 0x7999aa);
  },
);

const beds = [75, 192, 308, 425];
const greenhouse = venue(
  'Estufa botânica',
  '#609c81',
  [...beds.flatMap((x) => [118, 222].map((y) => wall(x, y, 88, 36)))],
  beds.flatMap((x) => [post(x, 151, 'Regando flores'), post(x, 255, 'Colhendo ervas')]),
  ({ floor, r, block, oval }) => {
    floor('#80a390', 22, 16);
    r(0, 0, 500, 80, '#aedfda');
    oval(345, 32, 21, 21, ivory);
    for (let x = 0; x < 500; x += 14) oval(x, 72, 18, 15 + ((x * 9) % 23), '#529681');
    for (let x = 0; x < 500; x += 50) {
      r(x, 0, 4, 80, '#275857');
      r(x + 4, 0, 2, 80, ivory);
      for (let j = 0; j < 52; j++) r(x + j * 0.9, 51 - j, 3, 1, '#ffffffaf');
      for (let j = 0; j < 8; j++) oval(x + Math.sin(j) * 4, 4 + j * 4, 5, 3, j % 2 ? '#469265' : '#286954');
    }
    for (const x of beds)
      for (const y of [118, 222]) {
        block(x - 44, y - 18, 88, 36, '#a25639', '#edaf68');
        r(x - 41, y - 15, 82, 16, '#593632');
        for (let j = 0; j < 19; j++) {
          if (j >= 5 && j <= 8) continue;
          const a = x - 36 + j * 4,
            b = y - 6 - ((j * 13 + x) % 19);
          r(a, b, 2, y - b, '#1d5847');
          for (const d of [-1, 1]) {
            oval(a + d * 4, b + 5, 5, 4, '#256044');
            oval(a + d * 5, b + 3, 4, 3, j % 2 ? '#5db44e' : '#9ccc59');
          }
          if (j % 3 === 0) {
            oval(a, b - 3, 5, 5, [pink, amber, ivory, '#cf86fc'][(j + x) % 4]);
            oval(a, b - 3, 2, 2, '#ec721b');
          }
        }
        r(x - 9, y + 6, 18, 6, ivory);
        r(x - 6, y + 8, 12, 2, '#5c3c33');
      }
  },
  (g, t, occupied) => {
    beds.forEach((x, i) => {
      butterfly(g, x + Math.sin(t / 1600 + i) * 43, 81 + Math.cos(t / 1040 + i) * 21, t, i);
      bloom(g, x, 118, t, i, occupied.has(i * 2), false);
      bloom(g, x, 222, t, i + 4, false, occupied.has(i * 2 + 1));
    });
  },
);

const rows = [126, 222],
  desks = [90, 195, 305, 410];
const arena = venue(
  'Arena de eSports · Liga de arcade',
  '#493568',
  rows.flatMap((y) => desks.map((x) => wall(x, y, 78, 38))),
  rows.flatMap((y) => desks.map((x) => ({ ...post(x, y + 34, 'Disputando a partida'), seated: true }))),
  ({ floor, frame, block, monitor, r }) => {
    floor('#372e53');
    r(0, 0, 500, 80, ink);
    frame(108, 6, 284, 65, '#312949');
    for (const x of [22, 451]) for (let y = 15; y <= 60; y += 15) frame(x, y, 26, 8, x < 250 ? mint : pink);
    for (let i = 0; i < 9; i++) r(249, 10 + i * 6, 2, 3, '#afc4f988');
    for (let i = 0; i < 8; i++) for (const x of [63, 417]) frame(x, 10 + i * 7, 20, 5, '#56567a');
    for (const y of rows)
      for (const x of desks) {
        block(x - 39, y - 19, 78, 37, ink, '#464573');
        monitor(x, y + 5, x < 250 ? mint : pink);
        r(x - 35, y + 12, 70, 2, x < 250 ? mint : pink);
      }
  },
  (g, tick, active, _online, elapsed) => {
    // Each side's longest seated player anchors the round. A spectator joining
    // mid-rally must not reset the players' clock.
    const ages=[-1,-1]
    active.forEach(i=>{
      const side=i%4<2?0:1;
      ages[side]=Math.max(ages[side],elapsed?.get(i)??0)
    })
    if(ages.includes(-1)){
      for(let i=0;i<2;i++){
        const on=ages[i]>=0;
        const x=178+i*143;
        light(g,x-15,28,30,17,on?0x4ee8be:0x575677)
        light(g,x-9,33,9,3,0x181832)
        light(g,x-6,30,3,9,0x181832)
        light(g,x+5,34,3,3,0xffdda0)
        light(g,x+10,31,3,3,0xffdda0)
      }
      return;
    }
    const t=Math.min(...ages)
    const travel = (t / 1750) % 2;
    const u = 1 - Math.abs(travel - 1);
    const v = 1 - Math.abs(((t / 810) % 2) - 1);
    const score=Math.min(7,Math.floor(t/3500))
    const winner=Math.floor(Math.max(0,tick-t)/3500)%2
    if(score===7)for(let j=0;j<16;j++){
      const x=120+((j*51+Math.round(Math.sin(t/310+j)*6))%254)
      light(g,x,10+(j*23+t/80)%54,2,3,winner?0xff6b99:0x79ffe4)
    }
    light(g, 132 + 232 * u, 14 + 43 * v, 5, 5, 0xfff7da);
    for (let j = 0; j < 2; j++) {
      const color = j ? 0xff6b99 : 0x79ffe4;
      const target = v + Math.sin(t / 360) * (j ? 1 - u : u) * 0.26;
      light(g, 126 + j * 242, 10 + Math.max(0, Math.min(1, target)) * 42, 5, 13, color);
      for (let k = 0; k < (j !== winner ? Math.floor(score * 0.7) : score); k++)
        light(g, 64 + j * 354, 60 - k * 7, 18, 3, color);
    }
    for (let i = 0; i < 8; i++)
      if (active.has(i)) {
        const x = desks[i % 4],
          y = rows[Math.floor(i / 4)];
        light(g, x - 13, y - 14, 26, 13, 0x312949);
        light(g, x - 11 + 20 * u, y - 12 + 7 * v, 2, 2, 0xfff7da);
        light(g, x - 8 + (Math.floor(t / 190 + i) % 5) * 3, y + 10, 3, 2, 0x79ffe4);
      }
  },
);
const helipad = venue(
  'Heliponto',
  '#525970',
  [wall(250, 162, 142, 100), wall(60, 132, 64, 38)],
  [
    post(60, 167, 'Coordenando voo'),
    post(211, 232, 'Inspecionando aeronave'),
    post(289, 232, 'Aguardando embarque'),
  ],
  ({ floor, skyline, frame, block, r, oval, monitor }) => {
    floor('#545f71', 48, 40);
    skyline('#526f9b', amber);
    block(29, 114, 62, 38, ink, '#566882');
    monitor(60, 135, mint);
    oval(250, 162, 88, 61, ivory);
    oval(250, 162, 83, 56, '#37435a');
    for (const x of [229, 262]) r(x, 136, 10, 53, ivory);
    r(235, 158, 34, 10, ivory);
    for (let i = 0; i < 30; i++) {
      const a = (i * Math.PI) / 15;
      r(249 + 99 * Math.cos(a), 161 + 71 * Math.sin(a), 4, 3, amber);
    }
    for (const x of [20, 462]) {
      block(x, 89, 16, 11, '#232c45', '#8892ad');
      frame(x + 3, 84, 10, 6, '#f5924b');
    }
  },
  (g, t, occupied, _online, _elapsed, sky) => {
    helicopter(g, t, !!sky?.fog);
    if (occupied.has(0)) light(g, 48, 116 + (Math.floor(t / 370) % 10), 22, 1, 0xc4ffde);
    for (const x of [18, 482])
      for (const y of [90, 277]) light(g, x, y, 5, 4, 0xff4747, 0.65 + 0.35 * Math.sin(t / 330));
  },
);

export const viewerKits = { warehouse, innovation, atelier, newsroom, greenhouse, arena, helipad };
