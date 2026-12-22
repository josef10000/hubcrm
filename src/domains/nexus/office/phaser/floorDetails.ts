import type Phaser from 'phaser';

// Paint once into the floor canvas. These are inlays, upholstery and light,
// never solid furniture. Coordinates use the same half-scale grid as the kits.
export function floorDetails(c: CanvasRenderingContext2D, key: string) {
  c.save();
  c.scale(2, 2);
  const r = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const gold = '#ffd68e',
    wood = '#784234',
    ink = '#22243d',
    mint = '#74d8c9';
  function stud(x: number, y: number, tint = gold) {
    r(x - 4, y - 2, 8, 5, tint + '22');
    r(x - 2, y - 1, 4, 3, ink);
    r(x - 1, y, 2, 1, tint);
  }
  function rug(x: number, y: number, w: number, h: number, color: string) {
    r(x, y, w, h, '#271f3344');
    r(x + 1, y + 1, w - 2, h - 2, color);
    for (const a of [y + 3, y + h - 5]) {
      r(x + 4, a, w - 8, 1, '#ffe4ac99');
      for (let i = x + 6; i < x + w - 5; i += 5) r(i, a + 1, 2, 1, '#ffe4ac77');
    }
    for (const a of [x + 4, x + w - 5]) r(a, y + 4, 1, h - 8, '#ffe4ac88');
  }
  function pedal(x: number, y: number) {
    r(x - 9, y - 3, 18, 8, ink);
    for (const dx of [-6, 0, 5]) {
      r(x + dx, y - 2, 3, 5, dx === 0 ? '#cd6953' : '#659cac');
      r(x + dx, y + 1, 3, 1, gold);
    }
  }
  switch (key) {
    case 'courts':
      for (const x of [106, 394, 250])
        for (let i = 0; i < 96; i++) {
          const a = (i * Math.PI) / 48;
          r(x + Math.cos(a) * 26, 153 + Math.sin(a) * 23, 2, 1, '#fceaca98');
        }
      for (const y of [187, 249]) r(86, y, 328, 1, '#ffeddeab');
      for (const x of [86, 414]) r(x, 187, 1, 63, '#ffeddeab');
      for (let y = 191; y < 250; y += 5) r(246, y, 9, 2, '#f4e9d6');
      break;
    case 'hotel':
      rug(191, 163, 118, 98, '#7d394f');
      for (let i = 0; i < 9; i++)
        for (const d of [-1, 1]) for (const u of [-1, 1]) r(249 + d * i * 3, 211 + u * (8 - i) * 2, 3, 2, gold);
      break;
    case 'hospital':
      for (const x of [202, 298]) for (let y = 158; y < 211; y += 5) r(x, y, 3, 4, '#36929c');
      for (let i = 0; i < 6; i++) for (const d of [-1, 1]) r(250 + d * i * 2, 245 + i, 3, 2, '#edf9ed');
      break;
    case 'auditorium':
      for (const x of [136, 250, 365]) for (let y = 161; y < 284; y += 15) stud(x, y);
      for (let x = 80; x <= 422; x += 22) r(x, 121, 15, 1, '#ffcf85');
      break;
    case 'railway':
      for (let x = 0; x < 500; x += 8) for (const y of [128, 132]) r(x, y, 3, 2, gold);
      for (const x of [76, 192, 308, 424])
        for (let i = 0; i < 6; i++) for (const d of [-1, 1]) r(x + d * i, 152 + i, 2, 2, '#fff7d1');
      break;
    case 'workshop':
      for (const x of [76, 192, 308, 424])
        for (let j = 0; j < 12; j++)
          r(x - 35 + j * 6, [76, 308].includes(x) ? 155 : 225, 4, 2, j % 2 ? ink : gold);
      break;
    case 'aquarium':
      for (let i = 0; i < 85; i++) {
        const x = 31 + ((i * 67) % 430);
        r(x, 140 + ((i * 11) % 41), 3 + (i % 7), 1, '#99ffff38');
      }
      break;
    case 'photo':
      for (const x of [164, 336])
        for (const y of [104, 177]) {
          r(x - (x > 250 ? 10 : 0), y, 11, 2, gold);
          r(x, y - (y > 110 ? 10 : 0), 2, 12, gold);
        }
      break;
    case 'foodcourt':
      for (const x of [76, 192, 308, 424]) for (let j = -2; j <= 2; j++) r(x + j * 6, 146, 4, 2, '#f8d4ac');
      for (const x of [92, 408]) {
        r(x - 3, 196, 7, 10, ink);
        r(x - 2, 197, 5, 6, '#f4a642');
        r(x - 3, 191, 7, 5, mint);
      }
      break;
    case 'fair':
      for (let i = 0; i < 22; i++) {
        const x = 166 + 8 * i;
        r(x, 180 + Math.round(Math.sin(i * 0.36) * 8), 3, 3, i % 2 ? gold : mint);
      }
      break;
    case 'library':
      rug(207, 198, 86, 72, '#844537');
      rug(217, 212, 66, 44, '#364e54');
      for (let i = -8; i <= 8; i++) r(250 + i, 234 - 8 + Math.abs(i), 1, 17 - 2 * Math.abs(i), '#e6bc7944');
      break;
    case 'studio':
      for (const x of [205, 295]) {
        rug(x - 30, 208, 60, 54, '#373552');
        pedal(x + 18, 247);
      }
      break;
    case 'spa':
      for (const x of [95, 325]) {
        rug(x - 18, 126, 36, 13, '#4c8789');
        for (let i = -14; i <= 14; i += 4) r(x + i, 130, 2, 5, '#b4e0cd');
        r(x + 30, 138, 19, 3, '#53717b');
        for (let i = 0; i < 6; i++) r(x + 31 + i * 3, 139, 1, 1, ink);
      }
      break;
    case 'terrace':
      for (const x of [85, 415])
        for (let i = -52; i <= 52; i++) {
          const y = 196 - (i * i) / 240;
          r(x + i, y, 1, 1, ink);
          if (i % 13 === 0) {
            r(x + i, y, 1, 4, ink);
            stud(x + i, y + 4);
            r(x + i - 1, y + 4, 3, 3, gold);
          }
        }
      break;
    case 'garden':
      for (const x of [95, 250, 405])
        for (const side of [-1, 1])
          for (let i = 0; i < 9; i++) {
            const a = x + side * (55 + (i % 3) * 3),
              b = 100 + i * 4;
            r(a, b, 2, 4, '#476039');
            r(a - 1, b, 4, 2, i % 2 ? gold : '#f6a492');
          }
      break;
    case 'pool':
      for (const y of [71, 187])
        for (let i = 0; i < 21; i++) r(76 + i * 11, y, 8, 2, i % 2 ? '#3799ab' : '#b9eddf');
      for (const x of [145, 290]) for (const y of [81, 119, 158]) r(x, y, 3, 19, '#ffffff44');
      break;
    case 'bowling':
      for (const x of [96, 198, 300, 402])
        for (let i = -3; i <= 3; i++) {
          const y = 186 + Math.abs(i) * 3;
          r(x + i * 7, y, 1, 2, wood);
          r(x + i * 7 - 1, y + 2, 3, 1, wood);
          stud(x + i * 7, 222);
        }
      break;
    case 'music':
      for (const x of [120, 378, 252]) {
        const y = x === 252 ? 200 : 159;
        pedal(x + 13, y);
        for (let i = 0; i < 26; i++) r(x + 22 + Math.sin(i / 4) * 4, y - i, 2, 1, '#291e33');
      }
      break;
    case 'sport':
      for (const x of [34, 377])
        for (let i = 0; i < 5; i++) {
          const a = x + i * 20;
          r(a, 264, 10, 2, '#93cedc');
          r(a + 2, 266, 6, 2, ink);
          stud(a + 5, 263);
        }
      break;
    case 'pets':
    case 'petpark':
      for (const x of [90, 410]) {
        const y = key === 'pets' ? 235 : 228;
        r(x - 8, y, 16, 5, ink);
        r(x - 7, y - 2, 14, 5, '#ce6054');
        r(x - 5, y - 2, 10, 3, mint);
        r(x - 4, y - 2, 5, 1, '#ddfaff');
      }
      break;
    case 'observatory':
    case 'lookout':
      for (const x of key === 'lookout' ? [92, 194, 306, 408] : [115, 250, 385])
        for (let i = 0; i < 13; i++) {
          const t = (i * Math.PI) / 12;
          r(x + Math.cos(t) * 28, 166 + Math.sin(t) * 10, 1, i % 3 ? 2 : 4, gold);
        }
      break;
    case 'parking':
    case 'garage':
      for (const x of [75, 425]) for (let y = 130; y <= 180; y += 10) stud(x, y, mint);
      break;
    case 'cinema':
    case 'openCinema':
      for (const x of key === 'cinema' ? [237, 263, 44, 456] : [147, 353])
        for (let y = 134; y <= 284; y += 15) stud(x, y);
      break;
    case 'lake':
      for (const x of [174, 248, 322])
        for (const y of [135, 171]) {
          r(x - 2, y, 4, 3, wood);
          r(x - 1, y, 2, 1, gold);
        }
      break;
    case 'zen':
      for (const x of [220, 280]) for (let y = 84; y < 174; y += 21) stud(x, y);
      break;
    case 'beach':
      for (const x of [71, 428]) {
        rug(x - 12, 228, 24, 29, '#df7358');
        for (let i = 0; i < 4; i++) r(x - 7, 235 + 4 * i, 14, 2, '#ffe1ad');
      }
      break;
    case 'metro':
      for (let x = 0; x < 500; x += 5) {
        r(x, 158, 4, 3, '#d6a54c');
        r(x + 1, 158, 2, 1, '#ffdf84');
      }
      break;
    case 'track':
      for (let y = 246; y < 282; y += 3)
        for (let x = 0; x < 3; x++) r(302 + x * 3, y, 3, 3, (y / 3 + x) % 2 ? ink : '#fff0db');
      break;
    case 'trucks':
    case 'market':
    case 'plaza':
    case 'cafe':
      for (const x of key === 'trucks'
        ? [66, 233, 400]
        : key === 'market'
          ? [90, 250, 420]
          : key === 'plaza'
            ? [400]
            : [225, 271, 338]) {
        const y = key === 'trucks' ? 142 : key === 'cafe' ? 150 : 157;
        for (let i = -12; i < 14; i += 6) r(x + i, y, 4, 2, '#fff0b795');
      }
      break;
  }
  c.restore();
}

