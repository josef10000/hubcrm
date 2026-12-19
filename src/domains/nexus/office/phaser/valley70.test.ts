import {describe,expect,it} from 'vitest';
import {riverPath} from './valley70';
describe('Cidade 7 camera',()=>{
  it('keeps arrival, exits and locked subjects on the interactive avenue',()=>{
    for(const seconds of [17,24])for(const index of [0,1,16,21]){
      for(const ms of [0,5500,seconds*1000])expect(Math.abs(riverPath(index,ms,seconds,false).y)).toBe(0);
      expect(Math.abs(riverPath(index,12000,seconds,true).y)).toBe(0);
    }
  });
  it('visits the hillside and the waterfront without leaving the bounded tiles',()=>{
    expect(riverPath(0,11500,17,false).y).toBeGreaterThan(300);
    expect(riverPath(1,11500,17,false).y).toBeLessThan(-300);
    for(let ms=0;ms<17000;ms+=50){
      const path=riverPath(1,ms,17,false);
      expect(Math.abs(path.y)).toBeLessThan(360);
      expect(Math.abs(path.x)).toBeLessThan(65);
    }
  });
});
