import type Phaser from "phaser";
import { seat } from "./furnitureArt";

type Graphics = Phaser.GameObjects.Graphics;

function activity(g: Graphics, x: number, y: number, w: number, h: number, tick: number, chart: boolean) {
  g.fillStyle(0x74d8e4, 0.07).fillRect(x - 2, y - 2, w + 4, h + 4);
  g.fillStyle(0x183c50).fillRect(x + 2, y + 2, w - 4, h - 5);
  g.fillStyle(0x426179).fillRect(x + 2, y + 2, w - 4, 2);
  g.fillStyle(0xff9780).fillRect(x + 4, y + 2, 2, 1);
  g.fillStyle(0xe0b16b).fillRect(x + 7, y + 2, 2, 1);
  g.fillStyle(0x7fe2d4).fillRect(x + 10, y + 2, 2, 1);
  g.fillStyle(0x284758).fillRect(x + 2, y + 4, 4, h - 7);
  g.fillStyle(0x7fffe9).fillRect(x + w - 6, y + h - 2, 2, 1);
  if (chart) {
    const heights = [4, 6, 4, 7, 9, 7];
    for (let i = 0; i < heights.length; i++) {
      const bar = heights[(i + Math.floor(tick / 5)) % heights.length];
      g.fillStyle(bar === 9 ? 0xe0b16b : 0x53c6c7).fillRect(x + 8 + i * 4, y + h - 4 - bar, 3, bar);
    }
  } else {
    const colors = [0x70dfdf, 0x99aedf, 0x83c6af, 0xe0b16b];
    const rows = Math.floor((h - 8) / 3);
    for (let i = 0; i < rows; i++) {
      const left = x + 8 + (i % 3) * 2;
      const top = y + 6 + i * 3;
      const length = w - 22 - (i % 3) * 3;
      const typing = i === rows - 1;
      const pixels = typing ? Math.min(length, 1 + 2 * (tick % 14)) : length;
      g.fillStyle(colors[(i + Math.floor(tick / 14)) % colors.length]).fillRect(left, top, 4, 2);
      g.fillStyle(0x72adbd).fillRect(left + 6, top, pixels, 2);
      if (typing && tick % 6 < 4) g.fillStyle(0xffebbc).fillRect(left + 7 + pixels, top, 1, 2);
    }
  }
}

/** Render in the same 100 × 74 coordinate system as drawStation, with the chair free to roll out. */
export function paintStation(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  model: string,
  working: boolean,
  seated: number,
  time: number,
  rotationDegrees = 0,
  role = "",
  published = false,
  owner = "",
) {
  const scale = width / 100;
  g.save().translateCanvas(x, y);
  if (rotationDegrees) g.rotateCanvas((rotationDegrees * Math.PI) / 180);
  g.scaleCanvas(scale, scale).translateCanvas(-50, -37);
  const analyst = /financ|analis|analytics|dados|vendas|gestão|econom/.test(role);
  if (working) {
    const tick = Math.floor((time + Math.abs(x + y) * 3) / 185);
    if (model === "laptop") activity(g, 33, 10, 34, 19, tick, analyst);
    else if (model === "dual-monitor") {
      activity(g, 15, 2, 34, 22, tick, false);
      activity(g, 51, 2, 34, 22, tick, true);
    } else activity(g, 28, 2, 44, 22, tick, analyst);
    g.fillStyle(0x7cd9dd, 0.12).fillRect(33, 28, 34, 10);
  }
  if (role === "studio") {
    g.lineStyle(3, 0x292536).lineBetween(91, 31, 82, 7).lineBetween(82, 7, 67, 13);
    g.fillStyle(0x1e263a).fillRoundedRect(62, 11, 9, 16, 4);
    g.fillStyle(0x95b1c5).fillRect(63, 14, 7, 5);
    g.fillStyle(0xf7625f).fillCircle(66, 23, 1.5);
    g.fillStyle(0x192837).fillRect(34, 5, 24, 15);
    for (let i = 0; i < 10; i++)
      g.fillStyle(i % 2 ? 0x65fadc : 0x86bfea).fillRect(36 + i * 2, 10 - (i % 3), 1, 3 + (i % 5));
  } else if (/design|arte|criativ|conteúdo|ilustra|gráfic|visual/.test(role)) {
    g.fillStyle(0x233748).fillRoundedRect(29, 26, 35, 13, 2);
    g.fillStyle(0x99def7).fillRect(33, 28, 28, 9);
    g.fillStyle(0x6560a1).fillTriangle(35, 36, 43, 29, 54, 36);
    g.fillStyle(0xff957d).fillCircle(53, 31, 2);
    const tip = working ? Math.round(5 * Math.sin(time / 600)) : 0;
    g.lineStyle(2, 0xfff7da).lineBetween(55 + tip, 35, 66 + tip, 26);
    [0xf98975, 0xf8da88, 0x5173ac].forEach((color, i) => g.fillStyle(color).fillCircle(78 + 5 * i, 35, 2));
  } else if (analyst) {
    // Compact thermal report printer beside the workstation.
    g.fillStyle(0x384052).fillRoundedRect(4, 17, 22, 18, 2);
    g.fillStyle(0xbcd0d4).fillRect(6, 19, 18, 12);
    g.fillStyle(0x172934).fillRect(8, 23, 14, 3);
    const feed = working ? Math.floor(time / 430) % 12 : 4;
    g.fillStyle(0xfff1d6).fillRect(9, 25, 12, feed);
    for (let i = 1; i < feed; i += 3) g.fillStyle(0x526a80).fillRect(11, 25 + i, 8, 1);
  }
  if (owner) {
    const variant = Array.from(owner).reduce((n,c)=>n+c.charCodeAt(0),0)%3;
    g.fillStyle(0x192435,0.45).fillEllipse(12,36,15,5);
    if (variant === 0) {
      g.fillStyle(0xbd775d).fillRect(8,29,8,7);
      g.fillStyle(0x468771).fillCircle(9,27,4).fillCircle(15,26,4);
      g.fillStyle(0x91cc78).fillCircle(12,23,4);
    } else if (variant === 1) {
      g.fillStyle(0xe1bc88).fillRect(6,24,12,12);
      g.fillStyle(0x427280).fillRect(7,25,10,9);
      g.fillStyle(0xffdb92).fillCircle(14,28,2);
      g.fillStyle(0x83c99d).fillTriangle(7,34,11,28,16,34);
    } else {
      g.lineStyle(2,0xf0cc98).strokeCircle(17,32,3);
      g.fillStyle(0xffd2a0).fillRoundedRect(8,27,8,9,2);
      g.fillStyle(0x5f362a).fillEllipse(12,28,6,3);
    }
  }
  if (published && /design|arte|criativ|conteúdo|marketing|social/.test(role)) {
    g.fillStyle(0x16454b).fillRect(38,9,23,10);
    g.lineStyle(2,0x73ffbd).lineBetween(45,13,48,16).lineBetween(48,16,54,10);
  }
  const amount = Math.max(0, Math.min(seated, 1));
  const pull = amount * amount * (3 - 2 * amount);
  const cy = 42 + Math.round(pull * 14);
  g.translateCanvas(50, cy + 14).rotateCanvas(-0.52 * (1 - pull));
  seat(g, 0, -14, true);
  g.restore();
}
