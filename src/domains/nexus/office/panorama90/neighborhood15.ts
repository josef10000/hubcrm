type Pen = CanvasRenderingContext2D;
// Civil days match localLight (São Paulo). Disabled for thunderstorms and overnight.
export function schedule(now: number, hour: number, wet: boolean, season?: string) {
  const date = new Date(now - 10800000);
  const weekday = date.getUTCDay();
  // Southern hemisphere meteorological seasons, aligned to local midnight.
  const foliage = (['summer','autumn','winter','spring'] as const)[Math.floor(((date.getUTCMonth()+1)%12)/3)];
  const weekend = weekday === 0 || weekday === 6;
  const holiday = weekend || season === 'Carnaval' || season === 'Natal' || season === 'Ano-Novo';
  return {
    foliage,
    weekend: holiday,
    market: !wet && holiday && hour >= 8 && hour < 15,
    concert: !wet && hour >= 17 && hour < 22 && (holiday || weekday === 5 || season === 'Festa Junina'),
    school:
      !holiday && ((hour >= 6.5 && hour < 8) || (hour >= 12 && hour < 13.5) || (hour >= 17 && hour < 18.5)),
    fireworks: !wet && ((season === 'Réveillon' && hour >= 23.9) || (season === 'Ano-Novo' && hour < 0.25)),
  };
}

export function neighborhood(
  c: Pen,
  program: ReturnType<typeof schedule>,
  kind: string,
  t: number,
  seed: number,
) {
  const r = (x: number, y: number, w: number, h: number, tone: string) => {
    c.fillStyle = tone;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const ink = '#18293d',
    skin = '#ffcd98',
    mint = '#56e5c8',
    gold = '#ffbf44',
    rose = '#ff678a';
  function person(x: number, y: number, color: string, stride = 0) {
    r(x - 3, y, 7, 2, '#120c2f55');
    for (const side of [-1, 1]) r(x + side, y - 4, 1, 4 + side * stride, ink);
    r(x - 2, y - 7, 5, 5, color);
    r(x - 1, y - 10, 3, 3, skin);
    r(x - 2, y - 11, 5, 2, ink);
  }
  if (kind === 'school' && program.school) {
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.12 + i * 0.21) % 1;
      const x = 41 - k * 36,
        y = 17 + k * 17;
      c.globalAlpha = Math.min(k * 7, (1 - k) * 6, 1);
      person(x, y, i % 2 ? mint : gold, Math.sin(t * 13 + i));
      r(x + 2, y - 7, 3, 5, rose);
    }
    c.globalAlpha = 1;
  }
  if (kind !== 'plaza') return;
  if (program.market) {
    // Leave the fountain in the middle clear.
    for (const side of [-1, 1]) {
      const x = side * 37,
        color = side > 0 ? rose : mint;
      r(x - 11, 14, 23, 4, '#23162666');
      for (const j of [-9, 9]) r(x + j, -3, 2, 19, ink);
      person(x, 13, gold);
      r(x - 10, 10, 21, 6, '#8e503a');
      r(x - 10, 10, 21, 2, '#ffdf89');
      for (let j = 0; j < 7; j++) {
        r(x - 10 + j * 3, 8, 3, 2, j < 4 ? '#cbec6a' : rose);
        r(x - 10 + j * 3, -4, 3, 6, j % 2 ? '#fff0d3' : color);
      }
      const f = (t / 14 + side * 0.25 + seed) % 1,
        k = Math.max(0, Math.abs(2 * f - 1) - 0.25);
      person(x - side * (5 + k * 18), 21 + k * 7, side > 0 ? mint : rose, k ? Math.sin(t * 14) : 0);
      if (f > 0.55) r(x - side * (5 + k * 18) + 2, 17 + k * 7, 4, 5, gold);
    }
  } else if (program.concert) {
    const beat = Math.sin(5 * t + seed);
    r(-11, 26, 23, 5, ink);
    r(-11, 25, 23, 2, gold);
    for (const side of [-1, 1]) {
      r(side * 10 - 3, 18, 6, 9, ink);
      r(side * 10 - 2, 20, 4, 4, side > 0 ? mint : rose);
      person(side * (18 + Math.sin(t)), 24 + side * beat, side > 0 ? gold : rose);
    }
    person(0, 25, rose);
    r(-4, 19, 7, 5, '#e98538');
    r(-2, 20, 3, 2, ink);
    r(3, 18, 5, 2, gold);
    const phase = (t * 7) % 10;
    r(5, 13 - phase, 3, 2, mint);
    r(7, 9 - phase, 1, 5, mint);
    r(7, 9 - phase, 3, 1, mint);
  }
}

export function fireworks(c: Pen, t: number) {
  for (let i = 0; i < 3; i++) {
    const f = (t + i * 1.27) % 4,
      x = (i - 1) * 270,
      y = -300 - (i % 2) * 52;
    if (f < 1) {
      c.fillStyle = '#ffda80';
      c.fillRect(x, y + (1 - f) * 115, 2, 8);
    } else if (f < 2.8) {
      const radius = 61 * (1 - Math.exp(-(f - 1) * 2));
      c.globalAlpha = Math.min(1, 2.8 - f);
      c.fillStyle = ['#fac058', '#81faf2', '#ff7b89'][i];
      for (let n = 0; n < 24; n++) {
        const angle = (n * Math.PI) / 12,
          d = radius * (n % 2 ? 0.64 : 1);
        c.fillRect(x + Math.cos(angle) * d, y + Math.sin(angle) * d + 17 * (f - 1) ** 2, 3, 3);
      }
      c.globalAlpha = 1;
    }
  }
}
