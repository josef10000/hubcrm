import {describe,it,expect} from 'vitest';
import {doorTravel} from './doors';
import {faceHidden,propGeometry,roomScale} from './officeDepth80';

describe('Office 2.5D',()=>{
  it('keeps furniture and actors proportional on panoramic floors',()=>{
    for(const stretch of [1,1.4,1.8,2.56]){
      const scale=roomScale(stretch);
      expect(scale).toBeLessThanOrEqual(1.18);
      const seat=propGeometry('chair',32*scale,24*scale,false);
      expect(seat.w/(32*.76*scale)).toBeCloseTo(1/.76);
      expect(seat.lip).toBeLessThan(seat.h/2);
    }
  });
  it('uses the rotated footprint and preserves natural leg occlusion',()=>{
    const shape=propGeometry('bookshelf',80,30,true);
    expect(shape).toMatchObject({w:30,h:80});
    expect(faceHidden(0,-12,20,shape.w,shape.h)).toBe(true);
    expect(faceHidden(0,-30,20,shape.w,shape.h)).toBe(false);
    expect(faceHidden(24,-12,20,shape.w,shape.h)).toBe(false);
    expect(faceHidden(0,8,20,shape.w,shape.h)).toBe(false);
  });
  it('brakes the panels at the fully open and closed positions',()=>{
    expect(doorTravel(0)).toBe(0);
    expect(doorTravel(1)).toBe(1);
    expect(doorTravel(.1)).toBeLessThan(.05);
    expect(doorTravel(.9)).toBeGreaterThan(.95);
    for(let i=1;i<=20;i++){
      expect(doorTravel(i/20)).toBeGreaterThan(doorTravel((i-1)/20));
    }
  });
});
