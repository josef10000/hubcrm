import type Phaser from "phaser";
import type { Point } from "../officeNavigation";

export function paintLift(g: Phaser.GameObjects.Graphics, point: Point, stretch: number, open: number) {
  const x = Math.round(point.x * stretch),
    y = point.y;
  const r = (dx: number, dy: number, w: number, h: number, color: number) =>
    g.fillStyle(color).fillRect(x + dx, y + dy, w, h);
  g.clear();
  const scale = y === 624 ? 0.84 : 1;
  g.setScale(1, scale).setY(y * (1 - scale));
  r(-31, -61, 62, 6, 0x283644);
  r(-29, -60, 58, 3, 0xb7c6c0);
  r(-12, -65, 24, 9, 0x263640);
  r(-7, -62, 5, 3, open > 0 ? 0x59efb1 : 0xe8b25a);
  r(2, -62, 5, 3, 0x91c9ce);
  // Keep the interior dark and let the moving shutters physically reveal the passenger.
  if(open>0){
    const half=Math.round(open*25);
    r(-half,-55,half*2,3,0xffda94);
    g.fillStyle(0xffcf7e,.16*open).fillPoints([
      {x:x-half,y},{x:x+half,y},{x:x+half+8,y:y+12},{x:x-half-8,y:y+12},
    ],true);
  }
  r(-31, -2, 62, 4, 0x505e60);
  r(-29, -2, 58, 1, 0xcedcd0);
  for (const side of [-1, 1]) {
    const post = side < 0 ? -31 : 25;
    r(post, -56, 6, 55, 0x293448);
    r(post + 1, -55, 4, 52, 0xa3b6ba);
    const width = Math.round((1 - open) * 25);
    if (width) {
      const left = side < 0 ? -25 : 25 - width;
      r(left, -55, width, 53, 0x425968);
      if (width > 2) r(left + 1, -55, width - 2, 50, 0x92abb0);
      if (width > 6) r(left + 3, -55, 3, 50, 0xb2cacf);
      if(width>10){
        for(let line=0;line<width-5;line++){
          r(left+2+line,-21-line,1,4,0xb7cbd0);
          r(left+2+line,-15-line,1,1,0xb7cbd0);
        }
      }
    }
  }
  r(25, -35, 6, 13, 0x2d3847);
  r(27, -32, 2, 3, 0xffd589);
  r(27, -26, 2, 2, 0x7cd1de);
}
