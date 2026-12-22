import { activity, cycle, half, travel } from './streetClock';
type Pen = CanvasRenderingContext2D;
const setback = 39;

function line(color: string, stops: number[][]) {
  // Split long stretches at each light. Only named stops accept passengers.
  const points: { x: number; y: number; station: boolean }[] = [];
  stops.forEach(([i, j], index) => {
    const [a, b] = stops[(index + 1) % stops.length];
    const count = Math.abs(a - i) + Math.abs(b - j);
    for (let k = 0; k < count; k++) {
      const u = i + ((a - i) * k) / count,
        v = j + ((b - j) * k) / count;
      points.push({ x: (u - v) * 100, y: (u + v) * 51, station: k === 0 });
    }
  });
  const legs = points.map((p, i) => {
    const next = points[(i + 1) % points.length];
    const dist = Math.hypot(next.x - p.x, next.y - p.y);
    return { p, dx: (next.x - p.x) / dist, dy: (next.y - p.y) / dist, dist };
  });
  const segments = legs.map((leg, i) => {
    const prev = legs[(i + legs.length - 1) % legs.length];
    const swap = prev.dx * prev.dy < 0;
    const before = legs[(i + legs.length - 2) % legs.length];
    const turn = swap !== before.dx * before.dy < 0;
    // Wait for the incoming street. A tight turn needs an extra cycle for boarding.
    const duration = turn ? half + cycle : cycle;
    return { ...leg, prev, swap, duration };
  });
  let duration = 0;
  const stations = segments.flatMap(({ p, prev, duration: seconds }, index) => {
    duration += seconds;
    return p.station
      ? [{ index, departure: duration - travel, x: p.x - setback * prev.dx, y: p.y - setback * prev.dy + 10 }]
      : [];
  });
  return { color, segments, duration, stations };
}
export const routes = [
  line('#ff7827', [
    [-0.5, -1.5],
    [0.5, -1.5],
    [0.5, 0.5],
    [0.5, 2.5],
    [-1.5, 2.5],
    [-1.5, 0.5],
    [-0.5, 0.5],
  ]),
  line('#2596ff', [
    [0.5, -0.5],
    [3.5, -0.5],
    [3.5, 1.5],
    [3.5, 3.5],
    [1.5, 3.5],
    [1.5, 1.5],
    [0.5, 1.5],
  ]),
  line('#15c987', [
    [-1.5, -0.5],
    [-1.5, -2.5],
    [0.5, -2.5],
    [2.5, -2.5],
    [2.5, 0.5],
    [1.5, 0.5],
    [1.5, -0.5],
  ]),
];
// Same clock and fleet spacing as the vehicles, including the longer stop before turns.
export function departures(route: (typeof routes)[number], i: number, count: number, t: number) {
  const first = route.segments[0];
  const offset = first.duration - (first.swap ? half : 0) - travel;
  const times = Array.from(
    { length: count },
    (_, j) => t + cycle * (i + Math.round((j * route.duration) / (cycle * count))),
  );
  return {
    times,
    secondsUntil(departure: number) {
      let seconds = route.duration;
      for (const time of times)
        seconds = Math.min(
          seconds,
          (((departure - time - offset) % route.duration) + route.duration) % route.duration,
        );
      return seconds;
    },
  };
}
export function position(route: (typeof routes)[number], time: number) {
  const first = route.segments[0];
  // Start the route just after the previous block's traversal.
  let t = (time + route.duration + first.duration - (first.swap ? half : 0) - travel) % route.duration;
  for (const [i, s] of route.segments.entries()) {
    if (t >= s.duration) {
      t -= s.duration;
      continue;
    }
    const { p, dx, dy, dist, prev } = s;
    const departure = s.duration - travel;
    const q = Math.max(0, t - departure) / travel;
    const length = q * q * (3 - 2 * q) * dist;
    const turn = Math.min(1, length / (2 * setback));
    const tail = setback * (1 - turn) ** 2;
    const nose = length < 2 * setback ? setback * turn ** 2 : length - setback;
    const phase = t - departure + 2.8;
    return {
      x: p.x - tail * prev.dx + nose * dx,
      y: p.y - tail * prev.dy + nose * dy,
      angle: Math.atan2(prev.dy * (1 - turn) + dy * turn, prev.dx * (1 - turn) + dx * turn),
      waiting: t < departure,
      boarding: p.station && phase >= 0 && t < departure,
      queue: p.station && t < departure,
      phase,
      stop: i,
    };
  }
  throw Error('Invalid route time');
}
function bus(
  c: Pen,
  p: ReturnType<typeof position>,
  color: string,
  id: number,
  night: number,
  wet: boolean,
  rain: boolean,
) {
  const { angle, waiting, phase } = p;
  const w = id === 1 ? 52 : 43;
  const dx = Math.cos(angle),
    dy = Math.sin(angle);
  const dir = dx >= 0 ? 1 : -1;
  c.save();
  c.translate(Math.round(p.x), Math.round(p.y));
  const r = (x: number, y: number, a: number, b: number, tone: string) => {
    c.fillStyle = tone;
    c.fillRect(Math.round(x), Math.round(y), a, b);
  };
  // Extrude the body up from the road. Keep verticals upright during turns.
  function face(a: number, b: number, z: number, h: number, tone: string) {
    c.fillStyle = tone;
    c.beginPath();
    c.moveTo(a * dx, a * dy - z);
    c.lineTo(b * dx, b * dy - z);
    c.lineTo(b * dx, b * dy - z - h);
    c.lineTo(a * dx, a * dy - z - h);
    c.fill();
  }
  if (night > 0.2) {
    c.fillStyle = '#ffeb9952';
    c.beginPath();
    c.moveTo(w * dx * 0.5, w * dy * 0.5);
    c.lineTo((w * 0.5 + 22) * dx - 6, (w * 0.5 + 22) * dy + 5);
    c.lineTo((w * 0.5 + 22) * dx + 6, (w * 0.5 + 22) * dy - 5);
    c.fill();
  }
  if (wet) {
    c.globalAlpha = 0.38;
    face(-w / 2, w / 2, -8, 6, color);
    c.globalAlpha = 1;
  }
  face(-w / 2, w / 2, -3, 6, '#0c1f3488');
  for (const u of [-w / 2 + 7, w / 2 - 7]) {
    r(u * dx - 3, u * dy - 3, 6, 6, '#122031');
    r(u * dx - 1, u * dy - 1, 2, 2, '#a2b5bd');
  }
  face(-w / 2, w / 2, 2, 15, color);
  face(-w / 2, w / 2, 6, 9, '#172f46');
  for (let x = -w / 2 + 2; x < w / 2 - 6; x += 6) face(x, x + 4, 7, 6, night > 0.45 ? '#ffe6a5' : '#7ab8d5');
  for (let u = -w / 2 + 3; u < w / 2 - 8; u += 6) {
    if (u === -w / 2 + 9) continue;
    face(u, u + 2, 8, 3, '#364455');
    face(u, u + 2, 11, 1, '#efbc83');
  }
  face(-w / 2, w / 2, 15, 3, '#fff5dd');
  face(-w / 2 + 6, 1, 18, 2, '#adc3cb');
  if (id === 1) face(-3, 3, 2, 16, '#48586b');
  face(w / 2 - 10, w / 2 - 4, 2, 12, p.boarding ? '#172238' : '#396479');
  r(w * 0.5 * dx - 3, w * 0.5 * dy - 15, 6, 13, color);
  r(w * 0.5 * dx - 3, w * 0.5 * dy - 14, 6, 7, '#17273a');
  r(w * 0.5 * dx - 1, w * 0.5 * dy - 12, 3, 3, '#efb678');
  r(w * 0.5 * dx - 2, w * 0.5 * dy - 9, 4, 2, '#498cc9');
  r(w * 0.5 * dx - 3, w * 0.5 * dy - 5, 6, 2, '#fff2a1');
  r(-w * 0.5 * dx - 2, -w * 0.5 * dy - 6, 3, 3, waiting ? '#ff3826' : '#ae2429');
  const x = -dx * 9,
    y = -dy * 9;
  r(x - 7, y - 17, 14, 10, '#112132');
  c.fillStyle = '#fff6bb';
  c.font = 'bold 9px monospace';
  c.fillText('0' + (id + 1), x - 5, y - 9);
  if (rain && !waiting) {
    for (let j = 0; j < 5; j++) {
      const k = (phase * 3 + j / 5) % 1;
      r((-w / 2 - 10 * k) * dx, (-w / 2 - 10 * k) * dy - Math.sin(k * Math.PI) * 3, 2, 1, '#b6e7ffaf');
    }
  }
  if (p.boarding) {
    // Sliding gates tuck into the body, with independent arrival and departure warnings.
    const shut = 1 - Math.min(1, phase * 4, (2.8 - phase) * 4);
    const door = w / 2 - 10;
    face(door, door + 3 * shut, 2, 12, '#6f97ae');
    face(door + 6 - 3 * shut, door + 6, 2, 12, '#6f97ae');
    face(door - 1, door + 7, 14, 2, phase > 2.2 ? '#ff6a38' : '#60ffd1');
    if (night > 0.35) {
      face(door - 1, door + 7, -3, 4, '#ffe69499');
    }
  }
  if (p.boarding) {
    // Alight through the rear door while the queue enters through the front.
    const rear = -w / 2 + 5;
    face(rear, rear + 5, 2, 12, '#16273a');
    for (let i = 0; i < 2; i++) {
      const u = (phase - i * 0.74) / 1.95;
      if (u <= 0 || u >= 1) continue;
      const x = rear * dx - dir * u * (13 + i * 5);
      const y = rear * dy + Math.min(1, u * 2) * 11;
      c.globalAlpha = Math.min(1, u * 8, (1 - u) * 6);
      for (const d of [-1, 1]) r(x + d, y - 3, 1, 3 + d * Math.sin(phase * 12), '#203143');
      r(x - 2, y - 7, 5, 5, i ? '#41ab97' : '#d77199');
      r(x - 1, y - 10, 3, 3, '#f3bb80');
      r(x - 1, y - 11, 4, 2, '#35253a');
    }
    c.globalAlpha = 1;
  }
  if (p.queue)
    for (let i = 0; i < 3; i++) {
      const k = Math.min(1, Math.max(0, (phase - 0.22 - i * 0.5) / 1.3));
      if (k === 1) continue;
      const u = (w / 2 - 7) * dx + dir * (1 - k) * (5 + i * 4),
        v = (w / 2 - 7) * dy + (1 - k) * 10;
      c.globalAlpha = Math.min(1, (1 - k) * 5, Math.max(0, (phase + 2.8) * 2));
      for (const d of [-1, 1]) r(u + 1 + d, v - 1, 1, 2 + (k > 0 ? d * Math.sin(phase * 12) : 0), '#1c2844');
      r(u, v - 5, 3, 5, ['#ffcc53', '#86ccf2', '#ea6867'][i]);
      r(u, v - 8, 3, 3, '#df9f67');
      r(u - 1, v - 9, 4, 2, '#43354a');
      if (rain && k < 0.45) {
        r(u - 3, v - 11, 9, 2, color);
        r(u - 1, v - 12, 5, 1, '#ffe5bd');
      }
    }
  c.restore();
}
export function transit(
  c: Pen,
  t: number,
  night: number,
  hour: number,
  wet: boolean,
  weekend = false,
  rain = wet,
  viewport?: { left: number; right: number; top: number; bottom: number },
) {
  const count = weekend && hour >= 6 && hour < 23 ? 2 : activity(hour).buses;
  const draws: { y: number; draw: () => void }[] = [];
  routes.forEach((route, i) => {
    const service = departures(route, i, count, t);
    const clipped = (x: number, y: number) =>
      viewport &&
      (x + 56 < viewport.left || x - 56 > viewport.right || y + 45 < viewport.top || y - 52 > viewport.bottom);
    for (const { index, departure, x, y } of route.stations) {
      if (clipped(x, y)) continue;
      draws.push({
        y,
        draw: () => {
          if (index % 2 === 0) {
            c.fillStyle = '#12263577';
            c.fillRect(x - 18, y - 4, 17, 5);
            c.fillStyle = '#9bc9d777';
            c.fillRect(x - 17, y - 13, 14, 11);
            c.fillStyle = '#354656';
            for (const u of [-17, -5]) c.fillRect(x + u, y - 13, 2, 14);
            c.fillStyle = route.color;
            c.fillRect(x - 19, y - 15, 18, 3);
            c.fillStyle = '#c18e58';
            c.fillRect(x - 16, y - 4, 11, 3);
            const eta = service.secondsUntil(departure);
            c.fillStyle = night > 0.4 ? '#ffeaa155' : '#12394a';
            c.fillRect(x - 15, y - 12, 10, 4);
            c.fillStyle = eta <= 2.8 ? '#69ffc7' : '#ffd062';
            for (let led = 0; led < Math.max(1, Math.min(4, Math.ceil((20 - eta) / 5))); led++)
              c.fillRect(x - 14 + led * 2, y - 11, 1, 2);
            if (eta > 6 && eta < 23) {
              // A commuter waiting under cover before joining the front queue.
              c.fillStyle = '#e6b383';
              c.fillRect(x - 11, y - 9, 3, 3);
              c.fillStyle = route.color;
              c.fillRect(x - 12, y - 6, 5, 4);
              c.fillStyle = '#1a2742';
              c.fillRect(x - 10, y - 2, 4, 2);
            }
          }
          c.fillStyle = '#243444';
          c.fillRect(x, y - 15, 2, 15);
          c.fillRect(x - 5, y - 16, 12, 9);
          c.fillStyle = route.color;
          c.fillRect(x - 4, y - 15, 10, 7);
          c.fillStyle = '#fff';
          c.fillRect(x - 2, y - 14, 6, 3);
        },
      });
    }
    for (const time of service.times) {
      const p = position(route, time);
      if (clipped(p.x, p.y)) continue;
      draws.push({ y: p.y, draw: () => bus(c, p, route.color, i, night, wet, rain) });
    }
  });
  return draws;
}
