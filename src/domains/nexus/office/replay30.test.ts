import {expect,it} from 'vitest';
import {restoreChronicle} from './cityChronicle';
import {chapters,replayScene} from './replay30';

const record=restoreChronicle({enabled:true,dates:{store:'2026-01-02',tower:'2026-01-01'},blocked:['tower']});
const history=Array.from({length:100},(_,i)=>({
  day:new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10),
  products:i,goals:0,level:i<7?1:2
}));

it('preserves endpoints, buildings and level transitions in a long replay',()=>{
  const frames=chapters(history,record);
  expect(frames).toEqual(expect.arrayContaining([0,1,7,99]));
  expect(frames.length).toBeLessThan(32);
  expect(chapters([],record)).toEqual([]);
});

it('excludes blocked and future buildings and live activity',()=>{
  expect(replayScene(history[0],record)).toMatchObject({
    replay:true,landmarks:[],products:0,agents:0,working:0,visual:{events:{},crowd:0}
  });
  expect(replayScene({...history[1],sales:3},record)).toMatchObject({landmarks:['store'],sales:3});
});
