import type Phaser from "phaser";
import { opening } from "./officePlan";

export function paintDoor(g: Phaser.GameObjects.Graphics, openness: number, stretch: number) {
  const span = Math.round(opening * stretch);
  const width = Math.round(span * (1 - openness));
  g.clear()
    .fillStyle(0x43383a)
    .fillRect(-span, -2, span * 2, 4);
  g.fillStyle(0xe7bb7c).fillRect(-span, -2, span * 2, 1);
  for (const side of [-1, 1]) {
    const post = side * span;
    g.fillStyle(0x352f39).fillRect(post - 4, -31, 8, 34);
    g.fillStyle(0xc58854).fillRect(post - 2, -29, 4, 29);
    g.fillStyle(openness ? 0x72f5bf : 0xffcc78).fillRect(post - 2, -23, 4, 4);
    if (width < 3) continue;
    const left = side < 0 ? -span : span - width;
    g.fillStyle(0x233b47).fillRect(left, -30, width, 31);
    g.fillStyle(0x76a3ac).fillRect(left + 2, -28, width - 3, 26);
    g.fillStyle(0xb2d6d2).fillRect(left + 2, -27, width - 3, 3);
    g.fillStyle(0x547788).fillRect(left + 2, -9, width - 3, 6);
    for (let i = 0; i < 12 && i + 12 < width; i++)
      g.fillStyle(0xe5fcf4, 0.42).fillRect(left + width - i - 6, -24 + i, 4, 1);
    g.fillStyle(0xf6cd86).fillRect(side * (span - width + 3) - 1, -17, 2, 9);
  }
}
