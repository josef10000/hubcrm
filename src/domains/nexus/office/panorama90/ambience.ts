import { activity } from './streetClock';

type Pen = CanvasRenderingContext2D;

// Both lines reverse at the waterfront. Only wrap the clock beyond the canvas.
export function commuter(t: number, side: number, hour: number) {
  const { peak, quiet } = activity(hour);
  const period = quiet ? 78 : peak ? 34 : 46;
  const phase = ((t + (side === 1 ? period * 0.47 : 0)) % period) - period / 2;
  const travel = Math.max(0, Math.abs(phase) - 2.5);
  const speed = peak ? 48 : 37;
  const x = speed * (travel < 3 ? travel ** 2 / 6 : travel - 1.5);
  return {
    x,
    outbound: phase > 0,
    cars: peak ? 6 : quiet ? 3 : 4,
    doors: Math.min(1, Math.max(0, (2.35 - Math.abs(phase)) * 2)),
  };
}

export function railway(c: Pen, t: number, side: number, night: number, hour: number) {
  const train = commuter(t, side, hour);
  const dark = night > 0.5;
  const r = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  for (let i = 0; i < train.cars; i++) {
    const x = train.x + i * 41;
    if (x > 510) break;
    r(x + 2, -2, 36, 6, '#14273a');
    r(x, -18, 39, 19, dark ? '#8d9db4' : '#dce9ec');
    r(x + 2, -20, 34, 3, dark ? '#71839b' : '#fff8dc');
    r(x, -5, 39, 4, side === 1 ? '#da523f' : '#2997ad');
    for (const u of [2, 9, 25, 32]) r(x + u, -14, 5, 7, dark ? '#ffd587' : '#294662');
    const gap = train.doors * 3;
    r(x + 16, -15, 7, 14, '#19273b');
    for (const u of [16 - gap, 20 + gap]) r(x + u, -14, 3, 13, '#77899b');
    if (i === 0 || i === train.cars - 1) {
      const front = (i === 0) !== train.outbound;
      r(x + (i ? 36 : 0), -5, 3, 3, front ? '#fff4b9' : '#ff4742');
    }
  }
  // Near truss passes in front of the carriages.
  for (const x of [135, 365]) {
    r(x - 4, -56, 8, 67, dark ? '#354459' : '#b85b44');
    r(x - 3, -56, 2, 62, dark ? '#936754' : '#f69e67');
    r(x - 2, -59, 4, 3, '#ff6642');
    c.beginPath();
    for (let i = -3; i <= 3; i++) {
      c.moveTo(x, -53);
      c.lineTo(x + i * 33, 4);
    }
    c.strokeStyle = dark ? '#92a3b6' : '#fce2bb';
    c.stroke();
  }
  r(30, 3, 490, 2, dark ? '#b78b67' : '#f9b578');
  if (dark) for (let x = 30; x < 510; x += 23) r(x, 1, 3, 3, '#ffe5ab');
}

export function grove(c: Pen, t: number, night: number, drift: number, pink: boolean, rain: boolean,
  foliage: 'summer'|'autumn'|'winter'|'spring'='summer') {
  // Autumn leaves and winter ipê blossom give way to spring petals.
  const color = foliage==='autumn' ? '#e09344' : foliage==='winter' ? '#ffde5d'
    : foliage==='spring' ? (pink?'#ff9fbf':'#c7a8f3') : '#b9db72';
  for (let i = 0; i < 7; i++) {
    const age = (t * (0.18 + Math.abs(drift) * 0.14) + i * 0.39) % 1;
    const x = Math.sin(i * 8) * 17 + age * drift * 32 + Math.sin(t * 2 + i) * 5;
    const y = -33 + age * 51 + Math.sin(i + t) * 3;
    c.fillStyle = night > 0.5 ? '#638766' : color;
    c.fillRect(x, y, 2 + Math.cos(t * 4 + i), 2);
    if (rain || night < 0.5 || Math.sin(t * 2 + i * 7) < 0.25) continue;
    const u = 33 * Math.sin(i * 3 + t * 0.28),
      v = 12 * Math.sin(t + i);
    c.fillStyle = '#f4f45936';
    c.fillRect(u - 2, v - 2, 6, 6);
    c.fillStyle = '#fffca0';
    c.fillRect(u, v, 2, 2);
  }
}

// Infrequent scenery has its own cadence, independent of commerce events.
export function flyby(c: Pen, t: number, night: number, drift: number) {
  if (night > 0.5) {
    const age = (t + 9) % 53;
    if (age > 1.8) return;
    c.save();
    c.translate(625 - age * 240, -498 + age * 88);
    c.fillStyle = '#d7efff';
    for (let i = 0; i < 24; i++) {
      c.globalAlpha = Math.sin((Math.PI * age) / 1.8) * (1 - i / 24);
      c.fillRect(i * 3, -i, 4, i ? 2 : 4);
    }
    c.restore();
    return;
  }
  const age = (t + 14) % 171;
  if (age > 84) return;
  c.save();
  c.translate((drift < 0 ? -1 : 1) * (age * 24 - 1008), -240 - 59 * Math.sin(age / 13) + 7 * Math.sin(t * 0.6));
  c.fillStyle = '#513847';
  for (const x of [-5, 4]) c.fillRect(x, 14, 1, 12);
  c.fillRect(-6, 24, 12, 8);
  c.fillStyle = '#d58648';
  c.fillRect(-5, 25, 9, 5);
  for (let y = -18; y <= 20; y++) {
    const w = Math.round(Math.sqrt(361 - (y + 1) ** 2 * (y > 0 ? 0.72 : 1)));
    c.fillStyle = '#bc4149';
    c.fillRect(-w, y, w * 2, 1);
    c.fillStyle = '#ff9248';
    c.fillRect(-w * 0.9, y, w * 1.5, 1);
    c.fillStyle = '#ffe5a0';
    c.fillRect(-w * 0.6, y, w * 0.48, 1);
  }
  c.restore();
}
