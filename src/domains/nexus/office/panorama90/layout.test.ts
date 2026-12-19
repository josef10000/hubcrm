import {expect,it} from 'vitest';
import {containsTower,expansion,localLight,lots} from './layout';
it('keeps the whole city inside the initial view with one accessible headquarters',()=>{
  expect(lots).toHaveLength(81);
  expect(new Set(lots.map(l=>l.seed)).size).toBe(81);
  expect(lots.filter(l=>l.kind==='hq')).toEqual([{x:0,y:0,seed:40,kind:'hq'}]);
  expect(expansion).not.toContain(40);
  expect(lots.every(l=>Math.abs(l.x)+80<960&&l.y+42<522&&l.y-120> -558)).toBe(true);
  expect(containsTower(10,-100,2)).toBe(true);
  expect(containsTower(85,-100,2)).toBe(false);
});
it('uses São Paulo time regardless of browser and follows solar boundaries',()=>{
  const time=Date.UTC(2026,11,6,9);
  expect(localLight(time).hour).toBe(6);
  expect(localLight(time-7*3600000)).toMatchObject({hour:23,night:1});
  const weather={sunrise:time-3600000,sunset:time+12*3600000,updated:time,rain:false,clouds:0};
  expect(localLight(time,weather).night).toBe(0);
  expect(localLight(time,{...weather,sunrise:time+3600000}).night).toBe(1);
});
