import { expect, it } from 'vitest';
import { destination, duty, evolve, initial, position, projectTeam, resumeRoutine } from './lifeCycle';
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
  expect(plan.get(agent.id)?.propId).toContain('life-'+key);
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
