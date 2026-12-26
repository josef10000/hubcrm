import type { Landmark } from '../cityChronicle';
type Pen = CanvasRenderingContext2D;
const ink = '#1e3148',
  light = '#ffde88';
function block(c: Pen, x: number, y: number, w: number, h: number, color: string, night: number) {
  c.save();
  c.translate(x, y);
  c.fillStyle = '#10234070';
  c.beginPath();
  c.ellipse(0, 0, w * 1.2, w * 0.42, 0, 0, Math.PI * 2);
  c.fill();
  for (const side of [-1, 1]) {
    c.save();
    c.transform(side, -0.51, 0, 1, 0, 0);
    c.fillStyle = color;
    c.fillRect(0, -h, w, h);
    c.fillStyle = side === 1 ? '#13244c66' : '#ffe29518';
    c.fillRect(0, -h, w, h);
    for (let row = 5; row < h - 3; row += 7) {
      c.fillStyle = ink;
      c.fillRect(2, -row - 3, w - 4, 4);
      c.fillStyle = night > 0.38 ? light : '#9dd7dd';
      for (let col = 3; col < w - 3; col += 5) c.fillRect(col, -row - 3, 3, 3);
    }
    c.restore();
  }
  c.fillStyle = '#d3dbc3';
  c.beginPath();
  c.moveTo(0, -h);
  c.lineTo(w, -h - w * 0.51);
  c.lineTo(0, -h - w);
  c.lineTo(-w, -h - w * 0.51);
  c.fill();
  c.restore();
}
function kiosk(c: Pen, x: number, y: number, color: string) {
  c.save();
  c.translate(x, y);
  c.transform(1, 0.51, 0, 1, 0, 0);
  c.fillStyle = ink;
  c.fillRect(-12, -15, 24, 16);
  c.fillStyle = light;
  c.fillRect(-10, -12, 20, 9);
  c.fillStyle = '#9b6048';
  c.fillRect(-11, -6, 22, 6);
  for (let i = 0; i < 7; i++) {
    c.fillStyle = i % 2 ? '#fff0cb' : color;
    c.fillRect(i * 4 - 14, -18, 4, 7);
  }
  c.restore();
}
export function landmarkArt(c: Pen, seed: number, flags: Landmark[], night: number, t: number) {
  if (seed === 39 && flags.includes('store')) kiosk(c, -29, 24, '#ce525b');
  if (seed === 43 && flags.includes('arcade')) {
    for (let i = 0; i < 3; i++) kiosk(c, -40 + 21 * i, 15 + 11 * i, ['#d86855', '#279e9e', '#b05a99'][i]);
  }
  if (seed === 46 && flags.includes('district')) {
    block(c, 27, 25, 16, 28, '#db7769', night);
    block(c, 9, 34, 11, 17, '#5abfaf', night);
  }
  if (seed === 67 && flags.includes('tower')) block(c, -32, 20, 17, 56, '#397d9c', night);
  if (seed === 40 && flags.includes('wing')) block(c, 38, 20, 15, 29, '#40adac', night);
  if (seed === 77 && flags.includes('port')) {
    block(c, 0, 9, 25, 19, '#cc8356', night);
    c.fillStyle = ink;
    c.fillRect(-18, -55, 3, 28);
    c.fillRect(-22, -54, 48, 3);
    c.fillRect(18, -52, 1, 24);
    c.fillStyle = light;
    c.fillRect(-16, -55, 2, 27);
    c.fillRect(-21, -54, 47, 1);
    c.fillStyle = '#db5949';
    c.fillRect(9, -29, 20, 10);
  }
  if (seed === 31 && flags.includes('festival')) {
    for (let n = -5; n <= 5; n++) {
      const y = -23 - Math.abs(n * 2);
      c.fillStyle = ink;
      c.fillRect(n * 7, y, 8, 1);
      c.fillStyle = ['#f58464', light, '#41dab4'][(n + 6) % 3];
      c.fillRect(n * 7, y, 5, 5);
    }
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i % 2 ? light : '#f77983';
      c.fillRect(-33 + ((i * 31) % 67), ((t * 9 + i * 11) % 38) - 44, 2, 3);
    }
  }
}

export function lunchQueue(c: Pen, t: number, seed: number) {
  const phase = (t / 5 + seed) % 1;
  for (let i = 0; i < 4; i++) {
    const d = i - Math.min(1, phase * 3);
    if (d < 0) continue;
    const x = Math.round(7 + d * 12),
      y = Math.round(37 - d * 6);
    c.save();
    c.globalAlpha = Math.min(1, d * 2, (3 - d) * 2);
    c.fillStyle = ink;
    c.fillRect(x - 2, y - 5, 4, 6);
    c.fillStyle = ['#60bbbf', '#f88a61', light, '#779ed5'][(i + Math.floor(t / 5)) % 4];
    c.fillRect(x - 3, y - 8, 6, 5);
    c.fillStyle = '#ecb480';
    c.fillRect(x - 2, y - 12, 4, 4);
    c.fillStyle = ink;
    c.fillRect(x - 2, y - 13, 5, 2);
    c.restore();
  }
}
