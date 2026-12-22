import { venue, wall, post } from './venueArt';
import { line, light, oval } from './venueMotion';
import type { FloorKit } from '../floorKit';

type Tools = Parameters<Parameters<typeof venue>[4]>[0];
type Layer = Parameters<FloorKit['animate']>[0];
const ink = '#162038',
  ivory = '#ffefcf',
  amber = '#ffb65e',
  mint = '#71d5ca',
  rose = '#fd6981';
const sides = [92, 408],
  row = [76, 192, 308, 424];
function hall(p: Tools, ground: string, color: string) {
  p.floor(ground, 35, 21);
  p.r(0, 0, 500, 80, color);
  for (let x = 0; x < 500; x += 20) p.r(x, 0, 2, 78, '#13243b40');
  p.r(0, 74, 500, 6, ink);
  for (const x of [31, 462]) {
    p.block(x, 27, 7, 32, amber, ivory);
    p.r(x - 3, 26, 13, 34, '#ffd67728');
  }
}
function pot(p: Tools, x: number, y: number) {
  p.oval(x, y, 14, 3, '#00000044');
  p.block(x - 7, y - 13, 14, 13, '#ad5e42', amber);
  for (const d of [-1, 1, 0]) {
    p.oval(x + d * 6, y - 24 + Math.abs(d) * 6, 6, 8, '#19454b');
    p.oval(x + d * 6, y - 27 + Math.abs(d) * 6, 5, 6, d ? '#4b9f68' : '#94c964');
  }
}
function bench(p: Tools, x: number, y: number) {
  p.block(x - 42, y - 10, 84, 20, '#94563f', '#d6895d');
  for (const dx of [-35, 31]) p.r(x + dx, y + 10, 4, 5, ink);
}
function pulse(g: Layer, t: number, x: number, y: number, color: number) {
  for (let j = 0; j < 10; j++) light(g, x + j * 3, y - Math.floor(4 * Math.sin(j + t / 370)), 3, 2, color);
}
const photo = venue(
  'Estúdio fotográfico',
  '#7e7291',
  [
    wall(250, 100, 202, 40),
    ...sides.map((x) => wall(x, 207, 98, 40)),
    ...sides.map((x) => wall(x, 111, 42, 55)),
  ],
  [
    post(212, 137, 'Fotografando produto'),
    post(285, 137, 'Ajustando luz'),
    ...sides.map((x) => post(x, 242, 'Revelando fotos')),
  ],
  (p) => {
    hall(p, '#554d64', '#332d44');
    p.frame(148, 4, 204, 113, '#efe5d1');
    p.r(149, 78, 202, 37, '#dad2c4');
    p.oval(250, 100, 48, 8, '#35284c42');
    p.block(230, 76, 40, 24, '#bd9495', ivory);
    p.frame(242, 53, 16, 25, rose);
    p.r(246, 48, 8, 6, ink);
    p.r(244, 62, 12, 6, ivory);
    for (const x of sides) {
      p.r(x - 2, 78, 4, 51, ink);
      p.oval(x, 76, 21, 24, ink);
      p.oval(x, 76, 18, 20, ivory);
      p.block(x - 47, 186, 94, 38, '#362f41', '#917688');
      p.monitor(x, 202, mint);
      for (const d of [-1, 1]) p.frame(x + d * 26 - 7, 190, 14, 19, ivory);
    }
    for (const x of [212, 285]) {
      p.r(x - 1, 110, 3, 11, ink);
      p.block(x - 10, 101, 20, 13, ink, '#5d6880');
      p.r(x - 6, 106, 10, 5, mint);
    }
  },
  (g, t, o) => {
    if (o.has(0) || o.has(1)) {
      const f = Math.max(0, 1 - (t % 3100) / 175);
      if (f) for (const x of sides) oval(g, x, 76, 72, 68, 0xfffadd, f * 0.85);
      if (f) light(g, 149, 5, 202, 108, 0xffffff, f * 0.6);
    }
    for (const i of [2, 3]) if (o.has(i)) light(g, sides[i - 2] - 11, 187 + ((t / 200) % 8), 22, 1, 0x89ffff);
  },
);
const workshop = venue(
  'Oficina de tecnologia',
  '#527267',
  row.map((x, i) => wall(x, i % 2 ? 200 : 130, 88, 45)),
  row.map((x, i) => post(x, i % 2 ? 237 : 167, i % 2 ? 'Soldando circuito' : 'Montando computador')),
  (p) => {
    hall(p, '#627477', '#253849');
    for (const x of row) {
      p.frame(x - 42, 12, 84, 51, '#455664');
      for (let i = 0; i < 9; i++) {
        p.r(x - 36 + i * 9, 20, 3, 24, ivory);
        p.r(x - 37 + i * 9, 39, 5, 12, i % 2 ? rose : amber);
      }
    }
    row.forEach((x, i) => {
      const y = i % 2 ? 200 : 130;
      p.block(x - 43, y - 22, 86, 44, '#243246', '#b3b9bb');
      p.frame(x - 38, y - 18, 44, 27, '#26715a');
      for (let k = 0; k < 6; k++) p.r(x - 32 + k * 6, y - 12, 2, 17, amber);
      p.frame(x - 25, y - 13, 13, 14, ink);
      p.frame(x + 14, y - 35, 25, 46, '#3b4e61');
      p.oval(x + 26, y - 23, 8, 8, mint);
      p.oval(x + 26, y - 6, 8, 8, rose);
    });
  },
  (g, t, o) =>
    o.forEach((i) => {
      const x = row[i],
        y = i % 2 ? 200 : 130;
      for (const j of [-23, -6])
        line(g, x + 26, y + j, x + 26 + Math.cos(t / 95) * 7, y + j + Math.sin(t / 95) * 7, 2, 0x253749);
      if (t % 2100 < 400)
        for (let k = 0; k < 5; k++)
          light(g, x - 18 + Math.cos(k * 3 + t / 200) * 9, y - 8 - ((t / 25) % 12), 2, 2, 0xffffb2);
    }),
);
const foodcourt = venue(
  'Praça de alimentação',
  '#c78258',
  [...row.map((x) => wall(x, 103, 90, 43)), ...sides.map((x) => wall(x, 208, 81, 32))],
  [
    ...row.map((x, i) =>
      post(x, 139, ['Pedindo massas', 'Pedindo suco', 'Escolhendo frutas', 'Pedindo sorvete'][i]),
    ),
    ...sides.flatMap((x) => [-20, 20].map((u) => ({ ...post(x + u, 241, 'Lanche'), seated: true }))),
  ],
  (p) => {
    hall(p, '#c29d74', '#6f4141');
    row.forEach((x, i) => {
      const color = [rose, mint, amber, '#b28bea'][i];
      p.frame(x - 44, 5, 88, 77, ink);
      for (let j = 0; j < 11; j++)
        p.block(x - 44 + j * 8, 9, 8, 26, j % 2 ? ivory : color, j % 2 ? ivory : color);
      p.frame(x - 31, 41, 62, 27, '#253f43');
      for (let j = 0; j < 5; j++) p.r(x - 24, 45 + j * 4, 21 + j * 5, 1, ivory);
      p.block(x - 45, 81, 90, 44, color, ivory);
      for (let j = 0; j < 6; j++) {
        p.oval(x - 32 + j * 12, 90, 6, 5, ink);
        p.oval(x - 32 + j * 12, 89, 5, 4, [rose, mint, amber][j % 3]);
      }
    });
    for (const x of sides) {
      bench(p, x, 208);
      for (const d of [-20, 20]) {
        p.block(x + d - 12, 221, 24, 13, '#60373a', '#984f43');
        p.r(x + d - 11, 224, 22, 2, amber);
      }
    }
  },
  (g, t, o, _online, elapsed) =>
    o.forEach((i) => {
      const age = elapsed?.get(i) ?? 0;
      if (i < 4) {
        const x = row[i];
        light(g, x - 16, 109, 32, 3, 0x332438);
        light(g, x - 16, 109, Math.min(32, Math.round(age / 125)), 3, age < 4000 ? 0xffd976 : 0x72fdae);
        if (age > 2300 && age < 4100) {
          light(g, x - 10, 116, 20, 3, 0xebdabb);
          oval(g, x, 115, 12, 5, 0xff8b50);
        }
      } else {
        const x = sides[Math.floor((i - 4) / 2)] + (i % 2 ? 20 : -20);
        light(g, x - 13, 205, 26, 11, 0x6c4035);
        oval(g, x - 2, 210, 16, 9, 0xfff6de);
        if (age < 16200) oval(g, x - 2, 210, 12 - Math.floor(age / 1900), 6, 0xea7848);
        light(g, x + 8, 205, 4, 6, 0xbde6ec);
        if (age < 6500)
          for (let j = 0; j < 3; j++) {
            const v = (age / 180 + j * 4) % 12;
            light(g, x - 5 + j * 3 + Math.sin(v), 205 - v, 1, 2, 0xffffff, 0.5 - v * 0.035);
          }
      }
    }),
);
const aquarium = venue(
  'Aquário',
  '#215b76',
  [wall(250, 109, 452, 57), ...sides.map((x) => wall(x, 228, 90, 31))],
  [
    ...row.map((x) => post(x, 153, 'Observando o cardume')),
    ...sides.map((x) => ({ ...post(x, 255, 'Descanso'), seated: true })),
  ],
  (p) => {
    hall(p, '#306683', '#12263a');
    p.frame(25, 4, 450, 132, '#184a71');
    for (let i = 0; i < 11; i++)
      p.r(26, 5 + i * 11, 448, 11, '#4dffed' + (90 - i * 8).toString(16).padStart(2, '0'));
    for (let x = 30; x < 470; x += 10) {
      p.oval(x, 122, 6, 3 + (x % 7), '#bb9264');
      p.r(x, 107 - (x % 17), 2, 14 + (x % 17), x % 3 ? mint : rose);
    }
    for (const x of sides) bench(p, x, 228);
  },
  (g, t, o, _online, ages) => {
    // A timed feeder releases pellets only when a visitor reaches a panel.
    const feed=[...o].find(i=>i<4&&(ages?.get(i)??0)>2500&&(ages?.get(i)??0)<9500);
    const age=feed===undefined?0:(ages?.get(feed)??0)-2500;
    const pull=feed===undefined?0:Math.sin(Math.PI*age/7000)**2;
    if(feed!==undefined)for(let j=0;j<12;j++){
      const y=(age-j*220)/85
      if(y>0)light(g,row[feed]+Math.sin(j*8+y/11)*9,17+y,2,2,0xffb44b,Math.min(1,(7000-age)/850))
    }
    for (let i = 0; i < 18; i++) {
      const phase = t / (4100 + i * 133) + i * 9;
      const original=250+Math.sin(phase)*195;
      const target=feed===undefined?original:row[feed]+Math.sin(i+phase)*22;
      const blend=i%3===0?pull:0;
      const x=original+(target-original)*blend,
        y = 44 + (i % 5) * 13 + Math.sin(phase * 3) * 8-22*blend;
      const color = [0xffac37, 0x91e8fa, 0xf86990][i % 3];
      oval(g, x, y, 15, 7, color);
      const drift=195*Math.cos(phase)/(4100+i*133)*(1-blend)+(i%3===0?(target-original)*Math.PI/7000*Math.sin(2*Math.PI*age/7000):0);
      const d = drift>0 ? 1 : -1;
      light(g, x - d * 10, y - 3, 4, 7, color);
      light(g, x + 3 * d, y - 1, 2, 2, 0x182546);
      light(g, 42 + i * 24, 108 - ((t / 69 + i * 31) % 95), 2, 2, 0xb4faff, 0.65);
    }
    o.forEach((i) => {
      if (i < 4) light(g, row[i] - 19, 135, 38, 9, 0x85ffef, 0.2);
    });
  },
);
const fair = venue(
  'Parque de diversões',
  '#585184',
  [wall(163, 110, 171, 62), wall(389, 126, 121, 84), ...sides.map((x) => wall(x, 228, 83, 36))],
  [
    post(142, 160, 'Na roda-gigante'),
    post(387, 182, 'No carrossel'),
    ...sides.map((x) => post(x, 261, 'Comprando bilhete')),
  ],
  (p) => {
    p.floor('#a58e80', 20, 20);
    p.skyline('#6d83b0', '#ffbb72');
    for (const x of sides) {
      p.block(x - 40, 211, 80, 34, '#a7395d', ivory);
      for (let j = 0; j < 10; j++) p.block(x - 40 + j * 8, 185, 8, 26, j % 2 ? mint : amber, ivory);
    }
    p.oval(389, 145, 58, 22, ink);
    p.oval(389, 141, 57, 20, amber);
    for (let j = 0; j < 46; j++) p.r(388 - j, 48 + j, j * 2 + 2, 1, j % 9 ? rose : amber);
    p.r(386, 94, 6, 49, ink);
  },
  (g, t, o) => {
    for (const d of [-1, 1]) line(g, 163, 72, 163 + d * 38, 133, 4, 0x332855);
    g.lineStyle(4, 0xffda8e).strokeCircle(326, 144, 114);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6 + t / 12800;
      const x = 163 + Math.sin(a) * 57,
        y = 72 + Math.cos(a) * 57;
      line(g, 163, 72, x, y, 1, 0xffeaad);
      light(g, x - 7, y, 14, 9, i % 2 ? 0xf9637d : 0x41dcde);
      light(g, x - 5, y + 2, 10, 3, 0xfffde6);
      if (i % 2) continue;
      const xx = 389 + Math.sin(a * 2 + t / 2500) * 40;
      line(g, xx, 95, xx, 139, 1, 0xffe295);
      oval(g, xx, 124 + Math.sin(a * 6) * 7, 14, 7, 0xffebc4);
    }
    o.forEach((i) => {
      if (i > 1) light(g, sides[i - 2] - 5, 236, 10, 4, 0xffe6a9);
    });
  },
);
const courts = venue(
  'Centro esportivo',
  '#4c7a75',
  [wall(250, 171, 22, 138), wall(67, 162, 15, 92), wall(434, 162, 15, 92)],
  [
    post(155, 155, 'Treino de arremesso'),
    post(346, 155, 'Treino de arremesso'),
    post(146, 225, 'Jogando tênis'),
    post(354, 225, 'Jogando tênis'),
  ],
  (p) => {
    hall(p, '#995e47', '#266269');
    p.frame(44, 88, 412, 181, ivory);
    p.r(48, 92, 404, 173, '#388278');
    p.r(247, 91, 5, 174, ivory);
    for (const x of [65, 430]) {
      p.frame(x - 14, 119, 30, 68, ivory);
      p.oval(x, 153, 11, 10, rose);
      p.oval(x, 153, 8, 7, ink);
    }
    for (const x of [90, 378]) for (let y = 14; y < 70; y += 11) p.block(x, y, 39, 9, ink, amber);
  },
  (g, t, o) => {
    o.forEach((i) => {
      const a = (t / 2000) % 1,
        b = Math.sin(a * Math.PI);
      if (i < 2) oval(g, i === 0 ? 155 - a * 90 : 346 + a * 84, 141 - b * 40, 9, 9, 0xff922d);
      else if (i === 2 || !o.has(2))
        oval(g, 250 + Math.cos(t / 680) * 104, 211 - Math.abs(Math.sin(t / 680)) * 25, 6, 6, 0xdfff4c);
      light(g, 220 + i * 16, 42, 10, 5, 0xffdf63);
    });
  },
);
const railway = venue(
  'Estação ferroviária',
  '#55576a',
  [wall(250, 100, 500, 40), ...sides.map((x) => wall(x, 207, 90, 34))],
  [
    ...row.map((x) => post(x, 142, 'Embarcando no trem')),
    ...sides.map((x) => ({ ...post(x, 239, 'Esperando trem'), seated: true })),
  ],
  (p) => {
    hall(p, '#85888d', '#243449');
    p.r(0, 56, 500, 55, ink);
    for (let x = 0; x < 500; x += 10) p.r(x, 57, 5, 52, '#423e42');
    for (const y of [73, 101]) p.r(0, y, 500, 3, ivory);
    p.r(0, 123, 500, 4, amber);
    for (const x of sides) bench(p, x, 207);
  },
  (g, t, o) => {
    const sec = (t / 1000) % 24;
    const cx = sec < 7 ? -11 * (7 - sec) ** 2 : sec > 17 ? 11 * (sec - 17) ** 2 : 0;
    const open = Math.max(0, Math.min(1, sec - 7, 17 - sec));
    for (let i = 0; i < 4; i++) {
      const x = cx + row[i];
      light(g, x - 56, 29, 112, 67, 0xdeebf0);
      light(g, x - 56, 71, 112, 12, 0x33abba);
      for (const d of [-1, 1]) light(g, x + d * 35 - 12, 41, 24, 22, 0x304862);
      light(g, x - 12, 40, 24, 56, 0x21314a);
      for (const d of [-1, 1]) light(g, x - 6 + d * (6 + 9 * open), 40, 11, 53, 0x718798);
      if (o.has(i) && open) light(g, x - 9, 95, 18, 24, 0xffdd9c, 0.37);
    }
  },
);
const auditorium = venue(
  'Auditório',
  '#72384b',
  [wall(250, 104, 361, 43), ...row.flatMap((x) => [173, 227].map((y) => wall(x, y, 76, 24)))],
  [
    post(250, 142, 'Apresentando projeto'),
    ...row.flatMap((x) => [195, 249].map((y) => ({ ...post(x, y, 'Assistindo palestra'), seated: true }))),
  ],
  (p) => {
    hall(p, '#58334a', '#7a2f4a');
    p.frame(130, 3, 240, 79, ivory);
    p.block(70, 82, 360, 43, '#855044', '#bd8060');
    p.block(237, 97, 26, 26, ink, '#734759');
    p.r(242, 90, 2, 12, ink);
    for (const x of row)
      for (const y of [173, 227])
        for (const dx of [-24, 0, 24]) p.block(x + dx - 11, y - 14, 22, 26, '#8d2c4a', rose);
  },
  (g, t, o) => {
    const phase = Math.floor(t / 7000) % 3;
    for (let j = 0; j < 10; j++) {
      const h = 9 + ((j * 19 + phase * 13) % 43);
      light(g, 152 + j * 19, 71 - h, 14, h, j % 3 ? 0x329f93 : 0x483673);
    }
    if (o.has(0)) oval(g, 250 + Math.sin(t / 930) * 91, 43 + Math.sin(t / 600) * 21, 4, 4, 0xff3741);
  },
);
function lobby(medical: boolean) {
  return venue(
    medical ? 'Hospital' : 'Hotel',
    '#867b87',
    [wall(250, 111, 162, 49), ...sides.map((x) => wall(x, 203, 98, 60))],
    [
      post(213, 149, medical ? 'Recebendo orientação' : 'Fazendo check-in'),
      post(286, 149, medical ? 'Agendando consulta' : 'Retirando chave'),
      ...sides.map((x) => post(x, 248, medical ? 'Conferindo monitor' : 'Recolhendo bagagem')),
    ],
    (p) => {
      hall(p, medical ? '#aabbb6' : '#98654d', medical ? '#327d83' : '#62405b');
      p.frame(172, 6, 156, 65, medical ? '#c0e4dd' : ink);
      if (medical) {
        p.r(242, 12, 16, 52, rose);
        p.r(224, 30, 52, 16, rose);
      } else
        for (let j = 0; j < 5; j++) {
          p.oval(195 + j * 27, 33, 7, 7, amber);
          p.r(193 + j * 27, 36, 4, 14, amber);
        }
      p.block(169, 87, 162, 49, medical ? '#2d8995' : '#784748', ivory);
      for (const x of [213, 286]) p.monitor(x, 103, mint);
      for (const x of sides) {
        pot(p, x, 109);
        p.block(x - 43, 174, 86, 55, medical ? '#6c93a2' : '#38263e', medical ? ivory : amber);
        if (medical) {
          p.frame(x - 35, 178, 31, 14, ivory);
          p.frame(x + 3, 158, 37, 23, ink);
          p.r(x - 40, 200, 80, 17, mint);
        } else
          for (const d of [-22, 22]) {
            p.frame(x + d - 9, 176, 18, 16, ink);
            p.block(x + d - 17, 186, 34, 31, d < 0 ? rose : mint, ivory);
          }
      }
    },
    (g, t, o) => {
      if (medical) for (const x of sides) pulse(g, t, x + 6, 169, 0x67ffaf);
      o.forEach((i) =>
        light(
          g,
          i < 2 ? 209 + i * 73 : sides[i - 2] - 5,
          i < 2 ? 118 : 224,
          11,
          3,
          Math.sin(t / 470) > 0 ? 0xffcf32 : 0xfffabc,
        ),
      );
    },
  );
}
export const campus14 = {
  photo,
  workshop,
  foodcourt,
  aquarium,
  fair,
  courts,
  railway,
  auditorium,
  hotel: lobby(false),
  hospital: lobby(true),
};
export const campus14Keys = Object.keys(campus14);
