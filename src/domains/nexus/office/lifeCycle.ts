import type { OfficeAgent, OfficeFloor } from './officeModel';
import {venueOf, type Venue} from './lifeFloors';
type Stop = Venue | 'gym' | 'shop' | 'game' | 'base';
export type Routine = {
  energy:number; hunger:number; fun:number; hygiene:number;
  stop:Stop; since:number; round:number; contacts:Record<string,number>;
};
export type Lives = Record<string,Routine>;
export const titles:Record<Stop,string> = {
  gym:'Treino', spa:'Banho', shop:'Refeição', game:'Jogos', library:'Leitura', terrace:'Café no terraço',
  garden:'Pausa no jardim', studio:'Gravação', cinema:'Cinema', base:'Na base',
};
export function duty(agent:OfficeAgent, now:number){
  const time = new Date(now).toTimeString().slice(0,5);
  const start=agent.workStart || '09:00', end=agent.workEnd || '18:00';
  return start<end ? time>=start && time<end : time>=start || time<end;
}
export function free(a:OfficeAgent){
  return !a.walking && (a.status==='idle'||a.status==='break');
}
export function destination(f:OfficeFloor):Stop {
  return venueOf(f.areas[0]) ?? (f.areas.some(a=>a.openPlan && a.kind==='gym')?'gym'
    :f.areas.some(a=>a.openPlan && a.kind==='shop')?'shop'
    :f.areas.some(a=>a.openPlan && a.kind==='game')?'game':'base');
}
export function initial(agent:OfficeAgent,now:number):Routine {
  const seed=agent.look%25;
  return {energy:75-seed,hunger:35+seed,fun:45+seed,hygiene:85,stop:'base',round:0,since:now,contacts:{}};
}
const clamp=(n:number)=>Math.min(100,Math.max(0,n));

export function evolve(agent:OfficeAgent, prev:Routine, now:number, options:Set<Stop>):Routine {
  if (!free(agent)) return {...prev, stop:'base', since:now};
  const {stop}=prev;
  const next={...prev,
    energy:clamp(prev.energy+(['garden','cinema','library','terrace'].includes(stop)?6:stop==='gym'?-3:-1)),
    hunger:clamp(prev.hunger+(stop==='shop'?-7:stop==='gym'?3:1)),
    hygiene:clamp(prev.hygiene+(stop==='spa'?9:stop==='gym'?-6:-0.5)),
    fun:clamp(prev.fun+(stop==='base'?-2:3)),
  };
  const working=duty(agent,now);
  const duration=stop==='base' ? (working ? 45 : 18)+agent.look%23 : 72+agent.look%18;
  if(now-prev.since<duration*1000) return next;
  const rotation:Stop[]=agent.personality==='active'?['gym','game','studio','terrace','garden','cinema','library']
    :agent.personality==='calm'?['library','garden','cinema','terrace','studio','game','gym']
    :agent.personality==='social'?['terrace','game','cinema','studio','gym','garden','library']
    :['gym','game','library','studio','garden','cinema','terrace'];
  const candidates:Stop[]=[];
  if(stop==='gym'||next.hygiene<30) candidates.push('spa');
  if(stop==='spa'||next.hunger>=70) candidates.push('shop');
  if(working && stop!=='base') candidates.push('base');
  if(next.energy<25) candidates.push('garden','library');
  if(next.fun<20) candidates.push('game','cinema');
  const index=(prev.round+(agent.personality?0:agent.look))%rotation.length;
  candidates.push(...rotation.slice(index),...rotation.slice(0,index),'base');
  const choice=candidates.find(item=>item!==stop && options.has(item)) ?? 'base';
  return {...next,stop:choice,since:now,round:prev.round+Number(rotation.includes(choice))};
}

export function position(agent:OfficeAgent,lives:Lives,floors:OfficeFloor[],live:boolean) {
  const life=lives[agent.id];
  if(!life||!free(agent)||life.stop==='base') return agent;
  const home=floors.find(f=>f.id===agent.floorId);
  const target=floors.find(f=>f.operationId===home?.operationId && destination(f)===life.stop);
  if(!target) return agent;
  const area=target.areas.find(a=>a.kind===life.stop)??target.areas[0];
  if(!area) return agent;
  return {...agent,floorId:target.id,areaId:area.id,activity:life.stop==='shop'?'meal' as const:life.stop==='game' && life.round%2===0?'pool' as const:undefined,
    ...(!live?{update:titles[life.stop],status:'break' as const}:{})};
}
