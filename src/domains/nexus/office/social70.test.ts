import {expect,it} from 'vitest';
import {starterAgents,type OfficeProp} from './officeModel';
import type {TeamActor} from './team60';
import type {OfficeLifePose} from './useOfficeLife';
import {staffErrands,staffPace,staffSocial} from './social70';
import type {Appearance} from '../officeArt/art/api';

const boss={...starterAgents[0],status:'working' as const};
const worker:TeamActor={...boss,id:'~team/manager/0',supervisor:boss.name,supervisorId:boss.id,
  responding:false,department:2,look:0,errand:'coffee',coffeeSide:0};
const other:TeamActor={...worker,id:'~team/manager/1',coffeeSide:1};
const cafe:OfficeProp={kind:'coffee-table',id:'table',size:70,x:40,y:40,name:'Café'};
const goal:OfficeLifePose={x:48,y:40,moving:false,label:'Na estação',social:false,seated:true};
const me={agent:worker,point:{x:470,y:300},route:[{x:510,y:300}]};
const partner={agent:other,point:{x:410,y:300},route:[{x:450,y:300}]};
const actors=new Map([[worker.id,me],[other.id,partner]]);
const options={appearance:{} as Appearance,moving:false,arrived:true,atStation:false,actors,planLabel:'Pausa para café'};

it('reserves two sides of the table with staggered conversation and leaves the leader alone',()=>{
  const life=new Map([[boss.id,goal]]);
  staffErrands([worker,other],[boss],[cafe],life);
  expect(life.get(worker.id)?.x).toBeLessThan(cafe.x);
  expect(life.get(other.id)?.x).toBeGreaterThan(cafe.x);
  expect(life.get(worker.id)?.partner).toBe(other.id);
  expect(life.get(boss.id)).toBe(goal);
  expect(staffSocial(worker,1000,options).bubble).toBeTruthy();
  expect(staffSocial(other,1000,options).bubble).toBeUndefined();
  expect(staffSocial(other,3700,options).bubble).toBeTruthy();
  expect(options.appearance.topStyle).toBe('hoodie');
});
it('keeps walking pairs together without slowing the follower or diverting active staff',()=>{
  expect(staffPace(worker,me,actors)).toBeLessThan(1);
  expect(staffPace(other,partner,actors)).toBe(1);
  const active={...worker,responding:true};
  expect(staffPace(active,me,actors)).toBe(1);
  expect(staffSocial(active,1000,options)).toEqual({});
  expect(staffSocial(worker,1000,{...options,still:true})).toEqual({});
  const life=new Map([[worker.id,goal]]);
  staffErrands([active],[boss],[cafe],life);
  expect(life.get(worker.id)).toBe(goal);
});
it('requires a seated supervisor before sending a courier and reserves the arrival alongside',()=>{
  const life=new Map<string,OfficeLifePose>();
  const courier={...worker,errand:'documents' as const};
  staffErrands([courier],[boss],[],life);
  expect(life.size).toBe(0);
  life.set(boss.id,goal);
  staffErrands([courier],[boss],[],life);
  expect(life.get(worker.id)?.partner).toBe(boss.id);
  expect(life.get(worker.id)?.x).not.toBe(goal.x);
  expect(staffSocial(courier,1000,{...options,planLabel:life.get(worker.id)?.label,moving:true}).held).toBe('papers');
});
it('shows phones at the desk and keeps drinks in hand on the way back',()=>{
  expect(staffSocial(worker,33000,{...options,atStation:true,planLabel:'Na estação'}).held).toBe('phone');
  expect(staffSocial({...worker,errand:'returnCoffee'},33000,{...options,moving:true}).held).toBe('coffee');
});

it('reserves service stops only when free and shows three distinct uniforms',()=>{
  const uniforms=new Set<string>();
  for(const support of ['facilities','supplies','security'] as const){
    const attendant:TeamActor={...worker,errand:undefined,support,checkpoint:0};
    const fixture:OfficeProp={...cafe,kind:support==='facilities'?'plant':'bookshelf'};
    const life=new Map<string,OfficeLifePose>([[boss.id,{...goal,propId:fixture.id}]]);
    staffErrands([attendant],[boss],[fixture],life);
    expect(life.has(worker.id)).toBe(false);
    life.clear();
    staffErrands([attendant],[boss],[fixture],life);
    const planLabel=life.get(worker.id)?.label;
    expect(planLabel).toBeTruthy();
    const appearance={} as Appearance;
    const scene={...options,appearance,planLabel};
    expect(staffSocial(attendant,1900,scene).held).toBe(
      support==='facilities'?'water':support==='supplies'?'box':'phone');
    uniforms.add(appearance.top);
    expect(staffSocial({...attendant,responding:true},1900,scene)).toEqual({});
  }
  expect(uniforms.size).toBe(3);
});
