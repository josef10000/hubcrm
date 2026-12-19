import {describe,it,expect} from 'vitest';
import {citizen70,foliage70,parking70,streetSchedule70} from './citizens70';

describe('Local citizens and street clock',()=>{
  it('keeps a neighbourhood identity stable and separate across districts',()=>{
    const barista=citizen70(0,'barista');
    expect(citizen70(0,'barista')).toEqual(barista);
    expect(citizen70(1,'barista').id).not.toEqual(barista.id);
    expect(citizen70(0,'driver').id).not.toEqual(barista.id);
    expect(streetSchedule70(0,5,false).barista).toBe(false);
    expect(streetSchedule70(0,6,false).barista).toBe(true);
    expect(streetSchedule70(0,22,false).barista).toBe(false);
    expect(streetSchedule70(1,12,false).regular).toBe(true);
    expect(streetSchedule70(1,8,false).regular).toBe(false);
  });
  it('changes traffic by hour and shelters workers in rain',()=>{
    const overnight=streetSchedule70(2,1,false),day=streetSchedule70(2,15,false),rush=streetSchedule70(2,8,false);
    expect(rush.cars).toBeGreaterThan(day.cars);
    expect(day.cars).toBeGreaterThan(overnight.cars);
    const wet=streetSchedule70(2,8,true);
    expect(wet.walkers).toBeLessThan(rush.walkers);
    expect(wet.shelter&&wet.gardener).toBe(true);
    expect(streetSchedule70(2,19,false).gardener).toBe(false);
  });
  it('backs into an empty bay and exits through the aisle without jumps',()=>{
    expect(parking70(9)).toMatchObject({x:276,y:144,parked:true});
    expect(parking70(0)).toEqual(parking70(44));
    let previous=parking70(0);
    for(let i=1;i<=440;i++){
      const next=parking70(i/10);
      expect(Math.hypot(next.x-previous.x,next.y-previous.y)).toBeLessThan(4);
      if(next.y<164)expect(next.x).toBe(276);
      previous=next;
    }
  });
  it('maps austral autumn, winter and spring to distinct palettes',()=>{
    expect(foliage70(3,1)).toBe(1);
    expect(foliage70(6,1)).toBe(3);
    expect(foliage70(9,1)).toBe(4);
    expect(foliage70(0,1)).toBe(0);
  });
});
