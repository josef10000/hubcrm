import { expect,it } from 'vitest';
import { objectAccent } from './soundscape';

it('times the bowling roll and pin strike from the actual release',()=>{
  expect([0,450,1900,2780,4350,4970].map(ms=>objectAccent('bowling',0,ms,'Boliche')))
    .toEqual([undefined,'roll',undefined,'pins',undefined,'roll']);
});
it('separates instruments and plays the register only during payment',()=>{
  expect([0,1,2,3].map(i=>objectAccent('music',i,500,''))).toEqual(['keys','drums','synth',undefined]);
  expect([1200,3400,4500].map(ms=>objectAccent('shop',0,ms,''))).toEqual([undefined,'checkout',undefined]);
});
it('uses the occupied station to distinguish packing and watering activities',()=>{
  expect(objectAccent('warehouse',0,100,'')).toBe('checkout');
  expect(objectAccent('warehouse',5,100,'')).toBe('roll');
  expect(objectAccent('greenhouse',2,100,'')).toBe('water');
  expect(objectAccent('greenhouse',1,100,'')).not.toBe('water');
});
