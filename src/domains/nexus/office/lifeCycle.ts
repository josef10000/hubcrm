import {kitKey} from './floorKit';
import {campusOf,type CampusKey} from './campus';
import {isMuseum} from './museumFloor';
import type { OfficeAgent, OfficeFloor } from './officeModel';
import {venueOf, type Venue} from './lifeFloors';
type Stop = 'plaza'|'market'|'lake'|'bowling'|'sport'|'music'|'cafe'|'nap'|'servers'|'parking'|'pets'|'observatory'|Venue | CampusKey | 'museum' | 'gym' | 'shop' | 'game' | 'base';
export type Routine = {
  energy:number; hunger:number; fun:number; hygiene:number;
  habits?: {day:number; choices:Stop[]}[];
  recent?: Stop[]; updatedAt?:number; lunch?:string;
  stop:Stop; since:number; round:number; contacts:Record<string,number>;
};
export type Lives = Record<string,Routine>;
export const titles:Record<Stop,string> = {
  bowling:'Boliche',sport:'Quadra',music:'Música',cafe:'Cafeteria',nap:'Cochilo',servers:'Data center',
  plaza:'Na praça',market:'Na feira',lake:'No parque',parking:'Estacionamento',pets:'Brincando com os pets',observatory:'Observatório',
  museum:'Visitando a galeria',atrium:'Jardim de inverno',pool:'No solário',garage:'Na garagem',reception:'Na recepção',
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
  const kit=kitKey(f.areas);
  if(kit && Object.hasOwn(titles,kit)) return kit as Stop;
  if(isMuseum(f.areas))return 'museum';
  return campusOf(f.areas) ?? venueOf(f.areas[0]) ?? (f.areas.some(a=>a.openPlan && a.kind==='gym')?'gym'
    :f.areas.some(a=>a.openPlan && a.kind==='shop')?'shop'
    :f.areas.some(a=>a.openPlan && a.kind==='game')?'game':'base');
}
export function initial(agent:OfficeAgent,now:number):Routine {
  const seed=agent.look%25;
  return {updatedAt:now,energy:75-seed,hunger:35+seed,fun:45+seed,hygiene:85,stop:'base',round:0,since:now,contacts:{}};
}
const clamp=(n:number)=>Math.min(100,Math.max(0,n));

const dayMs=86400000;
export function mood(r:Routine){
  if(r.energy<25)return 'Com sono';
  if(r.hunger>=70)return 'Com fome';
  if(r.fun<25)return 'Entediado';
  if(r.fun>75 && r.energy>55)return 'Animado';
  return 'Tranquilo';
}

// One vote per activity and calendar day, irrespective of how long the tab was open.
function remember(life:Routine,now:number){
  const today=Math.floor((now-new Date(now).getTimezoneOffset()*60000)/dayMs);
  const days=(life.habits??[]).filter(d=>d.day<=today&&d.day>today-28);
  if(life.stop==='base'||life.since+20000>now)return days;
  const last=days.at(-1);
  if(last?.day!==today)days.push({day:today,choices:[life.stop]});
  else if(!last.choices.includes(life.stop))days[days.length-1]={day:today,choices:[...last.choices,life.stop]};
  return days;
}

export function favorites(life:Routine){
  const visits=new Map<Stop,number>();
  for(const day of life.habits??[])for(const choice of day.choices){
    if(['garage','parking','reception','shop','spa'].includes(choice))continue;
    visits.set(choice,(visits.get(choice)??0)+1);
  }
  return [...visits].filter(([,days])=>days>=3).sort((a,b)=>b[1]-a[1]).map(([stop])=>stop);
}

function commute(agent:OfficeAgent,now:number):Stop|undefined{
  const date=new Date(now);
  const clock=date.getHours()*3600+date.getMinutes()*60+date.getSeconds();
  const seconds=(time:string)=>Number(time.slice(0,2))*3600+Number(time.slice(3))*60;
  const start=seconds(agent.workStart||'09:00'),end=seconds(agent.workEnd||'18:00');
  if(start===end)return;
  const offset=agent.look%5*6;
  const before=(start-clock-offset+86400)%86400;
  const after=(clock-end-offset+86400)%86400;
  if((before>90&&before<=120)||(after>=90&&after<120))return 'plaza';
  if(before>0&&before<=90)return before>60?'parking':before>30?'garage':'reception';
  if(after<90)return after<30?'reception':after<60?'garage':'parking';
  if(before===0||after<150)return 'base';
}

