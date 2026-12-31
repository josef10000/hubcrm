import { hubMotion } from '@shared/motion/hubMotion';
import type Phaser from "phaser";
import type { Point } from "../officeNavigation";

export function paintLift(g: Phaser.GameObjects.Graphics, point: Point, stretch: number, open: number) {
  // Ease the drawing only. Traffic and collision timing stay authoritative.
  if (open > 0 && open < 1) open = hubMotion()?.value('sweep',open) ?? open;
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

/** Pedestrian gateway. Its footprint matches the common transfer landing. */
export function paintGate(g: Phaser.GameObjects.Graphics, point: Point, stretch: number, open: number) {
  g.clear();
  const x=Math.round(point.x*stretch),y=point.y;
  const rect=(dx:number,dy:number,w:number,h:number,color:number)=>
    g.fillStyle(color).fillRect(x+dx,y+dy,w,h);
  const leaf=Math.round(25*(1-open));
  for(const sign of [-1,1]){
    const u=sign*29;
    rect(u-5,-32,11,36,0x302e36);
    rect(u-4,-30,8,32,0x985a3c);rect(u-3,-29,2,30,0xe3a062);
    rect(u-6,-34,13,6,0x563933);rect(u-5,-33,11,2,0xf5d694);
    rect(u-4,-43,9,9,0x293447);rect(u-3,-42,7,7,0xffdd83);
    rect(u-6,-46,13,4,0x284142);rect(u-3,-48,7,2,0x507069);
    for(let i=0;i<5;i++){
      const px=u+sign*(6+i*3),py=-i%3*3;
      rect(px-5,py-13,10,13,0x214c49);rect(px-4,py-15,8,7,0x58934f);
      rect(px-3,py-14,5,2,i%3?0x94bb5e:0xffc695);
    }
    if(leaf<2)continue;
    const side=sign<0?-25:25-leaf;
    rect(side,-23,leaf,19,0x513c35);rect(side,-21,leaf,15,0x976649);
    for(let j=0;j<leaf-2;j+=5)rect(side+j,-25,3,21,0xd09b60);
    rect(side,-20,leaf,2,0x573b37);rect(side,-9,leaf,2,0x573b37);
    rect(sign<0?side+leaf-2:side,-16,2,3,0xf5c77a);
  }
}
