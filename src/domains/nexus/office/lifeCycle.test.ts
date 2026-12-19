import { expect, it } from 'vitest';
import { connectPair, noteVisit, readMemories, destination, duty, evolve, favorites, gather, initial, mood, position, projectTeam, resumeRoutine } from './lifeCycle';
import { lifeFloor, venueIds, installLifeFloors } from './lifeFloors';
import { initialOfficeConfiguration, readSharedOfficeConfiguration, sharedOfficePayload } from './officeConfiguration';
import { planOfficeLife } from './useOfficeLife';
import { roomPlan } from './phaser/officePlan';

const base = initialOfficeConfiguration;
const agent = { ...base.agents[0], status: 'idle' as const, walking: false, personality:'active' as const };
const floors = [...base.floors, ...venueIds.map(key => lifeFloor(base.operations[0].id, key))];
const options = new Set(floors.map(destination));
const now = new Date(2027, 6, 8, 20).getTime();

it('moves from workout to shower and dinner without overriding incoming work', () => {
  const training = evolve(agent, initial(agent, now), now+90000, options);
  expect(training.stop).toBe('gym');
  const shower = evolve(agent, training, now+190000, options);
  expect(shower.stop).toBe('spa');
  expect(evolve(agent, shower, now+290000, options).stop).toBe('shop');
  const lives = {[agent.id]: shower};
  const idle = position(agent, lives, floors, true);
  expect(idle.floorId).toBe('life-spa');
  expect(idle.task).toBe(agent.task);
  for(const status of ['working','blocked','offline','review'] as const){
    const incoming = {...agent, status, task:'Tarefa real'};
    expect(position(incoming, lives, floors, true)).toBe(incoming);
    expect(evolve(incoming, shower, now+290000, options).stop).toBe('base');
  }
});

it('preserves overnight shifts and shared settings without sharing needs', () => {
  const night = {...agent, workStart:'19:00', workEnd:'07:00', birthday:'02-29'};
  expect(duty(night, now)).toBe(true);
  expect(duty(night, now+12*3600000)).toBe(false);
  const data = sharedOfficePayload({...base, floors, agents:[night]});
  const restored = readSharedOfficeConfiguration(data)!;
  expect(restored.agents[0]).toMatchObject({workStart:'19:00',workEnd:'07:00',birthday:'02-29'});
  expect(restored.floors).toEqual(floors);
});

it.each(venueIds)('keeps the lift outside rooms and assigns a prop in %s', key => {
  const floor = lifeFloor(base.operations[0].id, key);
  const lift = floor.props!.find(p=>p.kind==='elevator')!;
  for(const area of floor.areas){
    const plan = roomPlan(area, floor.areas);
    expect(Math.abs(area.x - lift.x)*10 > plan.width/2 || Math.abs(area.y - lift.y)*6.4 > 100).toBe(true);
  }
  const plan = planOfficeLife([agent], floor.areas, floor.props!, true, now);
  if(key==='cinema')expect(plan.get(agent.id)).toMatchObject({seated:true,facing:'up',label:'Assistindo'});
  else expect(plan.get(agent.id)?.propId).toContain('life-'+key);
});

it('adds venues once per operation and preserves existing designs',()=>{
  const op=base.operations[0].id;
  const custom={...lifeFloor(op,'library'),name:'Minha biblioteca'};
  const added=installLifeFloors([...base.floors,custom],op);
  expect(added).toHaveLength(base.floors.length+venueIds.length);
  expect(added).toContain(custom);
  expect(installLifeFloors(added,op)).toBe(added);
});

it('resumes elapsed time, avoids recent stops and honors personal pace',()=>{
  const start={...initial(agent,now),recent:['gym' as const]};
  const later=resumeRoutine(agent,start,now+20000,options);
  expect(later.stop).toBe('game');
  expect(resumeRoutine({...agent,pace:'slow'},start,now+20000,options).stop).toBe('base');
  expect(resumeRoutine(agent,later,now+21000,options)).toEqual(later);
  expect(resumeRoutine(agent,start,now+86400000,options).stop).not.toBe('gym');
});

it('reserves lunch once and favors quiet activities after midnight',()=>{
  const at=(hour:number)=>new Date(2027,6,8,hour,30).getTime();
  const visit=(hour:number)=>resumeRoutine(agent,initial(agent,at(hour)-50000),at(hour),options);
  expect(visit(12).stop).toBe('shop');
  expect(visit(2).stop).toBe('garden');
});

it('pairs free players without displacing a real task or mutating the feed',()=>{
  const game={...initial(agent,now),stop:'game' as const,round:1};
  const friend={...agent,id:'friend',personality:'social' as const};
  const worker={...agent,id:'worker',status:'working' as const};
  const team=projectTeam([agent,worker,friend],{[agent.id]:game,friend:game,worker:game},floors,true);
  expect(team.map(a=>a.activity)).toEqual(['pool',undefined,'pool']);
  expect(team[1]).toBe(worker);
  expect(agent.activity).toBeUndefined();
});

