import { lots } from './layout';
type Pen = CanvasRenderingContext2D;
export function shore(c: Pen, dark: boolean, hour: number) {
  const fill = (x: number, y: number, a: number, b: number, col: string) => {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
    c.fill();
  };
  // A continuous contour follows the inhabited blocks. Exposed banks grow rocks and reeds.
  const bank = lots.filter((p) => p.kind !== 'water');
  for (const [radius, dy, col] of [
    [132, 8, dark ? '#12395b' : '#45b6bc'],
    [120, 9, dark ? '#22607b' : '#8edcd2'],
    [116, 8, '#273b4a'],
    [115, 3, dark ? '#54627a' : '#d3b582'],
    [111, 0, dark ? '#284854' : '#8aaa53'],
    [98, 0, dark ? '#1b3141' : '#589359'],
  ] as const) {
    for (const { x, y, seed } of bank) {
      fill(x, y + dy, radius, radius * 0.53, col);
      if (radius < 100) continue;
      for (let i = 0; i < 17; i++) {
        const angle = i * 2.4 + seed;
        const w = 9 + ((seed * 23 + i * 13) % 21);
        fill(
          x + Math.cos(angle) * (radius - 16),
          y + dy + Math.sin(angle) * (radius - 16) * 0.52,
          w,
          w * 0.56,
          col,
        );
      }
    }
  }
  for (const { x, y, seed } of bank) {
    for (let i = 0; i < 14; i++) {
      const u = x + Math.cos(i * 2.4 + seed) * 106,
        v = y + Math.sin(i * 2.4 + seed) * 55;
      if (bank.some((l) => Math.hypot(u - l.x, (v - l.y) * 2) < 101)) continue;
      if (i % 3 === 0) {
        fill(u, v, 7, 3, '#2f454b');
        fill(u, v - 2, 6, 3, dark ? '#647583' : '#989f93');
      } else {
        const h = 8 + ((seed + i) % 17);
        c.fillStyle = '#614639';
        c.fillRect(u, v - h / 2, 2, h / 2);
        for (let j = 0; j < 3; j++)
          fill(
            u,
            v - h * 0.45 - j * h * 0.29,
            8 - j * 2,
            5,
            dark ? '#153f42' : ['#185643', '#33804b', '#86b553'][j],
          );
      }
    }
  }
  // Banks, overpasses and a riverside path follow one connected canal.
  const water = dark ? '#0e4158' : '#2797ae';
  const road = dark ? '#1b2d44' : '#48525d';
  for (const { x, y } of bank) {
    c.lineJoin = 'round';
    c.strokeStyle = road;
    c.lineWidth = 24;
    c.beginPath();
    c.moveTo(x - 90, y);
    c.lineTo(x, y - 46);
    c.lineTo(x + 90, y);
    c.lineTo(x, y + 46);
    c.closePath();
    c.stroke();
    c.fillStyle = road;
    c.fill();
  }
  c.save();
  c.translate(-250, -127.5);
  c.transform(-1, 0.51, 1, 0.51, 0, 0);
  for (const [w, color] of [
    [23, '#a49277'],
    [18, '#1f5267'],
    [15, water],
  ] as const) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(-461, 0);
    for (let x = -460; x <= 450; x += 5) c.lineTo(x, Math.sin(x / 37) * 2);
    c.stroke();
  }
  c.fillStyle = '#abf8ff6e';
  for (let i = 0; i < 88; i++) c.fillRect(i * 10 - 443, ((i * 7) % 11) - 5, 3 + (i % 5), 1);
  for (let j = -350; j <= 350; j += 100) {
    c.fillStyle = '#192838';
    c.fillRect(j - 13, -15, 26, 34);
    c.fillStyle = road;
    c.fillRect(j - 11, -16, 22, 32);
    c.fillStyle = '#dcc29b';
    for (const d of [-13, 11]) c.fillRect(j + d, -16, 2, 32);
  }
  c.restore();
  for (const { x, y, seed, kind } of bank) {
    if (kind === 'river') continue;
    const r = seed % 4 === 0 ? 78 : 81;
    for (const [w, col] of [
      [r, dark ? '#536980' : '#e7dcc5'],
      [r - 5, dark ? '#32455c' : '#b1ac9e'],
    ] as const) {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(x - w, y);
      c.lineTo(x, y - 0.51 * w);
      c.lineTo(x + w, y);
      c.lineTo(x, y + 0.51 * w);
      c.fill();
    }
    for (const d of [-1, 1]) {
      if (seed >= 9 && seed < 18 && d === 1) continue;
      c.save();
      c.translate(x + d * 50, y + 25.5);
      c.transform(d, -0.51, 1, 0.51, 0, 0);
      c.fillStyle = '#fff0c692';
      for (let u = -23; u <= 24; u += 16) c.fillRect(u, -1, 7, 1);
      c.fillStyle = '#f8f4ea9c';
      for (let u = 32; u < 40; u += 2) c.fillRect(u, -7, 1, 14);
      if (seed % 7 === 0) {
        c.fillStyle = '#48bca8';
        c.fillRect(-30, 7, 60, 2);
      }
      c.restore();
    }
    c.fillStyle = '#121a3638';
    c.beginPath();
    c.moveTo(x - 54, y);
    c.lineTo(x + (hour < 12 ? -85 : 85), y - 32 - (seed % 8));
    c.lineTo(x + 45, y - 4);
    c.fill();
  }
  for (const [x, y] of [
    [0, 51],
    [200, 51],
    [-200, 51],
  ]) {
    fill(x, y, 28, 15, road);
    fill(x, y, 15, 8, '#dec091');
    fill(x, y, 12, 6, dark ? '#205450' : '#70a658');
    fill(x, y - 4, 6, 4, '#3e8065');
    fill(x, y - 7, 4, 3, dark ? '#226956' : '#93bc52');
  }
}

