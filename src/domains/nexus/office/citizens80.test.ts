import {it,expect} from 'vitest';
import {errand80,streetSchedule70} from './citizens70';
import {shops} from './urbanHours';

it('gives each regular a daily route matching shop hours, with no visits after closing',()=>{
  for(const block of [0,1]){
    const resident=errand80(block,8,0)!.resident;
    const calls=new Set();
    for(let hour=0;hour<24;hour++){
      const visit=errand80(block,hour,90);
      if(!visit)continue;
      expect(visit.resident).toEqual(resident);
      const shop=shops[visit.shop];
      expect(hour).toBeGreaterThanOrEqual(shop.start);
      expect(hour).toBeLessThan(shop.end);
      expect(visit.door+block*500).toBe(shop.x);
      calls.add(visit.shop);
    }
    expect(calls.size).toBe(block===0?2:3);
    expect(errand80(block,1,0)).toBeUndefined();
  }
  expect(errand80(7,12,0)).toBeUndefined();
  expect(streetSchedule70(0,23,false,10)).toMatchObject({barista:true,reader:true});
  expect(streetSchedule70(0,13,false,23)).toMatchObject({barista:false,reader:false});
});

it('moves through open doors and carries the purchased item on the return trip only',()=>{
  for(const block of [0,1]){
    let prior=errand80(block,10,0)!;
    let inside=false;
    for(let tick=1;tick<400;tick++){
      const v=errand80(block,10,tick/10)!;
      expect(Math.hypot(v.x-prior.x,v.y-prior.y)).toBeLessThan(2);
      if(v.inside){inside=true;expect(v.openness).toBe(1);}
      if(v.x!==prior.x){
        expect(Math.sign(v.x-prior.x)).toBe(v.direction);
        expect(v.carrying).toBe(Math.abs(v.x-v.door)>Math.abs(prior.x-v.door));
      }
      prior=v;
    }
    expect(inside).toBe(true);
  }
});
