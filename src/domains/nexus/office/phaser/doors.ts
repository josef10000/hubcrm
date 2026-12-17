import type Phaser from "phaser";
import { opening } from "./officePlan";

export function paintDoor(g: Phaser.GameObjects.Graphics, openness: number, stretch: number) {
  const span = Math.round(opening * stretch);
  const width = Math.round(span * (1 - openness));
  g.clear()
    .fillStyle(0x43383a)
    .fillRect(-span, -2, span * 2, 4);
  g.fillStyle(0xe7bb7c).fillRect(-span, -2, span * 2, 1);
  // Recessed glass slider with double track, floor reflection and proximity sensor.
  g.fillStyle(0x181625, 0.29).fillRect(-span, 2, 2 * span, 4);
  g.fillStyle(0xcdebea, 0.14).fillRect(-span, 6, 2 * span, 2);
  g.fillStyle(0x263544, 0.96).fillRect(-span - 3, -34, 2 * span + 6, 4);
  g.fillStyle(0xc6aba0, 0.95).fillRect(-span - 3, -34, 2 * span + 6, 1);
  g.fillStyle(0x151e30).fillRect(-8, -36, 16, 7);
  g.fillStyle(openness ? 0x77e7cb : 0xf2c383).fillRect(-4, -34, 8, 2);
  for (const side of [-1, 1]) {
    const post = side * span;
    g.fillStyle(0x352f39).fillRect(post - 4, -31, 8, 34);
    g.fillStyle(0xc58854).fillRect(post - 2, -29, 4, 29);
    g.fillStyle(openness ? 0x72f5bf : 0xffcc78).fillRect(post - 2, -23, 4, 4);
    if (width < 3) continue;
    const left = side < 0 ? -span : span - width;
    g.fillStyle(0x253047, 0.21).fillRect(left + 1, 4, width - 1, 4);
    g.fillStyle(0x233b47, 0.88).fillRect(left, -30, width, 31);
    g.fillStyle(0x76a3ac, 0.71).fillRect(left + 2, -28, width - 3, 26);
    g.fillStyle(0xb2d6d2).fillRect(left + 2, -27, width - 3, 3);
    g.fillStyle(0x547788).fillRect(left + 2, -9, width - 3, 6);
    for (let i = 0; i < 12 && i + 12 < width; i++)
      g.fillStyle(0xe5fcf4, 0.42).fillRect(left + width - i - 6, -24 + i, 4, 1);
    g.fillStyle(0xc2e4df, 0.65).fillRect(left + 1, -13, width - 2, 2);
    if (width > 8) g.fillStyle(0xf6cd86).fillRect(side * (span - width + 3) - 1, -17, 2, 9);
  }
}
