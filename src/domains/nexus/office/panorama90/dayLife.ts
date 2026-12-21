import { shops } from '../urbanHours';
type Pen = CanvasRenderingContext2D;

// One reconstruction per block every four weeks. The viewer has no private
// development data. Real plots are always drawn from their own reported stage.
export function siteStage(now: number, plot: number) {
  const day = Math.floor((now - 3 * 3600000) / 86400000);
  return Math.min(6, (((day + 7 * plot) % 28) + 28) % 28);
}

// Animate one occupied room in a subset of otherwise pre-rendered buildings.
export type Pane = { x: number; y: number; right: boolean; width: number; seed: number };
export function windowActivity(c: Pen, pane: Pane, t: number, night: number) {
  const { x, y, right, width, seed } = pane;
  const phase = (t + seed * 17) % 53;
  c.save();
  c.translate(x, y);
  c.transform(1, right ? -0.51 : 0.51, 0, 1, 0, 0);
  if (phase < 34) {
    c.fillStyle = night > 0.3 ? '#ffe2a0' : '#cae5eb';
    c.fillRect(0, 0, width, 6);
    const walk = (phase + seed) % 12;
    if (walk < 6) {
      const u = 1 + (Math.min(walk, 6 - walk) * (width - 3)) / 3;
      c.fillStyle = '#253c58';
      c.fillRect(u, 1, 2, 2);
      c.fillRect(u - 0.5, 3, 3, 3);
    }
    c.fillStyle = '#ffffff72';
    c.fillRect(0, 0, width, 1);
  } else {
    c.fillStyle = night > 0.3 ? '#28344e' : '#4e809b';
    c.fillRect(0, 0, width, 6);
  }
  c.restore();
}

export function birdFlight(time: number, seed: number) {
  const phase = (time + seed * 1.7) % 27;
  const distance = phase < 4 ? -((1 - phase / 4) ** 2) : phase < 11 ? 0 : ((phase - 11) / 4) ** 2;
  if (phase > 15) return;
  return {
    x: distance * 49,
    y: -Math.abs(distance) * 35,
    perched: distance === 0,
    alpha: Math.min(1, phase, 15 - phase),
  };
}
export function bird(c: Pen, t: number, seed: number, x: number, y: number) {
  const flight = birdFlight(t, seed);
  if (!flight) return;
  const u = x + flight.x,
    v = y + flight.y;
  c.save();
  c.globalAlpha = flight.alpha;
  c.fillStyle = '#263348';
  c.fillRect(u - 2, v - 3, 5, 3);
  c.fillRect(u + 1, v - 5, 3, 3);
  c.fillStyle = '#fff1ce';
  c.fillRect(u - 1, v - 2, 3, 2);
  c.fillStyle = '#ed8727';
  c.fillRect(u + 4, v - 3, 2, 1);
  c.fillStyle = '#345578';
  if (flight.perched) c.fillRect(u - 4, v - 3, 5, 2);
  else
    for (const d of [-1, 1]) {
      const beat = Math.sin(t * 17 + seed);
      c.fillRect(u + d * 2 - 1, v - 3 - beat * 2, 3, 2);
      c.fillRect(u + d * 4 - 1, v - 3 - beat * 4, 2, 2);
    }
  c.restore();
}
export function pennant(c: Pen, t: number, x: number, y: number, drift: number, seed: number) {
  c.fillStyle = '#253d55';
  c.fillRect(x, y - 23, 2, 24);
  c.fillStyle = '#ffdc74';
  c.fillRect(x - 1, y - 25, 4, 3);
  const direction = drift < 0 ? -1 : 1;
  for (let i = 0; i < 6; i++) {
    const wave = Math.sin(t * (2 + Math.abs(drift) * 4) + seed - i * 0.8);
    const width = 1.65 + Math.abs(drift) * 0.5;
    const a = x + direction * i * width,
      b = y - 22 + wave * i * 0.35;
    c.fillStyle = seed % 2 ? '#22a89b' : '#ed7451';
    c.fillRect(a, b, direction * (width + 0.5), 7);
    c.fillStyle = '#fff1b9';
    c.fillRect(a, b + 2, direction * (width + 0.5), 2);
  }
}

const doors: Record<string, { start: number; end: number }> = {
  cafe: shops.cafe,
  restaurant: shops.restaurant,
  market: shops.grocery,
  mall: shops.store,
  library: shops.books,
};
export function shopTrip(kind: string, hour: number, t: number, seed: number) {
  const store = doors[kind];
  if (!store || hour < store.start || hour >= store.end) return;
  const phase = (t + seed * 4.3) % 23;
  if ((phase > 6 && phase < 14) || phase > 20) return;
  const leaving = phase >= 14;
  // The door faces the positive v-axis. The visitor first walks along the
  // pavement, then turns in at the centre of the shop's front steps.
  const d = leaving ? phase - 14 : 6 - phase;
  const u = Math.max(0, d - 2.4) * (leaving ? 8 : -8);
  const v = (kind === 'mall' || kind === 'library' ? 29 : 22) + Math.min(2.4, d) * 7;
  return {
    x: u - v,
    y: (u + v) * 0.51 - Math.max(0, 3 - d * 3),
    leaving,
    fade: Math.min(1, d * 3, (6 - d) * 1.5),
  };
}

export function shopVisitor(c: Pen, trip: NonNullable<ReturnType<typeof shopTrip>>, kind: string, t: number) {
  c.save();
  c.globalAlpha = trip.fade;
  c.translate(Math.round(trip.x), Math.round(trip.y));
  const step = Math.sin(t * 11);
  c.fillStyle = '#1a284757';
  c.fillRect(-3, 0, 8, 2);
  c.fillStyle = '#172b44';
  for (const d of [-1, 1]) c.fillRect(d, -3, 1, 3 + step * d);
  c.fillStyle = kind === 'cafe' ? '#f85f5d' : '#40a9a3';
  c.fillRect(-2, -8, 5, 6);
  c.fillStyle = '#edac7d';
  c.fillRect(-1, -11, 4, 4);
  c.fillRect(3, -6, 2, 2);
  c.fillStyle = '#57302e';
  c.fillRect(-2, -12, 5, 2);
  c.fillRect(-2, -11, 2, 3);
  if (trip.leaving) {
    if (kind === 'cafe') {
      c.fillStyle = '#fff2ca';
      c.fillRect(4, -7, 3, 4);
      c.fillStyle = '#914f30';
      c.fillRect(4, -6, 3, 2);
      c.fillStyle = '#e6fafbb3';
      c.fillRect(4 + Math.sin(t * 4), -10, 1, 2);
    } else {
      c.fillStyle = '#613923';
      c.fillRect(4, -5, 2, 3);
      c.fillStyle = '#f3b24d';
      c.fillRect(3, -4, 5, 5);
      c.fillStyle = '#f8e6c7';
      c.fillRect(4, -3, 3, 1);
    }
  }
  c.restore();
}
