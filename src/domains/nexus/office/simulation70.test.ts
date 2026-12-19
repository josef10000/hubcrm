import {expect,it} from 'vitest';
import {building70,mergeDays70,mergeEvents70,parseJournal70,stageMap70,eventPulses70} from './simulation70';
import {direct70} from './director70';
import {kitFloor} from './floorKit';

it('advances from the original timestamp after the browser has been closed',()=>{
  expect([0,1,2,3,4,5,6,48].map(hours=>building70(1000,1000+3600000*hours))).toEqual([0,1,2,3,4,5,6,6]);
  expect(building70(0,20)).toBe(6);
});
it('deduplicates resumed deliveries and rejects unsafe event types and stages',()=>{
  const build={id:'x',productId:'offer:x',at:100,kind:'construction',stage:2};
  const {events}=parseJournal70({events:[{...build,amount:500},{...build,stage:7},{...build,kind:'instruction'}]});
  expect(events).toHaveLength(1);
  expect(events[0]).not.toHaveProperty('amount');
  const merged=mergeEvents70(events,[...events,{id:'sale',kind:'sale',at:320,productId:'offer:x'}]);
  expect(merged).toHaveLength(2);
  expect(stageMap70(merged).get('offer:x')).toBe(6);
  expect(eventPulses70(merged,20)).toEqual({sale:300});
});
it('reconciles day snapshots without losing a previous regional expansion',()=>{
  const row={day:'2027-07-01',products:51,sales:4,level:4,goals:1};
  const latest={...row,day:'2027-07-02',products:1,level:0};
  const merged=mergeDays70([latest],[row,{...latest,goals:2}]);
  expect(merged).toEqual([row,{...latest,level:4,goals:2}]);
});
it('respects the current route, rejects replay and targets the market on a fresh sale',()=>{
  const market=kitFloor('market','company','bazaar');
  const feed={live:false,agents:[],signals:{sale:110}};
  expect(direct70([market],feed,100,120)?.floor).toBe('bazaar');
  expect(direct70([market],feed,110,120)).toBeUndefined();
  expect(direct70([market],feed,0,30000)).toBeUndefined();
  expect(direct70([],feed,0,120)).toBeUndefined();
});
