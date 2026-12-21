import type Phaser from 'phaser';

// Positive velocity faces right, independently of which side of the mat the pet is on.
export function clubMotion(i:number,t:number,active:boolean){
  const phase=t+1700*i;
  const u=active?(t%4300)/4300:0;
  const angle=(u-.12)*Math.PI*1.15;
  const chase=Math.max(0,Math.sin(angle));
  if(active&&i>1)return {dx:i===2?6:-6,dy:0,dir:i===2?-1:1,moving:false,u,chase};
  if(active&&i===0)return {dx:-93*chase,dy:-52*chase,dir:Math.cos(angle)>0?-1:1,moving:chase>0,u,chase};
  const p=active?t/330:phase/1800;
  return {dx:Math.sin(p)*(active?46:40),dy:active?-Math.abs(Math.sin(p))*14:0,
    dir:Math.cos(p)>=0?1:-1,moving:Math.abs(Math.cos(p))>.09,u,chase};
}

export function parkMotion(i:number,time:number,active:boolean){
  const playing=active&&i<2;
  const phase=playing?time/690:time/2300+i*1.4;
  const moving=playing||!active;
  return {phase,dx:moving?Math.sin(phase)*(playing?45:9):0,
    dir:moving?(Math.cos(phase)>=0?1:-1):i===3?1:-1,
    stride:moving?Math.cos(phase)*Math.sin(time/(playing?80:150)):0};
}


// The walking companion stays on the actor's graphics layer, including turns in the aisle.
export function paintPetWalk(g: Phaser.GameObjects.Graphics,x:number,y:number,dir:string,time:number,moving:boolean){
  const side=dir.endsWith('left')?-1:1;
  const cx=x+side*26,cy=y+3;
  const step=moving?Math.round(Math.sin(time/95)*3):0;
  g.lineStyle(1.5,0xba5743).lineBetween(x+side*7,y-15,cx,cy-6);
  g.fillStyle(0x202135,.23).fillEllipse(cx,cy,24,6);
  for(const s of [-1,1])g.fillStyle(0x764237).fillRect(cx+s*5-2,cy-6,4,6+s*step);
  g.lineStyle(3,0xa1593f).lineBetween(cx-side*6,cy-7,cx-side*12,cy-10+Math.sin(time/130)*3);
  g.fillStyle(0xc97843).fillEllipse(cx,cy-7,18,10).fillCircle(cx+side*7,cy-12,6);
  g.fillStyle(0x693641).fillEllipse(cx+side*4,cy-13,5,9);
  g.fillStyle(0xffe0ba).fillEllipse(cx+side*11,cy-10,7,4);
  g.fillStyle(0x271d30).fillCircle(cx+side*9,cy-14,1).fillCircle(cx+side*14,cy-11,1.5);
  g.fillStyle(0x59c6be).fillRect(cx+side*4-2,cy-9,4,3);
}
