import {viewerKits} from './world12/venueArt';
import {lifeFloor} from './lifeFloors';
import {districts,itinerary} from './city';
import {expect,it} from 'vitest';
import {kitKey,kitFloor,kitKeys,kits,installClubs} from './floorKit';
import {officeSpot,officeRoute} from './officeNavigation';
import {landing} from './phaser/liftTraffic';
import {planOfficeLife} from './useOfficeLife';
import {starterAgents,starterFloors} from './officeModel';
import {destination} from './lifeCycle';

it.each([...kitKeys,...Object.keys(viewerKits),'cinema'])('reaches every station in %s and reserves it for one free visitor', key=>{
  const floor=key==='cinema'?lifeFloor('org','cinema'):kitFloor(key,'org','level');
  const {stations,walls}=kits[key];
  const obstacles=[...walls,{x:500,y:48,w:1000,h:76}];
  const lift=landing(floor.props!,obstacles,floor.areas)!;
  expect(Object.hasOwn(viewerKits,key)?kitKey(floor.areas):destination(floor)).toBe(key);
  if(key==='cinema'){
    expect(floor.areas).toHaveLength(1);
    expect(stations).toHaveLength(48);
    expect(Math.abs(lift.x-500)).toBeLessThan(10);
    expect(stations.every(s=>s.facing==='up'&&s.seated)).toBe(true);
  }
  for(const station of stations){
    const goal=officeSpot(station,obstacles,[])!;
    expect(Math.hypot(goal.x-station.x,goal.y-station.y),station.label).toBeLessThan(18);
    expect(officeRoute(lift,goal,obstacles).at(-1),station.label).toEqual(goal);
  }
  const team=stations.map((_,i)=>({...starterAgents[0],id:String(i)}));
  const working={...team[0],id:'busy',status:'working' as const};
  const poses=planOfficeLife([working,...team],floor.areas,floor.props!,true,5000);
  expect(poses.has('busy')).toBe(false);
  expect(new Set([...poses.values()].map(p=>p.stationIndex)).size).toBe(stations.length);
});
it('installs amenities just once',()=>{
  const first=installClubs(starterFloors,'org');
  expect(installClubs(first,'org')).toEqual(first);
});

it('keeps the city loop separate and respects previously deleted amenities',()=>{
  const legacy = installClubs(starterFloors,'org',['parking','nap']);
  const migrated = installClubs(legacy,'org',Object.keys(districts));
  const city=itinerary(migrated,'city');
  expect(city.map(destination)).toEqual(['plaza','market','lake','parking']);
  const inside=itinerary(migrated,'inside');
  expect(inside).toContainEqual(legacy.find(f=>destination(f)==='nap'));
  expect(inside.some(f=>destination(f)==='bowling')).toBe(false);
  expect(new Set([...inside,...city]).size).toBe(migrated.length);
  expect(inside.length+city.length).toBe(migrated.length);
  expect(installClubs(migrated,'org',Object.keys(districts))).toEqual(migrated);
});
