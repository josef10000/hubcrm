import {describe,expect,it} from 'vitest';
import {starterAgents,starterFloors} from './officeModel';
import {kitFloor,installClubs} from './floorKit';
import {itinerary} from './city';
import {lifeFloor} from './lifeFloors';
import {newPlaces,openSpaces,outdoorKey} from './outside45';
import {chooseShot} from './useOfficeFullscreen';
import {journey} from './cityJourney';
import {trackPoint,trucksOpen} from './urban45';
import {planOfficeLife} from './useOfficeLife';

describe('Cidade Hub 4.5',()=>{
  it('opens garden and terrace in existing layouts, preserving all props, IDs and unrelated rooms',()=>{
    const existing=lifeFloor('org','garden');
    existing.areas.forEach(a=>a.openPlan=false);
    const floors=openSpaces([existing,lifeFloor('org','terrace'),...starterFloors],'org');
    expect(floors[0].areas.every(a=>a.openPlan)).toBe(true);
    expect(floors[0].props).toEqual(existing.props);
    expect(floors[2]).toBe(starterFloors[0]);
    expect(itinerary(floors,'city').map(f=>outdoorKey(f.areas))).toEqual(['garden','terrace']);
  });
  it('installs eight places once and respects removed venues',()=>{
    const once=installClubs([], 'org',[...newPlaces]);
    expect(installClubs(once,'org',[...newPlaces])).toEqual(once);
    expect(itinerary(once,'inside')).toHaveLength(0);
    expect(once).toHaveLength(8);
  });
  it('reserves an individual lane with a continuous loop',()=>{
    const floor=kitFloor('track','org','id');
    const visitors=Array.from({length:4},(_,look)=>({...starterAgents[0],look,id:String(look),status:'idle' as const}));
    const poses=planOfficeLife(visitors,floor.areas,floor.props!,true,10000);
    expect(new Set([...poses.values()].map(p=>p.stationIndex)).size).toBe(4);
    for(let i=0;i<4;i++)for(let t=0;t<=24000;t+=100){
      const a=trackPoint(i,t),b=trackPoint(i,t+100);
      expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThan(11);
    }
  });
  it('respects a queue and local food truck hours',()=>{
    const start=new Date(2027,6,2,13).getTime();
    const agent={...starterAgents[0],status:'idle' as const};
    expect(journey(agent,'market',start,start+18000)?.visiting).toBe(true);
    expect(journey(agent,'market',start,start+18000,1)?.visiting).toBe(false);
    expect(journey(agent,'market',start,start+21000,1)?.visiting).toBe(true);
    expect(trucksOpen(start)).toBe(true);
    expect(trucksOpen(new Date(2027,6,2,23).getTime())).toBe(false);
  });
  it('distinguishes leisure from real tasks and alternates wide shots with people',()=>{
    const deck=installClubs([],'org',['zen','metro']);
    const agents=[{...starterAgents[0],id:'busy',floorId:deck[0].id,status:'working' as const},
      {...starterAgents[0],id:'free',floorId:deck[1].id,status:'idle' as const}];
    const feed={agents,live:true,saleUntil:0,blocked:false};
    expect(chooseShot('operation',deck,0,feed,0,'').agent).toBe('busy');
    expect(chooseShot('operation',deck,0,{...feed,live:false},0,'').agent).toBeUndefined();
    expect(chooseShot('life',deck,0,feed,0,'').agent).toBe('free');
    expect(chooseShot('cinematic',deck,0,feed,0,'').agent).toBeUndefined();
    expect(chooseShot('cinematic',deck,0,feed,1,'').agent).toBeDefined();
  });
});

it('takes a snack to the matching table, then changes vendors',()=>{
  const floor=kitFloor('trucks','org','meal');
  const person={...starterAgents[0],status:'idle' as const,id:'A'};
  const place=(time:number)=>planOfficeLife([person],floor.areas,floor.props!,true,time).get('A')!.stationIndex!;
  const order=place(0);
  expect(order).toBeLessThan(3);
  expect(place(17000)).toBe([3,5,4][order]);
  expect(place(32000)).not.toBe(order);
});
