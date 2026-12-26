import { servicePhase, collectionShift, visit, pet } from './curbside';
import { activity, crossing, lane } from './streetClock';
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
  wetness = Number(rain),
  viewport?: { left: number; right: number; top: number; bottom: number },
  weekend = false,
) {
  const layers: { y: number; draw: () => void }[] = [];
  const r = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
  function umbrella(color: string, bob: number) {
    r(2,-10+bob,1,6,'#213249');
    r(-5,-11+bob,11,2,color);
    r(-3,-13+bob,7,2,color);
    r(-1,-14+bob,3,4,'#fff0bc');
    r(-5,-9+bob,11,1,'#172344');
  }
  function at(i: number, j: number, swap: boolean, draw: () => void) {
    const x = Math.round((i - j) * 100) * (swap ? -1 : 1),
      y = Math.round((i + j) * 51);
    // Cull movers before the land and depth passes when the camera zooms in.
    if (
      viewport &&
      (x < viewport.left - 42 || x > viewport.right + 42 || y < viewport.top - 28 || y > viewport.bottom + 42)
    )
      return;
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
  const { quiet, peak: commute } = activity(hour);
  const peak = weekend ? hour >= 11 && hour < 17 : commute;
  for (let k = 0; k < 20; k++) {
    if (k % 10 === 0 || k % 10 === 9) continue;
    const road = (k % 10) - 4.5,
      swap = k >= 10;
    if (swap && road === -2.5) continue;
    const { signal, blocks } = lane(t, swap);
    const green = signal === 'green';
    for (let n = 0; n < (quiet ? 1 : 2 + Number(peak) + Math.floor(volume * 2)); n++) {
      const id = k * 13 + n * 23,
        dir = (n + k) % 2 ? 1 : -1;
      const truck = id % 7 === 0 || (delivery && n === 0 && k === 13);
      const bike = id % 5 === 3 && !truck;
      const school =
        !weekend &&
        id % 8 === 2 &&
        !truck &&
        !bike &&
        ((hour >= 6.5 && hour < 8) || (hour >= 12 && hour < 13.5) || (hour >= 17 && hour < 18.5));
      const taxi = !truck && !bike && id % 6 === 1;
      const collection = truck && collectionShift(hour) && !(delivery && n === 0 && k === 13);
      const x = (((blocks + id + 0.72) % 9) - 4.5) * dir;
      const side = (swap ? -1 : 1) * dir;
      at(x, road + (bike ? 0.078 : 0.046) * dir, swap, () => {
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
          color = truck ? '#f79539' : taxi ? '#ffb933' : colors[id % 7];
        if (bike) {
          for (const u of [-6, 2]) {
            r(u, -3, 5, 5, '#172332');
            r(u + 1, -2, 3, 3, '#8895a1');
          }
          r(-4, -3, 9, 2, color);
          r(4, -6, 1, 5, '#d5dee2');
          r(0, -7, 5, 2, '#f9c589');
          r(-2, -8, 4, 5, '#204667');
          r(-1, -10, 3, 3, '#ffcd77');
          r(-2, -11, 5, 2, '#ff6539');
          r(-1, -3 + (green ? Math.sin(t * 12) : 0), 3, 2, '#222c43');
          if (id % 2) {
            r(-7, -9, 5, 6, '#ef652a');
            r(-6, -8, 3, 2, '#ffe7ae');
            visit(r, 'bike', servicePhase(t, swap, id), dir, t);
          }
          return;
        }
        r(-w / 2, -2, w, 5, '#10182970');
        for (const u of [-w / 2 + 2, w / 2 - 4]) r(u, -1, 3, 3, '#192339');
        r(-w / 2, -6, w, 6, color);
        r(-w / 2 + 1, -8, w - 3, 4, '#24394c');
        r(-w / 2, -9, w - 2, 2, truck ? '#e2dbc8' : '#eeeef4');
        if (school) {
          r(-8, -6, 16, 5, '#feba2b');
          r(-8, -11, 16, 5, '#fff6d4');
          for (const u of [-6, -1, 4]) {
            r(u, -10, 4, 4, '#1c4056');
            r(u + 1, -9, 2, 2, '#ffca96');
          }
          r(-7, -4, 14, 1, '#412c35');
        }
        if (taxi) {
          r(-2, -11, 5, 3, '#fff9bd');
          for (const k of [-3, 0, 3]) r(k, -4, 2, 2, '#20263a');
          visit(r, 'taxi', servicePhase(t, swap, id), dir, t);
        }
        r(w / 2 - 5, -6, 2, 2, '#f1bc89');
        if (truck) {
          r(-10, -12, 13, 11, '#fa9136');
          r(-9, -11, 11, 1, '#ffcf85');
          r(-6, -8, 5, 4, '#faf2cc');
          r(-4, -8, 1, 4, '#bf7636');
        }
        if (collection) visit(r, 'collection', servicePhase(t, swap, id), dir, t);
        if (rain && green) {
          // Back wheel spray trails moving vehicles, then settles at the stop line.
          for (let drop = 0; drop < 4; drop++) {
            const age = (t * 3 + id * 0.17 + drop * 0.25) % 1;
            r(-w / 2 - age * 9, 1 - Math.sin(age * Math.PI) * 3, 2, 1, '#b2dcf4a0');
          }
        }
        if (wetness) {
          c.globalAlpha = wetness * 0.32;
          r(-w / 2, 3, w, 3, color);
          r(w / 2 - 2, 3, 5, 2, '#fff6ab');
          r(-w / 2, 3, 2, 4, '#ff4130');
        }
        c.globalAlpha = 1;
        r(w / 2 - 2, -4, 2, 2, '#fff4a2');
        r(-w / 2, -3, 2, 2, green ? '#a54347' : '#ff3e20');
      });
    }
    for (let j = -4; j < 4; j++)
      at(j + 0.5 - 0.12, road + 0.11, swap, () => {
        r(-1, -15, 2, 16, '#243441');
        r(-3, -18, 6, 12, '#141f2c');
        const light = green ? '#65ffa3' : signal === 'amber' ? '#ffcc44' : '#ff5342';
        for (const y of [-17, -13, -10]) r(-2, y, 4, 3, '#334153');
        r(-2, green ? -10 : signal === 'amber' ? -13 : -17, 4, 3, light);
        if (wetness) {
          c.globalAlpha = wetness * 0.45;
          r(-2, 2, 4, 4, light);
          r(-1, 7, 3, 1, light);
        }
      });
  }
  // The stripes cross the lane 14 units before the junction.
  for (const [i, j, axis] of [
    [0.5, -0.5, 0],
    [0.5, 1.5, 1],
    [-1.5, 0.5, 0],
    [1.5, -1.5, 1],
    [-0.5, 2.5, 0],
    [-0.5, -0.5, 1],
  ]) {
    const swap = !!axis;
    const { walking, progress } = crossing(t, swap);
    at((swap ? j : i) - 0.14, (swap ? i : j) - 0.116 + 0.232 * progress, swap, () => {
      const step = walking ? Math.sin(t * 13) : 0;
      for (const side of [-1, 1]) r(side, -3, 1, 3 + side * step, '#233547');
      r(-2, -7, 5, 5, '#ffbc56');
      r(-1, -10, 3, 3, '#f6cc98');
      if (rain) umbrella('#d15d57', step);
    });
  }
  for (let i = 0; i < (quiet ? 22 : (peak ? 125 : hour >= 11.5 && hour < 14 ? 118 : 95) + volume * 52 + Math.min(working, 15)); i++) {
    // Stagger walkers, with a brief pause to look in a shop window.
    const s = t * (rain ? 0.17 : 0.118) * (0.83 + ((i * 7) % 11) * 0.034) + i * 1.37;
    const pause = !rain && i % 5 === 2 ? 0.45 : 0;
    const cycle = s % (2 + pause);
    const p = cycle < 1 ? cycle : Math.max(1, cycle - pause);
    const dir = p < 1 ? 1 : -1;
    const x = ((i * 7) % 9) - 4 + (1 - Math.abs(p - 1) - 0.5) * 0.68;
    at(x, ((i * 5 + Math.floor(i / 9) * 2) % 9) - 4 + (i % 2 ? 0.405 : -0.405), i % 3 === 0, () => {
      const step = p === 1 ? 0 : Math.sin(s * 45);
      r(-2, 0, 6, 2, '#13213055');
      for (const d of [-1, 1]) r(d, -2, 1, 2 + step * d, '#16223b');
      r(-1, -6, 3, 4, colors[i % 7]);
      r(-1, -8, 3, 3, '#efb683');
      r(-1, -9, 3, 2, '#322741');
      if (wetness && i % 4 === 1) {
        c.globalAlpha = wetness * 0.38;
        r(-3, 2, 7, 2, '#8ac7da');
        r(-1, 4, 3, 2, colors[i % 7]);
        c.globalAlpha = 1;
      }
      if (!rain && !quiet && i % 11 === 4) {
        // Friends stroll in pairs. At shop windows they turn to talk.
        const side = (i % 3 === 0 ? -1 : 1) * dir;
        c.save();
        c.translate(-side * 6, -dir * 3);
        for (const d of [-1, 1]) r(d, -2, 1, 2 - step * d, '#132b4d');
        r(-1, -6, 3, 4, colors[(i + 3) % 7]);
        r(-1, -8, 3, 3, '#d89067');
        r(-1, -10, 3, 2, '#392b39');
        if (p === 1) r(side * 2, -6 + Math.sin(t * 5), 2, 2, '#efab7c');
        c.restore();
      }
      if (rain) {
        const color = colors[(i + 2) % 7];
        umbrella(color,step);
        if(wetness && i%4===1){
          c.globalAlpha=wetness*.32;
          r(-4,6+step,9,1,color);
          r(-2,8-step,5,1,color);
          c.globalAlpha=1;
        }
      }
      if (i % 11 === 2) {
        if(!rain)r(-1, -9, 4, 2, '#ffc036');
        r(2, -5, 4, 4, '#b77736');
      }
      if (i % 13 === 0) pet(r, i % 3 === 0 ? -dir : dir, step, t, p === 1);
    });
  }
  return layers;
}
