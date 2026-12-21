import { TourAudio } from '../tourSound';
import { useContext, useEffect, useRef } from 'react';
import type { OfficeAgent, OfficeFloor } from '../officeModel';
import { outdoorKey } from '../outside45';

type Props = { floors: OfficeFloor[]; agents: OfficeAgent[]; rain?: boolean };
type Paint = (x: number, y: number, width: number, height: number, color: string) => void;
const ink = '#182038',
  steel = '#34445f',
  gold = '#ffcc7e',
  light = '#fff3c4';
const accents = ['#52ceb7', '#fc9474', '#a39afa', '#fac462', '#7ecefb'];
const localHour = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/Sao_Paulo',
  hour: '2-digit',
  hourCycle: 'h23',
});
const level = 54;

function pixels(ctx: CanvasRenderingContext2D): Paint {
  return (x, y, width, height, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), width, height);
  };
}

function skyline(ctx: CanvasRenderingContext2D, width: number, height: number, hour: number) {
  const r = pixels(ctx);
  const night = hour < 5 || hour >= 19;
  const twilight = hour < 7 || hour >= 17;
  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.8);
  sky.addColorStop(0, night ? '#111834' : twilight ? '#514477' : '#4b95c5');
  sky.addColorStop(0.6, night ? '#383967' : twilight ? '#f88375' : '#a5dcdf');
  sky.addColorStop(1, night ? '#95628a' : twilight ? '#ffdc8f' : '#fbe9bb');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 90; i++) {
    const x = (i * 191) % width,
      y = (i * i * 23) % Math.floor(height * 0.6);
    if (night) r(x, y, 1, 1, '#fff8daaa');
    else if (i % 5 === 0) {
      r(x, y, 45, 3, '#fffad74d');
      r(x + 8, y - 3, 22, 3, '#fffad74d');
    }
  }
  const sun = Math.round(width * (hour < 12 ? 0.14 : 0.86));
  for (let y = -10; y <= 10; y++) {
    const dx = Math.round(Math.sqrt(105 - y * y));
    r(sun - dx, 26 + y, dx * 2, 1, night ? '#fff3d7' : '#ffedac');
  }
  // Deterministic silhouettes keep distant buildings still during live roster updates.
  for (let layer = 0; layer < 3; layer++) {
    for (let x = -layer * 9; x < width; x += 25 + layer * 7) {
      const top = Math.floor(height * (0.43 + layer * 0.17 + Math.sin(x * 1.9) * 0.13));
      const wall = (night || twilight ? ['#554876', '#39375d', '#22263f'] : ['#86adbf', '#5c829c', '#385675'])[
        layer
      ];
      r(x, top, 24 + layer * 7, height - top, wall);
      r(x + 6, top - 6, 12, 6, wall);
      r(x + 10, top - 18, 1, 13, wall);
      for (let i = 3; i < 22 + layer * 7; i += 6)
        for (let y = top + 5; y < height; y += 7)
          r(x + i, y, 3, 3, (night || twilight) && (x + y + i) % 5 < 2 ? '#ffcf8b99' : '#badfff29');
    }
  }
  r(0, height - 22, width, 22, ink);
  for (let x = 0; x < width; x += 30) r(x, height - 8, 14, 1, '#62708c');
}

function plant(r: Paint, x: number, y: number) {
  r(x - 6, y, 14, 2, '#14233966');
  r(x - 3, y - 6, 7, 7, '#bc6851');
  r(x - 4, y - 7, 9, 2, '#ffc185');
  r(x, y - 17, 1, 10, '#174a44');
  r(x - 6, y - 13, 6, 4, '#22685b');
  r(x - 7, y - 14, 5, 2, '#6dcb80');
  r(x, y - 16, 6, 6, '#34976d');
  r(x + 3, y - 17, 4, 3, '#9ee884');
  r(x - 3, y - 20, 4, 6, '#4aba71');
}

