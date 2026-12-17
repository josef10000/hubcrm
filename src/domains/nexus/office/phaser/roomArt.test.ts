import {it,expect} from 'vitest';
import {drawRoom} from './roomArt';

it.each(['finance','lounge','kitchen','content','game','development','meeting','presentation','private-office','team-office','bay'])('keeps the %s interior partition opaque',kind=>{
  for(const night of [false,true])for(const lower of [false,true]){
    const cuts:number[]=[];
    const noop=()=>undefined;
    const ctx={
      canvas:{width:360,height:206},beginPath:noop,rect:noop,clip:noop,fillRect:noop,
      translate:noop,save:noop,restore:noop,clearRect:(_x:number,y:number)=>cuts.push(y),
      createRadialGradient:()=>({addColorStop:noop}),
    };
    drawRoom(ctx as unknown as CanvasRenderingContext2D,kind,night,lower);
    expect(cuts.filter(y=>y<45)).toEqual([]);
  }
});
