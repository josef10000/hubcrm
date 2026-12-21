import type Phaser from "phaser";
import { opening } from "./officePlan";

// Smooth departure and braking even if the proximity sensor reverses direction.
export function doorTravel(open:number){
  const phase=Math.max(0,Math.min(1,open));
  return phase*phase*(3-2*phase);
}

export function paintDoor(g: Phaser.GameObjects.Graphics, openness: number, stretch: number) {
  const span = Math.round(opening * stretch);
  const travel=doorTravel(openness);
  const width = Math.round(span * (1 - travel));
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
  if (travel>0) {
    const gap=span-width;
    // A reflected strip of corridor light grows with the gap between leaves.
    for(let row=0;row<4;row++){
      const half=gap+row*2;
      g.fillStyle(0xffe7b6,(.19-row*.04)*travel).fillRect(-half,3+row*3,half*2,3);
    }
  }
  for (const side of [-1, 1]) {
    const post = side * span;
    g.fillStyle(0x352f39).fillRect(post - 4, -31, 8, 34);
    g.fillStyle(0xc58854).fillRect(post - 2, -29, 4, 29);
    g.fillStyle(openness ? 0x72f5bf : 0xffcc78).fillRect(post - 2, -23, 4, 4);
    if(travel>0){
      g.fillStyle(0x69ecd6,.13*travel).fillEllipse(post,-21,16,14);
      g.fillStyle(0x94f7dd,.8*travel).fillRect(post-1,-21,2,18);
    }
    if (width < 3) continue;
    const left = side < 0 ? -span : span - width;
    g.fillStyle(0x253047, 0.21).fillRect(left + 1, 4, width - 1, 4);
    for (let row=0;row<3;row++) {
      g.fillStyle(0xa5ddd9,.14-row*.04).fillRect(left,7+row*3,width,2);
      g.fillStyle(0x28354b,.18-row*.05).fillRect(side<0 ? left+width-2 : left,5+row*3,2,3);
    }
    g.fillStyle(0x233b47, 0.34).fillRect(left, -30, width, 31);
    g.fillStyle(0x76a3ac, 0.28).fillRect(left + 2, -28, width - 3, 26);
    g.fillStyle(0xb2d6d2).fillRect(left + 2, -27, width - 3, 3);
    g.fillStyle(0x547788,.56).fillRect(left + 2, -9, width - 3, 6);
    for (let i = 0; i < 12 && i + 12 < width; i++)
      g.fillStyle(0xe5fcf4, 0.42).fillRect(left + width - i - 6, -24 + i, 4, 1);
    g.fillStyle(0xc2e4df, 0.65).fillRect(left + 1, -13, width - 2, 2);
    const leading=side*(span-width);
    // Both handles and safety markings ride the moving edges. Never draw
    // hardware through the jamb when a panel slides into its pocket.
    g.fillStyle(0x172535).fillRect(leading+(side<0?-2:0),-30,2,30);
    for(let dx=10;dx<width-4;dx+=12){
      g.fillStyle(0xcce3db,.78).fillRect(leading+side*dx-2,-7,4,2);
    }
    if (width > 8){
      const handle=leading+side*5;
      g.fillStyle(0x413a43).fillRect(handle-2,-19,4,12);
      g.fillStyle(0xf6cd86).fillRect(handle-1,-18,2,10);
      g.fillStyle(0xffecb9).fillRect(handle-1,-18,1,6);
    }
  }
}
