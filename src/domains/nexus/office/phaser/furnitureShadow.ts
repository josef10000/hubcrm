import { paintWallShadows } from './wallShadows';
import type { Obstacle } from '../officeNavigation';
import type Phaser from 'phaser';

export type FurnitureShadow = {
  graphic: Phaser.GameObjects.Graphics;
  signature?: number;
} & (
  | { width: number; height: number; round: boolean }
  | { walls: Obstacle[]; stretch: number; glazed: boolean }
);

// Draw on the floor layer so a cast shadow never darkens a passing actor.
export function paintFurnitureShadow(s: FurnitureShadow, sun: number, strength: number) {
  const dx=Math.round(sun*strength*('walls' in s ? 21 : Math.min(28,s.height*.35)));
  const dy=Math.round(6+strength*('walls' in s ? 12 : Math.min(20,s.height*.24)));
  const signature=dx*10000+dy*100+Math.round(strength*40);
  if(s.signature===signature)return;
  s.signature=signature;
  const g=s.graphic.clear();
  if ('walls' in s) return paintWallShadows(g,s.walls,s.stretch,s.glazed,dx,dy,strength);
  const w=s.width*.39;
  g.fillStyle(0x20182f,.15).fillEllipse(0,0,w*2.1,Math.min(19,s.height*.35));
  const color=0x211934;
  g.fillStyle(color,.06+strength*.14);
  if(s.round) {
    g.fillEllipse(dx*.55,dy*.5,w*2,dy+8);
    return;
  }
  g.fillPoints([{x:-w,y:-3},{x:w,y:-3},{x:w+dx,y:dy},{x:-w+dx,y:dy}],true);
  g.fillStyle(color,.035+strength*.05);
  for(const x of [-w,w])g.fillEllipse(x+dx,dy,7,5);
}
