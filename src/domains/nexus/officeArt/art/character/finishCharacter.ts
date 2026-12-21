import type { CharacterFrameRequest } from '../api';
import { mix, parseColor, type Ramp } from '../core/color';
import { PixelBuf } from '../core/pixbuf';
import type { HeadView } from './hair';

export const CHAR_W = 32;
export const CHAR_H = 48;
export const CHAR_AX = 16;
export const CHAR_AY = 44;

interface Skeleton {
  ub: number;
  hd: number;
  lean: number;
  view: HeadView;
  seated: boolean;
  eyes: string;
}
interface Colors {
  hair: Ramp;
  skin: Ramp;
  top: Ramp;
  shoes: Ramp;
  eyeTop: string;
  mouth: string;
}

function colorIds(colors: string[]) {
  return new Set(
    colors.map((color) => {
      const [r, g, b] = parseColor(color);
      return (r << 16) | (g << 8) | b;
    }),
  );
}

function fabric(style: CharacterFrameRequest['appearance']['pattern'], x: number, y: number) {
  switch (style) {
    case 'stripe':
      return y === 2 || y === 5;
    case 'check':
      return y % 4 === 0 || x % 4 === 0;
    case 'dots':
      return (x + (y % 6 === 0 ? 2 : 0)) % 4 === 0 && y % 3 === 0;
    case 'sports':
      return Math.abs(x) === 4 || y === Math.abs(x) - 1;
    default:
      return false;
  }
}