function worker(r: Paint, x: number, y: number, agent: OfficeAgent, time: number) {
  const { appearance, look, status } = agent;
  const hair = appearance?.hair ?? ['#432938', '#703f32', '#191d33', '#a15435'][look % 4];
  const skin = appearance?.skin ?? ['#ffca94', '#b57252', '#e69b70'][look % 3];
  const beat = time + (look % 19);
  const head = y - 23 + Math.round(Math.sin(beat * 2));
  r(x - 3, y - 8, 10, 7, ink);
  r(x - 4, y - 14, 9, 8, agent.color);
  r(x - 5, head, 11, 9, hair);
  r(x - 3, head - 1, 7, 1, hair);
  if (appearance?.look === 'f') r(x - 6, head + 3, 4, 10, hair);
  r(x - 2, head + 3, 8, 7, skin);
  r(x - 3, head + 5, 2, 3, skin);
  if (beat % 4 > 0.15) r(x + 4, head + 5, 1, 2, ink);
  r(x - 1, y - 10, 9, 3, agent.color);
  r(x + 7, y - 10 - (status === 'working' && Math.sin(beat * 13) > 0 ? 1 : 0), 4, 3, skin);
  r(x - 7, y - 13, 4, 10, steel);
  r(x - 6, y - 5, 9, 2, steel);
}

function bay(r: Paint, x: number, y: number, accent: string, kind: string, agent?: OfficeAgent) {
  r(x - 17, y, 37, 2, '#15193466');
  if ((agent && !['meeting', 'game'].includes(kind)) || kind === 'bay') {
    r(x + 4, y - 8, 2, 9, steel);
    r(x + 21, y - 8, 2, 9, steel);
    r(x, y - 9, 25, 3, '#a76752');
    r(x, y - 10, 25, 2, '#ffe1a9');
    r(x + 12, y - 14, 3, 4, ink);
    r(x + 7, y - 23, 14, 10, ink);
    r(x + 8, y - 22, 11, 7, agent ? '#2f779d' : steel);
    if (agent) {
      r(x + 9, y - 21, 8, 1, '#a0feff');
      r(x + 9, y - 19, 4, 1, '#a0feff');
      r(x + 9, y - 17, 6, 1, agent.status === 'blocked' ? '#ff694a' : accent);
    } else plant(r, x - 11, y);
  } else if (kind === 'game' || kind === 'meeting') {
    r(x - 16, y - 8, 3, 9, ink);
    r(x + 12, y - 8, 3, 9, ink);
    r(x - 19, y - 15, 38, 10, '#9d5940');
    r(x - 18, y - 14, 36, 6, kind === 'game' ? '#198872' : '#f8c68c');
    for (let j = 0; j < 4; j++) r(x - 13 + j * 7, y - 13 + (j % 3), 3, 2, j % 2 ? light : accent);
  } else if (kind === 'shelf') {
    r(x - 16, y - 26, 21, 27, '#623e3e');
    for (let j = 0; j < 3; j++) {
      for (let k = 0; k < 5; k++)
        r(x - 14 + k * 3, y - 24 + j * 8 + (k % 2), 2, 6 - (k % 2), accents[(j + k) % 5]);
      r(x - 16, y - 18 + j * 8, 21, 2, '#dd9960');
    }
    plant(r, x + 14, y);
  } else {
    r(x - 19, y - 14, 28, 14, ink);
    r(x - 18, y - 15, 26, 11, accent);
    r(x - 18, y - 7, 26, 4, '#46386066');
    r(x - 15, y - 12, 6, 6, light);
    r(x - 20, y - 9, 5, 7, accent);
    r(x + 5, y - 9, 5, 7, accent);
    plant(r, x + 17, y);
  }
}