it('routes both ends of the shift in order and yields immediately to real tasks',()=>{
  const available=new Set([...options,'plaza' as const,'parking' as const,'garage' as const,'reception' as const]);
  const shift=new Date(2027,6,8,9).getTime();
  const start=initial(agent,shift-100000);
  const route=(sec:number)=>evolve(agent,start,shift+sec*1000,available).stop;
  expect([-105,-85,-55,-25,0].map(route)).toEqual(['plaza','parking','garage','reception','base']);
  expect([5,35,65,105].map(s=>route(9*3600+s))).toEqual(['reception','garage','parking','plaza']);
  expect(evolve({...agent,status:'working'},start,shift-25000,available).stop).toBe('base');
});

it('keeps friendship groups in the same operation and never recruits a busy friend',()=>{
  const leader={...agent,id:'friend'};
  const previous={[agent.id]:initial(agent,now-90000)};
  const next={
    [agent.id]:{...initial(agent,now),stop:'library' as const,contacts:{friend:8}},
    friend:{...initial(leader,now-5000),stop:'game' as const},
  };
  gather([agent,{...leader,status:'working'}],previous,next,floors,now);
  expect(next[agent.id].stop).toBe('library');
  gather([agent,leader],previous,next,floors,now);
  expect(next[agent.id].stop).toBe('game');
});

it('identifies habits across distinct days and prefers rest when tired',()=>{
  const tired={...initial(agent,now),energy:10,habits:[1,2,3].map(day=>({day,choices:['pets' as const]}))};
  expect(mood(tired)).toBe('Com sono');
  expect(favorites(tired)).toEqual(['pets']);
  const rested=evolve(agent,tired,now+60000,new Set([...options,'nap' as const]));
  expect(rested.stop).toBe('nap');
  expect(favorites(rested)).toEqual([]);
});

it('chooses weekend outings and responds to thirst without delaying assigned work',()=>{
  const saturday=new Date(2027,6,10,10).getTime();
  const outing=new Set([...options,'lake' as const,'cafe' as const]);
  const routine=initial(agent,saturday-120000);
  expect(evolve(agent,routine,saturday,outing).stop).toBe('lake');
  expect(evolve(agent,{...routine,hydration:10},saturday,outing).stop).toBe('cafe');
  expect(evolve({...agent,status:'working'},routine,saturday,outing).stop).toBe('base');
});

it('records one simulated purchase per visit and respects store hours and interruptions',()=>{
  const available=new Set([...options,'market' as const]);
  const customer={...agent,look:1};
  const at=new Date(2027,6,8,14,15).getTime();
  const start={...initial(customer,at),stop:'market' as const};
  expect(evolve(customer,start,at+15000,available).memories).toBeUndefined();
  const first=evolve(customer,start,at+20000,available);
  expect(first.memories).toEqual([expect.objectContaining({shop:'grocery',stop:'market'})]);
  expect(first.hunger).toBeLessThan(start.hunger);
  const later=evolve(customer,first,at+25000,available);
  expect(later.hunger).toBeGreaterThan(first.hunger);
  expect(later.memories).toHaveLength(1);
  expect(evolve({...customer,status:'working'},start,at+20000,available).memories).toBeUndefined();
  const closed=evolve(customer,start,new Date(2027,6,8,23,15).getTime(),available);
  expect(closed.stop).toBe('base');
  expect(closed.memories).toBeUndefined();
});

it('keeps social encounters mutual, combines visits and bounds local history',()=>{
  const visit={...initial(agent,now-30000),stop:'lake' as const};
  const pair={a:noteVisit(visit,now),b:noteVisit(visit,now)};
  connectPair(pair,'a','b',now);
  expect(pair.a.contacts.b).toBe(1);
  expect(pair.b.contacts.a).toBe(1);
  expect(pair.b.social).toBeGreaterThan(visit.social);
  expect(pair.a.memories).toEqual([{stop:'lake',at:now,withId:'b'}]);
  expect(readMemories(pair.a.memories,now+7*86400000)).toEqual([]);
  expect(readMemories([null,{at:now,stop:'invalid'}],now)).toEqual([]);
  expect(readMemories(Array(30).fill({at:now,stop:'lake'}),now)).toHaveLength(12);
});

it.each(venueIds)('keeps only purpose-specific spaces in %s',key=>{
  const floor=lifeFloor('main',key);
  expect(floor.areas.map(a=>a.name)).not.toContain('Descanso');
  expect(floor.areas.filter(a=>!a.openPlan)).toHaveLength(['garden','terrace','cinema'].includes(key)?0:2);
  if(key==='spa'){
    expect(floor.props!.map(p=>p.name).sort()).toEqual(['Ducha privativa','Ducha privativa','Elevador','Lavatório','Lavatório']);
  }
});
