type Pen = CanvasRenderingContext2D;
function line(color: string, stops: number[][]) {
  const points = stops.map(([i, j]) => ({ x: (i - j) * 100, y: (i + j) * 51 }));
  const segments = points.map((p, i) => {
    const next = points[(i + 1) % points.length];
    const dx = next.x - p.x,
      dy = next.y - p.y;
    const dist = Math.hypot(dx, dy);
    return { p, next, dx: dx / dist, dy: dy / dist, dist, duration: dist / 32 + 2.8 };
  });
  return { color, segments, duration: segments.reduce((n, s) => n + s.duration, 0) };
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
export function position(route: (typeof routes)[number], time: number) {
  let t = time % route.duration;
  for (const [i, s] of route.segments.entries()) {
    if (t >= s.duration) {
      t -= s.duration;
      continue;
    }
    const { p, dx, dy, dist } = s;
    const prev = route.segments[(i + route.segments.length - 1) % route.segments.length];
    // Ease through a quadratic turn between two straight lanes.
    const q = Math.max(0, t - 2.8) / (s.duration - 2.8);
    const a = q < 0.2 ? (q * q) / 0.32 : q > 0.8 ? 1 - ((1 - q) * (1 - q)) / 0.32 : (q - 0.1) / 0.8;
    const length = a * dist,
      turn = Math.min(1, length / 36);
    const tail = 18 * (1 - turn) ** 2,
      nose = length < 36 ? 18 * turn ** 2 : length - 18;
    return {
      x: p.x - tail * prev.dx + nose * dx,
      y: p.y - tail * prev.dy + nose * dy,
      angle: Math.atan2(prev.dy * (1 - turn) + dy * turn, prev.dx * (1 - turn) + dx * turn),
      waiting: t < 2.8,
      phase: t,
      stop: i,
    };
  }
  throw Error('Invalid route time');
}
function bus(c: Pen, p: ReturnType<typeof position>, color: string, id: number, night: number, wet: boolean) {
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
  face(-w / 2, w / 2, 15, 3, '#fff5dd');
  face(-w / 2 + 6, 1, 18, 2, '#adc3cb');
  if (id === 1) face(-3, 3, 2, 16, '#48586b');
  face(w / 2 - 10, w / 2 - 4, 2, 12, waiting ? '#172238' : '#396479');
  r(w * 0.5 * dx - 3, w * 0.5 * dy - 15, 6, 13, color);
  r(w * 0.5 * dx - 3, w * 0.5 * dy - 14, 6, 7, '#17273a');
  r(w * 0.5 * dx - 3, w * 0.5 * dy - 5, 6, 2, '#fff2a1');
  r(-w * 0.5 * dx - 2, -w * 0.5 * dy - 6, 3, 3, waiting ? '#ff3826' : '#ae2429');
  const x = -dx * 9,
    y = -dy * 9;
  r(x - 7, y - 17, 14, 10, '#112132');
  c.fillStyle = '#fff6bb';
  c.font = 'bold 9px monospace';
  c.fillText('0' + (id + 1), x - 5, y - 9);
  if (waiting)
    for (let i = 0; i < 3; i++) {
      const k = Math.min(1, Math.max(0, (phase - i * 0.5) / 1.55));
      if (k === 1) continue;
      const u = (w / 2 - 7) * dx + dir * (1 - k) * (5 + i * 4),
        v = (w / 2 - 7) * dy + (1 - k) * 10;
      r(u, v - 5, 3, 5, ['#ffcc53', '#86ccf2', '#ea6867'][i]);
      r(u, v - 8, 3, 3, '#df9f67');
    }
  c.restore();
}
export function transit(c: Pen, t: number, night: number, hour: number, wet: boolean) {
  const peak = (hour >= 7 && hour < 10) || (hour >= 17 && hour < 20);
  const draws: { y: number; draw: () => void }[] = [];
  routes.forEach((route, i) => {
    for (const [index, { p }] of route.segments.entries()) {
      const { dx, dy } = route.segments[(index + route.segments.length - 1) % route.segments.length];
      const x = p.x - 16 * dx,
        y = p.y - 16 * dy + 10;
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
    const count = peak ? 3 : hour < 6 || hour >= 23 ? 1 : 2;
    for (let j = 0; j < count; j++) {
      const p = position(route, t + i * 4 + (j * route.duration) / count);
      draws.push({ y: p.y, draw: () => bus(c, p, route.color, i, night, wet) });
    }
  });
  return draws;
}
