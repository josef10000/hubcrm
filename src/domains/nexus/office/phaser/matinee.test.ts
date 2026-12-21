import { expect,it } from 'vitest';
import { projection, reelSeconds } from './matinee';

it('cycles the projector and light independently of occupied seats',()=>{
  function frame(time:number, seated=false){
    const commands: unknown[]=[];
    const ink=new Proxy({},{
      get:(_,name)=>(...params:unknown[])=>{
        commands.push([name,...params]);
        return ink;
      },
    }) as Parameters<typeof projection>[0];
    const glow=projection(ink,time,new Set(seated?[9]:[]));
    return {commands,glow};
  }
  const reel=reelSeconds*1000;
  expect(frame(1000)).toEqual(frame(3*reel+1000));
  expect(frame(1000).glow).not.toBe(frame(reel+1000).glow);
  expect(frame(1000).commands).not.toEqual(frame(reel*2+1000).commands);
  expect(frame(1000,true).commands.length).toBeGreaterThan(frame(1000).commands.length);
});
