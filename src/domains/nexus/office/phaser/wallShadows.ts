import type Phaser from 'phaser';
import type { Obstacle } from '../officeNavigation';
import type { FurnitureShadow } from './furnitureShadow';

export function addWallShadows(
  scene: Phaser.Scene, shadows: FurnitureShadow[], walls: Obstacle[], stretch: number, kind: string,
) {
  // One floor layer per suite, sharing the furniture daylight refresh cadence.
  const graphic = scene.add.graphics().setDepth(-5).setData('officeProp', true);
  const glazed = ['meeting','finance','development','team-office','content','bay','presentation'].includes(kind);
  shadows.push({ graphic, walls, stretch, glazed });
}

export function paintWallShadows(
  g: Phaser.GameObjects.Graphics, walls: Obstacle[], stretch: number, glazed: boolean,
  dx: number, dy: number, strength: number,
) {
  const ink = 0x21182f;
  for (const wall of walls) {
    const left = Math.round((wall.x-wall.w/2)*stretch);
    const right = Math.round((wall.x+wall.w/2)*stretch);
    const top = wall.y-wall.h/2, bottom = wall.y+wall.h/2;
    const front = wall.h===14;
    const side = wall.w<=12;
    if (side) {
      // Cast along the unlit edge of the return, including a short end cap.
      const x = dx>0 ? right : left;
      if (dx) g.fillStyle(ink,.16*strength).fillPoints([
        {x,y:top},{x:x+dx,y:top+dy},{x:x+dx,y:bottom+dy},{x,y:bottom},
      ],true);
      g.fillStyle(ink,.13).fillRect(left-2,top,right-left+4,wall.h);
    }
    const glass = front && glazed && right-left>=15;
    const cast = (a:number,b:number,opacity:number) => {
      g.fillStyle(ink,opacity*strength).fillPoints([
        {x:a,y:bottom},{x:b,y:bottom},{x:b+dx,y:bottom+dy},{x:a+dx,y:bottom+dy},
      ],true);
    };
    cast(left,right,glass ? .055 : .18);
    g.fillStyle(ink,.19).fillRect(left,bottom,right-left,3);
    if (!glass) continue;
    // Transmitted light through each clear pane. Only the mullions cast
    // full-strength shadows, anchored to the panel seams on the façade.
    const count = Math.max(1,Math.round((right-left)/44));
    for (let i=0;i<=count;i++) {
      const x = left+Math.round((right-left)*i/count);
      cast(x-2,x+2,.14);
      if (i===count) continue;
      const w = Math.floor((right-left)/count)-6;
      for(let row=0;row<4;row++){
        g.fillStyle(0xbcfcf1,(.115-.025*row)*(.45+.55*strength))
          .fillRect(x+3+row,bottom+4+row*3,w-row*2,2);
      }
    }
  }
}