export function evolve(agent:OfficeAgent, prev:Routine, now:number, options:Set<Stop>):Routine {
  if (!free(agent)) return {...prev, stop:'base', since:now, updatedAt:now};
  const {stop}=prev;
  const next={...prev,updatedAt:now,
    energy:clamp(prev.energy+(['garden','cinema','library','terrace','atrium','pool','nap','pets','observatory','lake','plaza'].includes(stop)?6:(stop==='gym'||stop==='sport')?-3:-1)),
    hunger:clamp(prev.hunger+(stop==='shop'?-7:stop==='market'?-3:stop==='gym'?3:1)),
    hygiene:clamp(prev.hygiene+(stop==='spa'?9:(stop==='gym'||stop==='sport')?-6:-0.5)),
    fun:clamp(prev.fun+(stop==='base'?-2:3)),
  };
  const trip=commute(agent,now);
  if(trip && options.has(trip))return {...next,stop:trip,since:trip===stop?prev.since:now};
  const working=duty(agent,now);
  const pace=agent.pace==='slow'?1.45:agent.pace==='fast'?0.75:1;
  const stagger=(agent.look*13)%23;
  const duration=pace*(stop==='base' ? (working ? 35 : 18)+stagger : (working?44:72)+stagger);
  if(now-prev.since<duration*1000) return next;
  const rotation:Stop[]=agent.personality==='active'?['gym','game','studio','terrace','garden','cinema','library']
    :agent.personality==='calm'?['library','garden','cinema','terrace','studio','game','gym']
    :agent.personality==='social'?['terrace','game','cinema','studio','gym','garden','library']
    :['gym','game','library','studio','garden','cinema','terrace'];
  rotation.splice(2,0,agent.personality==='active'?'pool':'museum');
  rotation.splice(5,0,'atrium');
  rotation.splice(3,0,agent.personality==='active'?'sport':agent.personality==='calm'?'pets':'cafe');
  rotation.splice(6,0,'bowling','music');
  rotation.push(agent.personality==='active'?'museum':'pool','cafe','pets','sport','servers','observatory','nap','lake','market','plaza');
  const habits=remember(prev,now);
  const candidates:Stop[]=[];
  if(stop==='gym'||stop==='sport'||next.hygiene<30) candidates.push('spa');
  const local=new Date(now);
  const day=local.toDateString();
  const minutes=local.getHours()*60+local.getMinutes();
  const lunch=minutes>=720+stagger && minutes<840;
  if(stop==='spa'||next.hunger>=70||(lunch && prev.lunch!==day)) candidates.push('shop');
  if(working && stop!=='base') candidates.push('base');
  if(next.energy<25)candidates.push('nap');
  if(!working && (minutes<360 || minutes>=1380)) candidates.push('observatory','garden','library','cinema');
  if(next.energy<25) candidates.push('garden','library');
  if(next.fun<20) candidates.push('game','cinema');
  const index=(prev.round+(agent.personality?0:agent.look))%rotation.length;
  const recent=prev.recent??[];
  const preferences=[...rotation.slice(index),...rotation.slice(0,index)];
  if(prev.round%4===3)candidates.push(...favorites({...prev,habits}).filter(k=>!recent.includes(k)));
  candidates.push(...preferences.filter(item=>!recent.includes(item)),...preferences,'base');
  const choice=candidates.find(item=>item!==stop && options.has(item)) ?? 'base';
  return {...next,habits,stop:choice,since:now,
    recent:choice==='base'?recent:[choice,...recent].slice(0,3),
    lunch:choice==='shop' && lunch?day:prev.lunch, round:prev.round+Number(rotation.includes(choice))};
}

// Resume in bounded time. An extended absence starts a fresh local routine,
// retaining relationships and recent choices without inventing social events.
export function resumeRoutine(agent:OfficeAgent, previous:Routine | undefined, now:number, options:Set<Stop>):Routine {
  if(!previous) return initial(agent,now);
  const at=previous.updatedAt??previous.since;
  if(!free(agent)) return evolve(agent,previous,now,options);
  if(!Number.isFinite(at)||at>now||!options.has(previous.stop)||now-at>1800000) {
    const fresh={...initial(agent,now),contacts:previous.contacts,recent:previous.recent,habits:previous.habits,
      round:previous.round,lunch:previous.lunch};
    return evolve(agent,{...fresh,since:now-((now%90000)+agent.look*3000)},now,options);
  }
  let current=previous;
  for(let t=at+5000;t<=now;t+=5000) current=evolve(agent,current,t,options);
  return current;
}

// Join a nearby friend's activity only at a natural decision boundary.
export function gather(agents:OfficeAgent[],previous:Lives,next:Lives,floors:OfficeFloor[],now:number){
  const groups:Partial<Record<Stop,number>>={lake:3,market:2,plaza:2,game:2,bowling:2,sport:2,cafe:3,shop:4,music:3,pets:2,terrace:3};
  const operations=new Map(floors.map(f=>[f.id,f.operationId]));
  const available=agents.filter(a=>free(a)&&next[a.id]&&operations.has(a.floorId)&&!commute(a,now));
  for(const a of available){
    const r=next[a.id];
    if(previous[a.id]?.stop!=='base'||r.stop==='base'||r.stop==='shop'||r.stop==='spa'||r.energy<25)continue;
    const same=available.filter(b=>operations.get(a.floorId)===operations.get(b.floorId));
    const friends=same.filter(b=>b.id!==a.id&&(r.contacts[b.id]>0||a.personality==='social'))
      .sort((b,c)=>(r.contacts[c.id]??0)-(r.contacts[b.id]??0));
    for(const b of friends){
      const friend=next[b.id],capacity=groups[friend.stop];
      if(!capacity||friend.since>=r.since||now-friend.since>30000||r.recent?.slice(1).includes(friend.stop))continue;
      if(same.filter(p=>next[p.id].stop===friend.stop).length>=capacity)continue;
      next[a.id]={...r,stop:friend.stop,recent:[friend.stop,...(previous[a.id].recent??[])].slice(0,3)};
      break;
    }
  }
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

// Seat the first available pair together without assigning an activity to busy agents.
export function projectTeam(agents:OfficeAgent[], lives:Lives, floors:OfficeFloor[], live:boolean) {
  const visitors=agents.map(a=>position(a,lives,floors,live));
  const pool=new Map<string,OfficeAgent[]>();
  for(const [index,a] of visitors.entries()){
    if(a===agents[index]||!free(a)||lives[a.id]?.stop!=='game')continue;
    const pair=pool.get(a.floorId)??[];
    if(pair.length<2)pair.push(a);
    pool.set(a.floorId,pair);
  }
  for(const pair of pool.values()){
    if(pair.length===2 && pair.some(a=>a.activity==='pool'||a.personality==='social')){
      for(const a of pair) a.activity='pool';
    }
  }
  return visitors;
}
