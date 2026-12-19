import {describe,expect,it} from 'vitest';
import {projectTeam,teamFor} from './team60';
import {starterAgents,starterFloors,type OfficeProp} from './officeModel';
import {fitFurniture} from './furnitureLayout';
import {commonsFloor,gymFloor} from './commonsFloor';
import {gamesFloor} from './gamesFloor';
import {lifeFloor} from './lifeFloors';
import {planOfficeLife} from './useOfficeLife';

const home=starterFloors[0];
const leads=starterAgents.slice(0,4);
const stations=leads.map((l):OfficeProp=>{
  const room=home.areas.find(a=>a.id===l.areaId)!;
  return {id:l.id,kind:'workstation',name:l.name,agentId:l.id,x:room.x,y:room.y+1,size:94};
});
const props=fitFurniture(home.areas,[...(home.props??[]),...stations]);
const base={leaders:leads,size:8,realWork:false,floors:[home],current:home.id,areas:home.areas,
  props,visible:starterAgents,now:new Date(2026,11,17,12,15).getTime()};

describe('Local virtual teams',()=>{
  it('keeps identity, schedules and professional specialties stable as the organization grows',()=>{
    const before=teamFor(leads[3],2);
    const after=teamFor({...leads[3],status:'working'},1000);
    expect(after).toHaveLength(8);
    expect(after.slice(0,2)).toEqual(before);
    expect(before[0].role).toMatch(/Desenvolvimento/);
    expect(teamFor(leads[1],2)[0].role).toMatch(/financeira/);
    expect(new Set(after.map(a=>a.id)).size).toBe(8);
    expect(new Set(after.map(a=>a.shift)).size).toBeGreaterThan(2);
    expect(new Set(after.map(a=>a.personality)).size).toBe(4);
  });
  it('never changes actual identities, assignments or furniture; seats fit the occupied floor',()=>{
    const original=structuredClone(base);
    const {crew,desks}=projectTeam(base);
    expect(base).toEqual(original);
    expect(crew.length).toBeGreaterThanOrEqual(4);
    expect(crew.every(a=>!starterAgents.some(l=>l.id===a.id))).toBe(true);
    expect(desks).toHaveLength(8);
    expect(fitFurniture(home.areas,[...props,...desks])).toEqual([...props,...desks]);
    const life=planOfficeLife(crew,home.areas,[...props,...desks],true,base.now);
    for(const worker of crew.filter(w=>w.status==='working')){
      expect(life.get(worker.id)?.label).toBe('Na estação');
      expect(desks.some(d=>d.agentId===worker.id)).toBe(true);
    }
    const closed=projectTeam({...base,now:new Date(2026,11,17,2).getTime()});
    expect(closed.desks.map(d=>[d.id,d.x,d.y])).toEqual(desks.map(d=>[d.id,d.x,d.y]));
  });
  it('interrupts leisure only for the team of a real busy leader and projects staff on one floor at a time',()=>{
    const leaders=[{...leads[0],status:'working' as const},leads[1]];
    const floors=[home,gymFloor('org'),commonsFloor('org'),gamesFloor('org'),lifeFloor('org','library'),lifeFloor('org','cinema')];
    const cast=(realWork:boolean)=>floors.flatMap(f=>projectTeam({...base,leaders,floors,realWork,
      current:f.id,areas:f.areas,props:f.id===home.id?props:f.props??[],visible:f.id===home.id?starterAgents:[]}).crew);
    const local=cast(false);
    expect(local.some(a=>a.responding)).toBe(false);
    expect(new Set(local.map(a=>a.id)).size).toBe(local.length);
    const working=cast(true);
    expect(working.some(a=>a.responding)).toBe(true);
    for(const a of working.filter(a=>a.responding)){
      expect(a.supervisorId).toBe(leads[0].id);
      expect(a.floorId).toBe(home.id);
      expect(a.status).toBe('working');
    }
  });
  it('bounds occupancy under load and leaves the editor clear',()=>{
    const leaders=Array.from({length:200},(_,i)=>({...leads[i%4],id:'person'+i}));
    const {crew}=projectTeam({...base,leaders});
    expect(crew.length).toBeLessThanOrEqual(8);
    expect(projectTeam({...base,size:0})).toEqual({crew:[],desks:[]});
  });
});

it('rotates local support shifts without consuming a desk, a real identity or an editor slot',()=>{
  const projection=(h:number,m=0)=>projectTeam({...base,leaders:leads.slice(0,1),size:2,
    now:new Date(2026,11,17,h,m).getTime()});
  const shifts=[8,14,23].map(h=>projection(h).crew.find(a=>a.support));
  expect(shifts.map(a=>a?.support)).toEqual(['facilities','supplies','security']);
  expect(projection(8,2).crew.find(a=>a.support)?.checkpoint).not.toBe(shifts[0]?.checkpoint);
  for(const {agentId} of projection(8).desks)expect(agentId?.startsWith('~support/')).not.toBe(true);
});
