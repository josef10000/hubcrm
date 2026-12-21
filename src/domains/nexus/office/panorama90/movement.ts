import { lots } from './layout';
type Pen = CanvasRenderingContext2D;
const colors = ['#ee6051', '#ffd24c', '#83c8eb', '#f2efe4', '#37bbb0', '#de7852', '#485477'];
const land = lots.filter((l) => l.kind !== 'water');
export function movement(
  c: Pen,
  t: number,
  night: number,
  hour: number,
  rain: boolean,
  volume: number,
  delivery: boolean,
  working: number,
) {
  const layers: { y: number; draw: () => void }[] = [];
  const r = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
  function at(i: number, j: number, swap: boolean, draw: () => void) {
    const x = Math.round((i - j) * 100) * (swap ? -1 : 1),
      y = Math.round((i + j) * 51);
    if (!land.some((l) => Math.abs(x - l.x) + Math.abs(y - l.y) * 1.96 < 102)) return;
    if (Math.abs((swap ? j : i) - 2) < 0.37 && Math.abs((swap ? i : j) % 1) < 0.36) return;
    if (Math.abs((swap ? j : i) + 2.5) < 0.13 && Math.abs((swap ? i : j) % 1) < 0.38) return;
    layers.push({
      y,
      draw: () => {
        c.save();
        c.translate(x, y);
        draw();
        c.restore();
      },
    });
  }
  const quiet = hour < 6 || hour >= 23;
  for (let k = 0; k < 20; k++) {
    if (k % 10 === 0 || k % 10 === 9) continue;
    const road = (k % 10) - 4.5,
      swap = k >= 10;
    if (swap && road === -2.5) continue;
    const cycle = t + (swap ? 6 : 0);
    const phase = cycle % 12;
    const green = phase < 5.7;
    const progress = Math.floor(cycle / 12) + Math.min(1, phase / 5.7);
    for (let n = 0; n < (quiet ? 1 : 2 + Math.floor(volume * 2)); n++) {
      const id = k * 13 + n * 23,
        dir = (n + k) % 2 ? 1 : -1;
      const truck = id % 7 === 0 || (delivery && n === 0 && k === 13);
      const bike = id % 5 === 3 && !truck;
      const x = (((progress + id + 0.82 - n * 0.035) % 9) - 4.5) * dir;
      const side = (swap ? -1 : 1) * dir;
      at(x, road + 0.046 * dir, swap, () => {
        c.scale(side, dir);
        if (night > 0.4 && !bike) {
          c.fillStyle = '#ffe49542';
          c.beginPath();
          c.moveTo(3, 0);
          c.lineTo(21, 5);
          c.lineTo(16, 14);
          c.fill();
        }
        c.scale(1, dir);
        c.transform(1, dir * 0.51, 0, 1, 0, 0);
        const w = truck ? 22 : 16,
          color = truck ? '#f79539' : colors[id % 7];
        if (bike) {
          for (const u of [-3, 2]) r(u, -2, 3, 3, '#26304b');
          r(-2, -3, 5, 2, color);
          r(-1, -6, 3, 4, '#204667');
          r(-1, -8, 3, 2, '#ffcd77');
          return;
        }
        r(-w / 2, -2, w, 5, '#10182970');
        for (const u of [-w / 2 + 2, w / 2 - 4]) r(u, -1, 3, 3, '#192339');
        r(-w / 2, -6, w, 6, color);
        r(-w / 2 + 1, -8, w - 3, 4, '#24394c');
        r(-w / 2, -9, w - 2, 2, truck ? '#e2dbc8' : '#eeeef4');
        if (id % 6 === 1) r(-2, -11, 5, 3, '#ffc63e');
        if (rain) r(-w / 2, 2, w, 3, '#cbe2ff38');
        r(w / 2 - 2, -4, 2, 2, '#fff4a2');
        r(-w / 2, -3, 2, 2, green ? '#a54347' : '#ff3e20');
      });
    }
    for (let j = -4; j < 4; j += 2)
      at(j + 0.5, road, swap, () => {
        r(-6, -4, 2, 7, '#243441');
        r(-7, -6, 4, 4, '#1c293e');
        r(-6, -5, 2, 2, green ? '#65ffa3' : '#ff5342');
      });
  }
  // Walk only during the corresponding red phase. Wait on either pavement.
  for (const [i, j] of [
    [0.5, -0.5],
    [0.5, 1.5],
    [-1.5, 0.5],
    [1.5, -1.5],
    [-0.5, 2.5],
  ]) {
    const cycle = t % 24;
    const f = Math.max(0, Math.min(1, ((cycle % 12) - 6.4) / 4.5));
    const fraction = cycle < 12 ? f : 1 - f;
    at(i - 0.14, j - 0.116 + 0.232 * fraction, false, () => {
      const step = f > 0 && f < 1 ? Math.sin(t * 13) : 0;
      for (const side of [-1, 1]) r(side, -3, 1, 3 + side * step, '#233547');
      r(-2, -7, 5, 5, '#ffbc56');
      r(-1, -10, 3, 3, '#f6cc98');
      if (rain) r(-5, -12, 10, 3, '#d15d57');
    });
  }
  for (let i = 0; i < (quiet ? 22 : 95 + volume * 52 + Math.min(working, 15)); i++) {
    const s = t * (rain ? 0.17 : 0.118) + i * 1.37;
    const p = s % 2;
    const dir = p < 1 ? 1 : -1;
    const x = ((i * 7) % 9) - 4 + (1 - Math.abs(p - 1) - 0.5) * (i % 7 === 0 ? 1 : 0.68);
    at(x, ((i * 5 + Math.floor(i / 9) * 2) % 9) - 4 + (i % 2 ? 0.405 : -0.405), i % 3 === 0, () => {
      const step = Math.sin(s * 45);
      r(-2, 0, 6, 2, '#13213055');
      for (const d of [-1, 1]) r(d, -2, 1, 2 + step * d, '#16223b');
      r(-1, -6, 3, 4, colors[i % 7]);
      r(-1, -8, 3, 3, '#efb683');
      r(-1, -9, 3, 2, '#322741');
      if (rain) {
        r(-4, -10, 9, 3, colors[(i + 2) % 7]);
        r(-2, -11, 5, 1, '#fff4cd');
      }
      if (i % 11 === 2) {
        r(-1, -9, 4, 2, '#ffc036');
        r(2, -5, 4, 4, '#b77736');
      }
      if (i % 13 === 0) {
        r(dir * 6 - 2, 0, 5, 2, '#723c32');
        r(dir * 8 - 1, -2, 3, 3, '#cd884a');
      }
    });
  }
  return layers;
}
