import {expect,it} from 'vitest';
import {clubMotion,parkMotion} from './petMotion';
import {animateAmenities} from './amenitiesArt';
import type Phaser from 'phaser';

for(const [name,motion,count] of [['clube',clubMotion,4],['parque',parkMotion,5]] as const){
  it('orienta os animais pelo deslocamento em todo o ciclo no '+name,()=>{
    for(let i=0;i<count;i++)for(const active of [true,false]){
      const dirs=new Set<number>();
      for(let t=1;t<30000;t+=33){
        const delta=motion(i,t+1,active).dx-motion(i,t-1,active).dx;
        if(Math.abs(delta)<.0001)continue;
        const facing=motion(i,t,active).dir;
        if(facing!==Math.sign(delta))throw Error([i,t,active,delta,facing].join(' '));
        dirs.add(facing);
      }
      if(!active||i<2)expect(dirs.size).toBe(2);
    }
  });
}

it('keeps the barista silhouette independent of viewport width',()=>{
  for(const scaleX of [1,1.6,2.56]){
    const widths:number[]=[];
    const g={scaleX,fillStyle:()=>g,fillRect:(_x:number,_y:number,w:number)=>widths.push(w*scaleX)};
    animateAmenities(g as unknown as Phaser.GameObjects.Graphics,'cafe',800,new Set());
    expect(Math.max(...widths)).toBeCloseTo(17);
  }
});