// Small personal tools follow the hands only while the station is occupied.
export function stationGesture(g: Phaser.GameObjects.Graphics, label: string, x: number, y: number, t: number) {
  const r = (dx: number, dy: number, w: number, h: number, c: number) =>
    g.fillStyle(c).fillRect(Math.round(x + dx), Math.round(y + dy), w, h);
  const lift = Math.sin(t / 280) * 2;
  if (label === 'Soldando circuito') {
    r(5, -19 + lift, 9, 3, 0x19243a);
    r(12, -21 + lift, 5, 2, 0x89dbe8);
    if (t % 1750 > 1220)
      for (let j = 0; j < 4; j++) r(14 + Math.sin(t / 72 + j) * 6, -24 + j * 2 + lift, 2, 2, 0xffd05a);
  } else if (label === 'Retirando chave' && t > 2400) {
    r(6, -19 + lift, 8, 6, 0xffdd93);
    r(6, -17 + lift, 8, 1, 0x4e5159);
  } else if (label === 'Apresentando projeto') {
    r(6, -21 + lift, 4, 8, 0x1e1833);
    r(7, -22 + lift, 2, 2, 0xff5f72);
  } else if (label === 'Pintando' || label === 'Misturando tintas') {
    r(6 + lift, -27, 2, 10, 0xffcb73);
    r(5 + lift, -30, 4, 4, 0xd95c69);
  } else if (label === 'Lanche' && t > 800 && t % 3300 < 1300) {
    const bite = Math.sin(((t % 3300) / 1300) * Math.PI);
    r(10 - bite * 6, -15 - bite * 9, 2, 8, 0xadb9c9);
    r(9 - bite * 6, -18 - bite * 9, 4, 3, 0xf8bc52);
  } else if (label === 'Na galeria') {
    r(6, -24, 9, 12, 0x302740);
    r(7, -23, 7, 9, 0xffe3af);
    for (let i = 0; i < 3; i++) r(8, -22 + i * 2, 5, 1, 0x8f5636);
    if (t > 0 && t % 7000 > 4900 && t % 7000 < 5100) r(9, -27, 3, 3, 0xfffacf);
  } else if (/rack|Diagnóstico|Monitoramento/.test(label)) {
    r(5, -23, 11, 15, 0x20273c);
    r(6, -22, 9, 10, 0x347788);
    for (let i = 0; i < 3; i++) r(7, -20 + i * 3, 3 + Math.round(2 * Math.sin(t / 300 + i)), 1, 0x81ffcf);
    r(9, -11, 3, 1, 0xffd174);
  } else if (/Teclado|Sintetizador/.test(label)) {
    for (const d of [-1, 1]) {
      r(d * 7, -21 + lift * d, 4, 3, 0xffdcab);
      r(d * 7, -23 + lift * d, 4, 1, 0x84ecd6);
    }
  } else if (/Alimentando|Cuidando do cão|Carinho/.test(label) && (t > 6500 || label === 'Carinho')) {
    r(-3 + lift * 2, -19, 6, 4, 0xffdcab);
    r(-4, -34 + lift, 3, 3, 0xff7792);
    r(0, -34 + lift, 3, 3, 0xff7792);
    r(-2, -32 + lift, 4, 3, 0xff7792);
  } else if (/Alimentando|Adestramento|Cuidando do cão/.test(label)) {
    r(6, -16, 7, 9, 0xb26c43);
    r(6, -14, 7, 3, 0xffd17c);
    for (let i = 0; i < 3; i++) {
      const f = (t / 1200 + i / 3) % 1;
      r(10 + f * 12, -16 - 8 * Math.sin(f * Math.PI) + 14 * f, 2, 2, 0xe7b067);
    }
  } else if (/Sorvete/i.test(label) && t > 1200) {
    r(7, -18 + lift, 4, 7, 0xf1b363);
    r(5, -22 + lift, 8, 6, 0xff99a1);
    r(7, -25 + lift, 5, 4, 0xffefd9);
  } else if (/Telescópio|Observando estrelas|Explorando a Lua|Observando planetas/.test(label)) {
    r(6, -29, 9, 4, 0x223149);
    r(13, -30, 3, 6, 0x81bccd);
    r(10, -25, 4, 2, 0xefbc91);
  }
}
