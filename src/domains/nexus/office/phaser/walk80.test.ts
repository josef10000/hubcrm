import {expect,it} from 'vitest';
import {loop60} from '../cityLoop';
import {paintWalk80,paving80,wetWalk80} from './walk80';

it('selects paving by district and preserves the road between sidewalks',()=>{
  expect([0,1,2,3].map(paving80)).toEqual(['granite','brick','timber','basalt']);
  const clips:number[][]=[];
  const c={save(){},restore(){},translate(){},beginPath(){},clip(){},fillRect(){},
    rect(...args:number[]){clips.push(args);}
  } as unknown as CanvasRenderingContext2D;
  paintWalk80(c,0,false);
  expect(clips).toEqual([[0,200,500,52],[0,313,500,47]]);
});

it('mirrors each façade from its own block, retaining a visible crossing and drying after rain',()=>{
  const source={} as HTMLCanvasElement;
  const samples:number[][]=[];
  const c={save(){},restore(){},beginPath(){},ellipse(){},fill(){},fillRect(){},globalAlpha:1,
    drawImage(canvas:HTMLCanvasElement,...args:number[]){expect(canvas).toBe(source);samples.push(args);}
  } as unknown as CanvasRenderingContext2D;
  wetWalk80(c,source,0,10,true,0,false);
  expect(samples).toHaveLength(0);
  for(let i=0;i<loop60(6).route.length;i++){
    wetWalk80(c,source,i,10,true,1,true);
    expect(samples.length).toBeGreaterThan(0);
    for(const [sx,sy,sw,sh,x,y,w,h] of samples){
      expect(sx>=500*i&&sx+sw<=500*(i+1)&&sy+sh<=200).toBe(true);
      expect(x>=500*i&&x+w<=500*(i+1)&&y+h<=247).toBe(true);
      expect(x+w<=500*i+225||x>=500*i+275).toBe(true);
    }
    samples.length=0;
  }
});