function scene(canvas: HTMLCanvasElement, { floors, agents, rain }: Props, hour: number) {
  const ratio = canvas.clientWidth / canvas.clientHeight;
  const roster = new Map<string, OfficeAgent[]>();
  for (const agent of agents) {
    if (agent.status === 'offline') continue;
    if (!roster.has(agent.floorId)) roster.set(agent.floorId, []);
    roster.get(agent.floorId)!.push(agent);
  }
  const indoor = floors.filter((f) => !outdoorKey(f.areas));
  const limit = ratio > 1.5 ? 4 : ratio > 1 ? 5 : 6;
  const selected = new Set(
    [...indoor]
      .sort((a, b) => (roster.get(b.id)?.length ?? 0) - (roster.get(a.id)?.length ?? 0))
      .slice(0, limit),
  );
  const rooms = indoor.filter((f) => selected.has(f));
  const count = Math.max(3, rooms.length);
  const height = Math.ceil(Math.max(80 + count * level, 176 / ratio));
  const width = Math.round(height * ratio);
  const columns = Math.max(2, Math.min(10, Math.floor((width * 0.84 - 58) / 48)));
  const span = columns * 48 + 10;
  const left = Math.round((width - span - 52) / 2);
  const base = height - 29,
    roof = base - count * level;
  const shaft = left + span;
  const backdrop = document.createElement('canvas');
  canvas.width = backdrop.width = width;
  canvas.height = backdrop.height = height;
  const ctx = backdrop.getContext('2d')!;
  const r = pixels(ctx);
  skyline(ctx, width, height, hour);
  const actors: { x: number; y: number; agent: OfficeAgent }[] = [];
  r(left, roof, span + 32, base - roof + 6, ink);
  // Receding glass facade, with the same 2:1 projection as the floor slabs.
  for (let d = 0; d < 10; d++) {
    const x = shaft + 32 + d * 2;
    r(x, roof - d, 2, base - roof + 6, d % 3 ? '#274467' : ink);
    for (let y = base; y > roof; y -= level) {
      r(x, y - d - 40, 2, 26, d % 3 ? '#5694ac' : '#263855');
      r(x, y - d, 2, 6, ink);
    }
    r(left + 2 * d, roof - d, span + 32, 1, '#7291a4');
  }
  for (let i = 0; i < count; i++) {
    const floor = rooms[i];
    const crew = floor ? (roster.get(floor.id) ?? []) : [];
    const accent = accents[i % accents.length];
    const y = base - i * level;
    r(left + 4, y - 48, span - 6, 46, '#b87765');
    r(left + 4, y - 46, span - 6, 31, '#eab985');
    for (let d = 0; d < 12; d++) {
      r(left + 4 + d * 2, y - 48, 2, 46 - d, d % 4 ? '#86505b' : '#ae6d5b');
      r(left + 4 + d * 2, y - 3 - d, span - 6 - d * 2, 1, floor?.floorColor ?? '#bf9377');
      for (let k = 0; k < columns; k++) r(left + 4 + d * 2 + 48 * k, y - 3 - d, 1, 1, '#43263942');
    }
    r(left + 4, y - 2, span - 6, 2, '#ffdca1');
    r(left + 4, y + 1, span - 6, 2, steel);
    r(shaft + 3, y - 49, 26, 48, '#101628');
    r(shaft + 6, y - 54, 2, 54, steel);
    r(shaft + 24, y - 54, 2, 54, steel);
    r(shaft, y - 18, 2, 4, accent);
    for (let k = 0; k < columns; k++) {
      const x = left + 29 + k * 48;
      const area = floor?.areas[k % floor.areas.length];
      const agent = crew[k];
      const color = area?.color ?? accents[(i + k) % 5];
      r(x - 2, y - 43, 36, 25, steel);
      r(x, y - 41, 33, 21, hour >= 19 || hour < 6 ? '#3d4f78' : '#84b9c6');
      for (let j = 0; j < 6; j++) {
        const h = 4 + ((k * 7 + j * 5 + i) % 10);
        r(x + j * 5, y - 20 - h, 5, h, '#17345366');
        r(x + j * 5 + 1, y - 19 - h, 2, 1, gold);
      }
      r(x + 15, y - 41, 2, 21, steel);
      r(x - 3, y - 44, 38, 3, color);
      r(x - 15, y - 48, 1, 8, ink);
      r(x - 18, y - 40, 7, 3, accent);
      r(x - 20, y - 37, 11, 2, light);
      const glow = ctx.createRadialGradient(x - 15, y - 35, 0, x - 15, y - 35, 20);
      glow.addColorStop(0, '#ffed9999');
      glow.addColorStop(1, '#ffe68600');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 25, y - 48, 31, 33);
      const kind =
        k % 3 === 1 && area?.kind !== 'game'
          ? 'shelf'
          : /arena|games|bowling/.test(floor?.id ?? '')
            ? 'game'
            : /meeting|newsroom|studio/.test(floor?.id ?? '')
              ? 'meeting'
              : /library|warehouse/.test(floor?.id ?? '')
                ? 'shelf'
                : (area?.kind ?? 'lounge');
      bay(r, x, y - 7, color, kind, agent);
      if (agent) actors.push({ x: x - 8, y: y - 7, agent });
    }
  }
  for (let x = left + 18; x < shaft - 36; x += 20) plant(r, x, roof - 4);
  r(shaft - 29, roof - 26, 46, 23, steel);
  r(shaft - 29, roof - 26, 46, 3, '#a0b7c2');
  for (let j = 0; j < 5; j++) r(shaft - 23, roof - 20 + j * 3, 23, 2, ink);
  r(shaft + 9, roof - 44, 2, 18, ink);
  r(shaft + 8, roof - 45, 4, 3, '#ff736e');

  const out = canvas.getContext('2d')!;
  const draw = pixels(out);
  return (time: number) => {
    out.drawImage(backdrop, 0, 0);
    for (const { x, y, agent } of actors) worker(draw, x, y, agent, time);
    if (rain) {
      for (let i = 0; i < 360; i++) {
        const y = (i * 37 + time * (110 + (i % 53))) % height;
        const x = (i * 73 + width - y * 0.16) % width;
        if (y < roof - 10 || x < left || x > shaft + 52) draw(x, y, 1, 4, '#c6e8ff99');
      }
    }
    const step = time / 2.8;
    const t = Math.min(1, (step % 1) * 1.6);
    const travel = (Math.floor(step) + t * t * (3 - 2 * t)) % (2 * (count - 1));
    const stop = count - 1 - Math.abs(travel - count + 1);
    const y = base - Math.round(level * stop) - 2;
    draw(shaft + 15, roof + 1, 2, y - roof - 36, '#8696a9');
    draw(shaft + 4, y - 35, 24, 35, '#84e2df');
    draw(shaft + 6, y - 32, 20, 29, steel);
    draw(shaft + 7, y - 31, 18, 27, gold);
    const door = 9 - Math.round(Math.max(0, Math.sin((Math.PI * ((step % 1) - 0.625)) / 0.375)) * 8);
    draw(shaft + 7, y - 30, door, 26, '#57869e');
    draw(shaft + 25 - door, y - 30, door, 26, '#40627e');
    draw(shaft + 11, y - 33, 10, 2, light);
  };
}

