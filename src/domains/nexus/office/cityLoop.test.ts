import {expect,it} from 'vitest';
import {avenues,circumference,midpoint,nearestCopy} from './cityLoop';

it('links every outdoor venue including the final crossing back to the square',()=>{
  expect(new Set(avenues).size).toBe(16);
  for(const [i,key] of avenues.entries()){
    const next=avenues[(i+1)%avenues.length];
    const from=midpoint(key);
    expect(nearestCopy(midpoint(next),from)-from).toBe(500);
    expect(nearestCopy(from,midpoint(next))-midpoint(next)).toBe(-500);
  }
  expect(nearestCopy(midpoint('plaza'),circumference)).toBe(circumference+250);
});
