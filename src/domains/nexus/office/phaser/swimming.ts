import type Phaser from 'phaser';
import type { Facing } from '../../officeArt/art/api';

const smooth = (v: number) => {
  const u = Math.min(1, Math.max(0, v));
  return u * u * (3 - 2 * u);
};
/** Local excursion from the reserved ladder. The navigation grid stays dry.
 * Follow the lower lane, turn at both walls and exit at the same ladder. */
export function swimFrame(time: number, footX: number, footY: number, stretch: number) {
  const entry = smooth(Math.min(time, 24000 - time) / 2800);
  const legs = [
    [2800, 296],
    [9400, 556],
    [18900, 186],
    [21200, 296],
  ] as const;
  const leg = legs.findIndex(([until]) => until > time);
  const i = leg > 0 ? leg : 1;
  const [t0, x0] = legs[i - 1],
    [t1, x1] = legs[i];
  const u = Math.min(1, Math.max(0, (time - t0) / (t1 - t0)));
  const stroke = time / 215;
  const progress = 0.65 * u + 0.35 * smooth(u);
  const x = (time >= 21200 ? 296 : x0 + (x1 - x0) * progress) * stretch;
  const dir: Facing = time < 2800 ? 'up' : time > 21200 ? 'down' : x1 > x0 ? 'right' : 'left';
  // The waterline cuts the character at shoulder height.
  return {
    x: footX + (x - footX) * entry,
    y: footY + (352 + Math.sin(stroke) * 1.6 - footY) * entry,
    dir,
    depth: smooth((entry - 0.35) / 0.65),
    stroke,
  };
}
export function swimWake(g: Phaser.GameObjects.Graphics, s: ReturnType<typeof swimFrame>, skin: string) {
  if (s.depth <= 0) return;
  const sign = s.dir === 'left' ? -1 : 1;
  const y = s.y - 18 * s.depth;
  g.lineStyle(1, 0xc4f8ff, 0.75 * s.depth).strokeEllipse(s.x, y, 30 + Math.sin(s.stroke) * 4, 9);
  if (s.depth < 0.99) return;
  const tone = Number.parseInt(skin.replace('#', ''), 16);
  for (const side of [-1, 1]) {
    const f = s.stroke + (side * Math.PI) / 2;
    const dx = sign * Math.cos(f) * 15;
    const h = Math.max(0, Math.sin(f));
    if (h > 0.1) g.lineStyle(3, tone, h).lineBetween(s.x, y + side * 3, s.x + dx, y + side * 6 - h * 4);
    for (let i = 0; i < 4; i++) {
      const age = (s.stroke * 0.22 + i / 4) % 1;
      g.fillStyle(0xe3ffff, (1 - age) * 0.8).fillEllipse(
        s.x - sign * (7 + age * 28),
        y + side * (4 + age * 5),
        4,
        2,
      );
    }
  }
}