// Resolve em coordenadas do sprite final para manter padrões, reflexos e contornos de um pixel.
export function finishCharacter(source: PixelBuf, req: CharacterFrameRequest, rig: Skeleton, colors: Colors) {
  const a = req.appearance;
  const out = new PixelBuf(CHAR_W, CHAR_H);
  const scale = a.height === 'tall' ? 1.49 : a.height === 'short' ? 1.23 : 1.36;
  const bounds = source.bounds();
  const height = Math.min(scale, (CHAR_AY - 2) / (31 - (bounds?.y ?? 0)));
  const bodyWidth = a.build === 'broad' ? 1.52 : a.build === 'slim' ? 1.17 : 1.34;
  const jaw = a.face === 'oval' ? 1.17 : a.face === 'square' ? 1.46 : 1.32;
  const diagonal = req.dir === 'up-left' || req.dir === 'down-left';
  const moving = req.pose === 'walk' || req.pose === 'run';
  const sway = moving ? [0, 1, 1, 0, 0, -1, -1, 0][Math.abs(Math.floor(req.frame)) % 8] : 0;
  const hair = colorIds(Object.values(colors.hair));
  const top = colorIds([colors.top.base, colors.top.dk, colors.top.lt]);
  const eyes = colorIds([colors.eyeTop]);
  const shoes = colorIds([colors.shoes.base, colors.shoes.lt]);
  const streak = mix(a.hair, a.topAccent, 0.72);
  const faded = mix(a.hair, a.skin, 0.52);
  const weave = mix(a.top, a.topAccent, a.pattern === 'check' ? 0.5 : 0.82);
  const headY = rig.ub + rig.hd;
  const brow = mix(a.hair, '#292331', 0.55);
  const src = new Uint32Array(source.data.buffer);
  const dst = new Uint32Array(out.data.buffer);

  for (let y = 0; y < CHAR_H; y++) {
    const sy = Math.floor(31 + (y + 0.5 - CHAR_AY) / height);
    if (sy < 0 || sy >= source.h) continue;
    const row = sy - headY;
    const head = row < 18;
    const offset = diagonal ? (head ? -2 : sy - rig.ub < 24 ? -1 : 0) : 0;
    const width = head ? (row > 10 ? jaw : 1.34) : diagonal ? bodyWidth * 0.92 : bodyWidth;
    const eyeShift = req.gesture === 'lookLeft' ? -1 : req.gesture === 'lookRight' ? 1 : 0;
    for (let x = 0; x < CHAR_W; x++) {
      const local = x - CHAR_AX - offset;
      // Na diagonal a face gira dentro da silhueta, expondo uma têmpora.
      const turn = diagonal && row >= 10 && row < 18 && local >= -7 && local < 6;
      const shift = turn && rig.view === 'down' ? Math.min(2, Math.max(0, 6 - local)) : 0;
      const sx = Math.floor(12 + (local + shift + 0.5) / width);
      if (sx < 0 || sx >= source.w) continue;
      const i = sy * source.w + sx;
      if (!source.data[4 * i + 3]) continue;
      const key = (source.data[4 * i] << 16) | (source.data[4 * i + 1] << 8) | source.data[4 * i + 2];
      const locks = row <= 18 && hair.has(key);
      const dx = locks && row < 8 ? x + sway : x;
      if (dx < 0 || dx >= CHAR_W) continue;
      dst[y * CHAR_W + dx] = src[i];
      if (locks) {
        if (a.hairVariant === 'streak' && Math.abs(local + 3 + Math.floor(row / 4)) <= 1)
          out.set(dx, y, streak);
        if (a.hairVariant === 'fade' && (row > 8 || Math.abs(local) >= 7)) out.set(dx, y, faded);
        if (row < 9 && !source.alpha(sx, sy - 1) && local < 3) out.set(dx, y, colors.hair.hi);
      } else if (row === 13 && eyes.has(key) && rig.eyes === 'open') {
        out.set(x + eyeShift, y, colors.eyeTop);
        if (x % 2 === 0 && sy !== Math.floor(31 + (y - 0.5 - CHAR_AY) / height)) out.set(x, y, '#f6f2e9');
      } else if (sy >= 19 + rig.ub && sy <= 23 + rig.ub && top.has(key)) {
        if (fabric(a.pattern, local, y - Math.round(CHAR_AY + (rig.ub - 13) * height))) out.set(x, y, weave);
      } else if (sy >= 27 && shoes.has(key) && !source.alpha(sx - 1, sy)) {
        out.set(x, y, '#faf1de');
      }
    }
  }

  if (rig.view !== 'up' && a.accessory !== 'sunglasses') {
    const cx = CHAR_AX + Math.round(rig.lean * jaw) - (diagonal ? 4 : 0);
    const browY = Math.round(CHAR_AY + (headY - 18) * height) - 1;
    const mouth = Math.round(CHAR_AY + (headY - 15) * height);
    const side = rig.view === 'side';
    if(req.expression==='sleepy' && req.pose==='stretch'){
      const mx=cx-(side?6:0);
      out.hline(mx-1,mx+1,mouth,colors.mouth);
      out.hline(mx-1,mx+1,mouth+1,colors.mouth);
      out.set(mx,mouth+2,colors.mouth);
    }
    for (const sign of side ? [-1] : [-1, 1]) {
      const bx = cx + (side ? -5 : Math.round(sign * 2.5 * jaw));
      switch (req.expression) {
        case 'angry':
          out.set(bx - sign, browY, brow);
          out.set(bx, browY - 1, brow);
          break;
        case 'worried':
          out.set(bx, browY, brow);
          out.set(bx - sign, browY - 1, brow);
          break;
        case 'focused':
          out.hline(bx - 1, bx + 1, browY, brow);
          break;
        case 'curious':
          out.hline(bx - 1, bx + 1, browY - (sign === -1 ? 2 : 0), brow);
          break;
        case 'surprised':
          out.hline(bx - 1, bx + 1, browY - 2, brow);
          break;
        case 'proud':
          out.set(cx + (side ? -5 : sign * 2), mouth - 1, colors.mouth);
          break;
      }
    }
  }
  out.outline();
  out.shadow(CHAR_AX, CHAR_AY - 0.5, rig.seated ? 6 : 8, 2, '#16162f', 0.26);
  return out;
}
