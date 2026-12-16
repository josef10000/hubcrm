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
) {
  const scale = width / 100;
  g.save().translateCanvas(x, y);
  if (rotationDegrees) g.rotateCanvas((rotationDegrees * Math.PI) / 180);
  g.scaleCanvas(scale, scale).translateCanvas(-50, -37);
  if (working) {
    const tick = Math.floor((time + Math.abs(x + y) * 3) / 185);
    if (model === "laptop") activity(g, 33, 10, 34, 19, tick, false);
    else if (model === "dual-monitor") {
      activity(g, 15, 2, 34, 22, tick, false);
      activity(g, 51, 2, 34, 22, tick, true);
    } else activity(g, 28, 2, 44, 22, tick, false);
    g.fillStyle(0x7cd9dd, 0.12).fillRect(33, 28, 34, 10);
  }
  const amount = Math.max(0, Math.min(seated, 1));
  const pull = amount * amount * (3 - 2 * amount);
  const cy = 42 + Math.round(pull * 14);
  g.translateCanvas(50, cy + 14).rotateCanvas(-0.52 * (1 - pull));
  seat(g, 0, -14, true);
  g.restore();
}