export default function Tower({ floors, agents, rain }: Props) {
  const mixer = useContext(TourAudio)?.mixer;
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let timeout = 0,
      hour = -1;
    let paint: ReturnType<typeof scene> | undefined;
    function tick() {
      window.clearTimeout(timeout);
      if (document.hidden || !canvas.clientWidth || !canvas.clientHeight) return;
      const now = performance.now();
      const current = Number(localHour.format(new Date()));
      if (!paint || hour !== current) {
        hour = current;
        paint = scene(canvas, { floors, agents, rain }, hour);
      }
      mixer?.current?.listen({ x: 500, y: 320, zoom: 1, venue: 'office', outside: false, rain: !!rain });
      paint(motion.matches ? 0 : now / 1000);
      timeout = window.setTimeout(tick, motion.matches ? 60000 : 50);
    }
    const observer = new ResizeObserver(() => {
      paint = undefined;
      tick();
    });
    observer.observe(canvas);
    document.addEventListener('visibilitychange', tick);
    motion.addEventListener('change', tick);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', tick);
      motion.removeEventListener('change', tick);
      window.clearTimeout(timeout);
    };
  }, [floors, agents, rain, mixer]);
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ display: 'block', width: '100%', height: '100%', imageRendering: 'pixelated' }}
    />
  );
}
