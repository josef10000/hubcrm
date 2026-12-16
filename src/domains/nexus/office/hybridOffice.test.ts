import { expect, it } from 'vitest';
import { advanceClock, hybridAgent } from './useHybridOffice';
import { gymFloor, commonsFloor } from './commonsFloor';
import { gamesFloor } from './gamesFloor';
import { starterFloors, starterAgents } from './officeModel';
import { planOfficeLife } from './useOfficeLife';

const main = starterFloors[0];
const gym = gymFloor(main.operationId);
const floors = [...starterFloors, gym, gamesFloor(main.operationId), commonsFloor(main.operationId)];
const agent = { ...starterAgents[0], personality: 'active' as const, taskPath: '/tasks/abc' };
const initial = advanceClock({ now: 0, pauses: new Map() }, [agent], 0);

it('keeps breaks independent of other workers, ordering and repeated heartbeats', () => {
  const colleague = { ...starterAgents[1], status: 'working' as const };
  const later = advanceClock(initial, [colleague, { ...agent, lastSeenAt: 60000 }], 60000);
  expect(hybridAgent(agent, floors, later)).toEqual({ ...agent, floorId: gym.id, areaId: gym.areas[0].id, activity: undefined });
  expect(hybridAgent(colleague, floors, later)).toBe(colleague);
  expect(agent.floorId).toBe(main.id);
  const visited = new Set(Array.from({length: 90}, (_, i) => hybridAgent(agent, floors, {...later, now: i*5000}).floorId));
  expect(visited).toEqual(new Set(floors.map(f=>f.id)));
});

it.each(['working','review','blocked','offline'] as const)('interrupts leisure on %s and starts a fresh interval on release', status => {
  const busy = {...agent, status};
  const later = {...initial, now: 60000};
  expect(hybridAgent(busy, floors, later)).toBe(busy);
  const stopped = advanceClock(later, [busy], 60001);
  expect(stopped.pauses.size).toBe(0);
  const resumed = advanceClock(stopped, [agent], 70000);
  expect(hybridAgent(agent, floors, resumed)).toBe(agent);
  expect(hybridAgent(agent, floors, {...resumed, now:130000}).floorId).toBe(gym.id);
});

it('preserves explicit destinations and never crosses operations', () => {
  const later = {...initial, now: 60000};
  expect(hybridAgent(agent, [main,gymFloor('another')], later)).toBe(agent);
  expect(hybridAgent({...agent,walking:true}, floors, later).floorId).toBe(main.id);
  const assigned = {...agent, floorId:gym.id, areaId:gym.areas[0].id};
  expect(hybridAgent(assigned, floors, {...advanceClock(initial,[assigned],0), now:160000})).toBe(assigned);
  expect(advanceClock(later,[],70000).pauses.size).toBe(0);
});

it('keeps real work at the assigned desk throughout the leisure cycle', () => {
  const worker = {...agent, status:'working' as const};
  const desk = {id:'station', kind:'workstation' as const, name:'Estação', agentId:agent.id,x:30,y:40,size:74};
  for(let now=0;now<400000;now+=5000){
    expect(planOfficeLife([worker], main.areas,[desk],true,now).get(worker.id)).toMatchObject({propId:desk.id,label:'Na estação', moving:false});
  }
});
