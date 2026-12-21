import { cycle, half, travel } from './streetClock';

type Paint = (x: number, y: number, w: number, h: number, color: string) => void;
const ink = '#182438',
  cream = '#fff7d4',
  skin = '#f1b17d',
  green = '#2b957a';
const clamp = (x: number) => Math.max(0, Math.min(1, x));

// All exchanges finish before the light changes. Travel stays on the same clock
// as the stop line and zebra stripes. Customer positions are in vehicle space.
export function servicePhase(t: number, swap: boolean, id: number) {
  const clock = t + (swap ? half : 0);
  const block = Math.floor(clock / cycle);
  const elapsed = (clock % cycle) - travel;
  if (elapsed < 0.85 || elapsed > 6.65 || (id + block) % 3 === 1) return;
  const age = (elapsed - 0.85) / 5.8;
  return {
    age,
    approach: clamp(age * 3),
    retreat: clamp((age - 0.66) * 3),
    door: clamp(Math.min(age - 0.21, 0.72 - age) * 9),
  };
}

export function collectionShift(hour: number) {
  return (hour >= 5 && hour < 9) || (hour >= 20 && hour < 23);
}
export function visit(
  r: Paint,
  role: 'taxi' | 'bike' | 'collection',
  phase: ReturnType<typeof servicePhase>,
  dir: number,
  t: number,
) {
  const trash = role === 'collection';
  if (trash) {
    r(-11, -13, 13, 12, green);
    r(-12, -14, 15, 2, '#99dbc0');
    r(-11, -5, 14, 2, cream);
    r(-11, -12, 2, 10, ink);
    r(-10, -11, 1, 8, '#ffae37');
    r(-5, -10, 5, 4, cream);
    r(6, -12, 3, 3, Math.sin(t * 11) > 0 ? '#ffb839' : '#c66e21');
  }
  if (!phase) return;
  const { age, approach, retreat, door } = phase;
  const taxi = role === 'taxi';
  if (taxi && door > 0) {
    r(-7, -7, 5, 6, ink);
    r(-7 - door * 3, -7 + door * 2, 4, 6, '#ffb933');
    r(-7 - door * 3, -7 + door * 2, 4, 3, '#5380a3');
  }
  if (taxi && age > 0.51) return;
  const walk = taxi ? clamp(age * 2.15) : approach - retreat;
  const distance = 1 - walk;
  const x = (trash ? -15 : taxi ? -5 : 8) - dir * distance * 5;
  const y = distance * 9;
  const step = distance > 0 ? Math.sin(t * 13) : 0;
  r(x - 2, y, 6, 1, '#14233266');
  for (const side of [-1, 1]) r(x + side, y - 3, 1, 3 + side * step, ink);
  r(x - 2, y - 7, 5, 5, trash ? '#fc8d32' : taxi ? '#b25899' : '#399baf');
  r(x - 1, y - 10, 3, 3, skin);
  r(x - 2, y - 11, 5, 2, trash ? green : ink);
  if (trash) {
    r(x - 2, y - 5, 5, 1, cream);
    const lift = Math.sin((door * Math.PI) / 2);
    r(x + 2, y - 6 - 6 * lift, 4, 5, ink);
    r(x + 2, y - 7 - 6 * lift, 5, 1, '#92cf84');
  } else if (!taxi) {
    const handoff = clamp((age - 0.33) * 4);
    const bx = -6 + (x + 4) * handoff;
    r(bx, -10 + handoff * (y + 4), 5, 4, '#ce7736');
    r(bx + 2, -10 + handoff * (y + 4), 1, 3, cream);
  }
}

export function pet(r: Paint, dir: number, step: number, t: number, rest: boolean) {
  const d = dir;
  for (let i = 1; i < 6; i++) r(d * i, -4 + Math.sin(i * 0.47) * 1.5, 1, 1, '#925439');
  r(d * 7 - 3, 1, 7, 1, '#12243352');
  r(d * 7 - 3, -3, 6, 3, '#995631');
  r(d * 9 - 2, -5, 4, 4, '#eb995c');
  r(d * 9 - 1, -6, 2, 2, '#66331d');
  r(d * 11, -4, 1, 1, ink);
  r(d * 8, -3, 1, 2, '#2bd3d8');
  for (const k of [-1, 1]) r(d * (7 + k * 2), -1, 1, 2 + (rest ? 0 : k * step), '#713e22');
  r(d * 4, -4 + Math.sin(t * 9), 1, 2, '#cf8243');
}
