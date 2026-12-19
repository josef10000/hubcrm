import { expect, it } from 'vitest';
import { starterAgents } from '../officeModel';
import { crossing80, signalTrip } from './crossing80';

it('clears the crossing before the walk light and holds traffic until pedestrians leave',()=>{
  for(let t=0;t<32000;t+=100){
    const {lamp,offset,cross,walk}=crossing80(t);
    if(cross>0&&cross<1)expect(walk).toBe(true);
    if(walk){
      expect(lamp).toBe('red');
      expect(offset).toBe(crossing80(t+100).offset);
    }
  }
  expect(crossing80(14900).lamp).toBe('amber');
  expect(crossing80(16000).offset).toBe(500);
  expect(crossing80(20100).lamp).toBe('green');
});

it('keeps every agent vehicle off zebra stripes during red regardless of departure time',()=>{
  const since=new Date(2027,4,11,12).getTime();
  for(const block of ['market','lake','parking'] as const){
    for(const look of [0,1,2,4,7,11]){
      const agent={...starterAgents[0],look,status:'idle' as const,walking:false};
      for(let departure=0;departure<16000;departure+=419){
        let x=0;
        for(let elapsed=3000;elapsed<15000;elapsed+=127){
          const clock=departure+elapsed;
          const trip=signalTrip(agent,block,since,since+elapsed,0,clock)!;
          if(!trip.riding)continue;
          if(trip.x<x)throw Error('Vehicle reversed');
          x=trip.x;
          const fromStripe=Math.abs(trip.x%500-250);
          if(crossing80(clock).lamp==='red'&&fromStripe<75)throw Error('Blocked crossing');
        }
        expect(signalTrip(agent,block,since,since+15000,0,departure+15000)?.riding).toBe(false);
      }
    }
  }
  expect(signalTrip({...starterAgents[0],status:'working'},'market',since,since+6000,0,6000)).toBeUndefined();
});