export function river(c: Pen, night: number) {
  c.save();
  c.translate(200, 102);
  c.transform(-1, 0.51, 1, 0.51, 0, 0);
  const dark = night > 0.5;
  const center = (s: number) => Math.sin(s / 64) * 12 + Math.cos(s / 26) * 4;
  for (const [width, color] of [
    [82, dark ? '#193844' : '#54945e'],
    [60, dark ? '#354755' : '#d3be91'],
    [53, dark ? '#0e445a' : '#229dba'],
    [38, dark ? '#155072' : '#30afc4'],
  ] as const) {
    c.beginPath();
    c.moveTo(-462, center(-462));
    for (let u = -461; u < 418; u += 4) c.lineTo(u, center(u));
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  for (let i = 1; i < 158; i++) {
    const s = i * 5.5 - 455;
    c.fillStyle = '#d3fffc70';
    c.fillRect(s, center(s) + Math.sin(i * 4) * 21, 3 + (i % 6), 1);
    if (i % 2 === 0) {
      c.fillStyle = dark ? '#327668' : '#86b852';
      c.fillRect(s, center(s) + (i % 4 ? -35 : 31), 4 + (i % 6), 5);
    }
  }
  for (let u = -350; u <= 350; u += 100) {
    c.fillStyle = '#122c4299';
    c.fillRect(u - 14, -50, 32, 98);
    c.fillStyle = dark ? '#152839' : '#515964';
    c.fillRect(u - 11, -51, 22, 102);
    c.fillStyle = '#f9d495';
    for (let v = -40; v < 44; v += 12) c.fillRect(u, v, 1, 6);
    for (const edge of [u - 14, u + 11]) {
      c.fillStyle = dark ? '#59758a' : '#e2ded0';
      c.fillRect(edge, -46, 3, 92);
      for (const v of [-32, 28]) {
        c.fillStyle = '#2f3b48';
        c.fillRect(edge, v, 4, 4);
        c.fillStyle = '#ffd984';
        c.fillRect(edge, v - 1, 3, 3);
      }
    }
  }
  c.restore();
}
