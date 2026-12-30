import {price,nextStamp} from './world12/pocket17';
import {clubSchedule,affinity,lifeProfile,lifeSeed} from './lifeProfile';
import {trucksOpen as truckHours} from './urban45';
import {isShopOpen,shopFor} from './urbanHours';
import {kitKey} from './floorKit';
import {campusOf,type CampusKey} from './campus';
import {isMuseum} from './museumFloor';
import type { OfficeAgent, OfficeFloor } from './officeModel';
import {venueOf, type Venue} from './lifeFloors';
type Stop = 'playStudio'|'musicStudio'|keyof typeof import('./world12/places17').places17 | keyof typeof import('./world12/campus14').campus14 | typeof import('./outside45').newPlaces[number]|'plaza'|'market'|'lake'|'bowling'|'sport'|'music'|'cafe'|'nap'|'servers'|'parking'|'pets'|'observatory'|Venue | CampusKey | 'museum' | 'gym' | 'shop' | 'game' | 'base';
export const visitLabels={cafe:'Pausa para café',books:'Leitura na livraria',restaurant:'Refeição no restaurante',grocery:'Compras no mercado',store:'Compras na loja'};
type Memory = {stop:Stop;at:number;withId?:string;shop?:keyof typeof visitLabels};
export type Routine = {
  pocket?:import('./world12/pocket17').Pocket;
  hydration:number; social:number; servedSince?:number; memories?:Memory[];
  energy:number; hunger:number; fun:number; hygiene:number;
  habits?: {day:number; choices:Stop[]}[];
  recent?: Stop[]; updatedAt?:number; lunch?:string;
  stop:Stop; since:number; round:number; contacts:Record<string,number>;
};
export type Lives = Record<string,Routine>;
export const titles:Record<Stop,string> = {
  playStudio:'Symples Play',musicStudio:'Symples Music',
  arena:'Campeonato de arcade',sushi:'Na casa de sushi',sauna:'Na sauna',konbini:'Na loja de conveniência',planetarium:'No planetário',robotics:'Montando robôs',atelier:'No ateliê',greenhouse:'Na estufa botânica',
  photo:'Sessão fotográfica', workshop:'Na oficina', foodcourt:'Na praça de alimentação', aquarium:'No aquário', fair:'No parque de diversões', courts:'Treino em quadra', railway:'Na estação ferroviária', auditorium:'No auditório', hotel:'No hotel', hospital:'Em consulta',
  zen:'Jardim japonês',lookout:'No mirante',beach:'No clube',petpark:'Passeando com os pets',
  openCinema:'Cinema urbano',trucks:'No food truck',track:'Corrida',metro:'Na estação',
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
  const seed=lifeSeed(agent.id)%25;
  return {updatedAt:now,hydration:80-seed,social:65-seed,energy:75-seed,hunger:35+seed,fun:45+seed,hygiene:85,stop:'base',round:0,since:now,contacts:{}};
}
const clamp=(n:number)=>Math.min(100,Math.max(0,n));

const dayMs=86400000;
export function mood(r:Routine){
  if(r.energy<25)return 'Com sono';
  if(r.hunger>=70)return 'Com fome';
  if(r.hydration<30)return 'Com sede';
  if(r.social<25)return 'Quer companhia';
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

export function weekend(now:number){
  const day=new Date(now).getDay();
  return day===6 || day===0;
}

// Memories are local, bounded, and intentionally omit job descriptions and real-world events.
export function readMemories(data:unknown,now:number):Memory[]{
  if(!Array.isArray(data))return [];
  return data.filter(m=>m && typeof m.stop==='string' && Object.hasOwn(titles,m.stop) &&
    Number.isFinite(m.at) && m.at<=now && now-m.at<7*dayMs &&
    (m.shop===undefined || (typeof m.shop==='string' && Object.hasOwn(visitLabels,m.shop))) &&
    (m.withId===undefined || typeof m.withId==='string')).slice(0,12)
    .map(({stop,at,withId,shop})=>({stop,at,withId,shop}));
}
export function noteVisit(life:Routine,now:number,withId?:string,shop?:Memory['shop']):Routine {
  if((life.stop==='base'&&!withId)||now-life.since<15000)return life;
  const memories=readMemories(life.memories,now);
  const last=memories[0];
  if(last?.stop===life.stop && last.at>=life.since){
    if(shop)return {...life,memories:[{...last,at:now,shop},...memories.slice(1)]};
    if(!withId || last.withId===withId)return life;
    if(!last.withId)shop=last.shop;
    if(!last.withId)memories.shift();
  }
  return {...life,memories:[{at:now,stop:life.stop,withId,shop},...memories].slice(0,12)};
}

export function connectPair(lives:Lives,first:string,second:string,now:number){
  if(first===second || !lives[first] || !lives[second] || lives[first].stop!==lives[second].stop)return;
  for(const [id,friend] of [[first,second],[second,first]]){
    const r=lives[id];
    const count=Number(r.contacts[friend])||0;
    lives[id]=noteVisit({...r,social:clamp(r.social+16),contacts:{...r.contacts,[friend]:count+1}},now,friend);
  }
}

function commute(agent:OfficeAgent,now:number):Stop|undefined{
  const date=new Date(now);
  const clock=date.getHours()*3600+date.getMinutes()*60+date.getSeconds();
  const seconds=(time:string)=>Number(time.slice(0,2))*3600+Number(time.slice(3))*60;
  const start=seconds(agent.workStart||'09:00'),end=seconds(agent.workEnd||'18:00');
  if(start===end||weekend(now))return;
  const offset=lifeSeed(agent.id)%5*6;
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
  let next:Routine={...prev,updatedAt:now,
    hydration:clamp(prev.hydration+(['cafe','terrace','shop'].includes(stop)?8:(stop==='gym'||stop==='sport'||stop==='track')?-3:-.65)),
    social:clamp(prev.social-(agent.personality==='social'?1:agent.personality==='calm'?0.35:0.6)),
    energy:clamp(prev.energy+(['sauna','planetarium','greenhouse','garden','cinema','library','terrace','atrium','pool','nap','pets','observatory','lake','plaza','zen','beach','lookout'].includes(stop)?6:(stop==='gym'||stop==='sport'||stop==='track')?-3:-1)),
    hunger:clamp(prev.hunger+(stop==='shop'||stop==='foodcourt'||stop==='sushi'||stop==='konbini'||stop==='trucks'?-7:stop==='gym'?3:1)),
    hygiene:clamp(prev.hygiene+(stop==='spa'?9:(stop==='gym'||stop==='sport'||stop==='track')?-6:-0.5)),
    fun:clamp(prev.fun+(stop==='base'?-2:3)),
  };
  if(now-prev.since>=20000 && prev.servedSince!==prev.since && options.has(stop)){
    const shop=shopFor(stop,agent.look,now);
    if(shop){
      next.servedSince=prev.since;
      if(shop==='restaurant'||shop==='grocery')next.hunger=clamp(next.hunger-(shop==='restaurant'?40:20));
      else if(shop==='cafe')next.hydration=clamp(next.hydration+35);
      else next.fun=clamp(next.fun+25);
      next=noteVisit(next,now,undefined,shop);
    }
  }
  const trip=commute(agent,now);
  if(trip && options.has(trip))return {...next,stop:trip,since:trip===stop?prev.since:now};
  const offDay=weekend(now);
  const working=!offDay && duty(agent,now);
  const marketOpen=isShopOpen('grocery',now);
  if((stop==='market'&&!marketOpen)||(stop==='trucks'&&!truckHours(now)))return {...next,stop:'base',since:now};
  const profile=lifeProfile(agent);
  const pace=profile.pace==='slow'?1.45:profile.pace==='fast'?0.75:1;
  const stagger=profile.breakDelay;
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
  rotation.splice(4,0,agent.personality==='active'?'track':agent.personality==='calm'?'zen':'trucks');
  rotation.push('petpark','lookout','openCinema','metro','track','beach','zen','trucks');
  rotation.push('arena','sushi','sauna','konbini','planetarium','robotics','atelier','greenhouse');
  rotation.push('photo','workshop','foodcourt','aquarium','fair','courts','railway','auditorium','hotel','hospital');
  const habits=remember(prev,now);
  const candidates:Stop[]=[];
  if(stop==='gym'||stop==='sport'||stop==='track'||next.hygiene<30) candidates.push('spa');
  const local=new Date(now);
  const day=local.toDateString();
  const minutes=local.getHours()*60+local.getMinutes();
  const lunch=minutes>=720+stagger && minutes<840;
  if(stop==='spa'||next.hunger>=70||(lunch && prev.lunch!==day)) candidates.push('shop');
  if(working && stop!=='base') candidates.push('base');
  if(next.energy<25)candidates.push('nap');
  if(!working && stop==='base' && next.hydration>=30 && local.getDay()===clubSchedule[profile.circle] &&
     minutes>=1110 && minutes<1170 && !prev.recent?.includes(profile.circle)) candidates.push(profile.circle);
  if(!working&&stop==='base'&&prev.round%3===1){
    const choice:Stop=minutes>=1080&&minutes<1320?'openCinema':minutes>=1320?'lookout':
      agent.personality==='active'?'track':agent.personality==='calm'?'zen':agent.personality==='social'?'trucks':'petpark';
    if(!prev.recent?.includes(choice))candidates.push(choice);
  }
  if(next.hydration<30)candidates.push('cafe','terrace','shop');
  if(!working && (minutes<360 || minutes>=1380)) candidates.push('observatory','garden','library','cinema');
  if(next.energy<25) candidates.push('garden','library');
  if(next.fun<20) candidates.push('game','cinema');
  // Stable interests and chronotypes guide only discretionary time.
  if (!working && stop==='base' && prev.round%5===2 && !prev.recent?.includes(profile.interest)) {
    const active = profile.rhythm==='early' ? minutes>=360 && minutes<660 : profile.rhythm==='day' ?
      minutes>=660 && minutes<1080 : minutes>=1080 && minutes<1380;
    if(active)candidates.push(profile.interest);
  }
  const index=(prev.round+(agent.personality?0:lifeSeed(agent.id)))%rotation.length;
  const recent=prev.recent??[];
  if(next.social<25)candidates.push(...(['cafe','game','bowling','music','plaza'] as Stop[]).filter(k=>!recent.includes(k)));
  if(offDay && prev.round%2===0){
    const outings:Stop[]=agent.personality==='active'?['lake','sport','pool','bowling']:
      agent.personality==='calm'?['museum','lake','library','pets']:['market','plaza','music','cinema'];
    if(minutes>=360 && minutes<1380)candidates.push(...outings.filter(k=>!recent.includes(k)));
  }
  if(prev.pocket && !working && prev.round%3===2){
    const goal=nextStamp(lifeSeed(agent.id),prev.pocket);
    if(goal&&goal[1]<=prev.pocket.balance&&!recent.includes(goal[0]))candidates.push(goal[0]);
  }
  const preferences=[...rotation.slice(index),...rotation.slice(0,index)];
  if(prev.round%4===3)candidates.push(...favorites({...prev,habits}).filter(k=>!recent.includes(k)));
  // Leave the first outing to the configured personality. Later breaks
  // alternate between personal interests and discovering other activities.
  if(prev.round>0 && prev.round%4!==3){
    const interests:Stop[]=[profile.favorite,profile.circle,profile.sport,'library','trucks'];
    const preferred=interests[(prev.round-1)%interests.length];
    if(!recent.includes(preferred))candidates.push(preferred);
  }
  candidates.push(...preferences.filter(item=>!recent.includes(item)),...preferences,'base');
  const choice=candidates.find(item=>item!==stop && options.has(item) && (item==='shop'||item==='foodcourt'||price(item)<=(prev.pocket?.balance??99)) && (item!=='market'||marketOpen)&&(item!=='trucks'||truckHours(now))) ?? 'base';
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
      round:previous.round,lunch:previous.lunch,memories:readMemories(previous.memories,now)};
    return evolve(agent,{...fresh,since:now-((now%90000)+lifeSeed(agent.id)%25*3000)},now,options);
  }
  let current=previous;
  for(let t=at+5000;t<=now;t+=5000) current=evolve(agent,current,t,options);
  return current;
}

// Join a nearby friend's activity only at a natural decision boundary.
export function gather(agents:OfficeAgent[],previous:Lives,next:Lives,floors:OfficeFloor[],now:number){
  const groups:Partial<Record<Stop,number>>={library:3,garden:3,cinema:4,arena:6,sushi:4,sauna:2,konbini:2,planetarium:4,robotics:3,atelier:3,greenhouse:2,photo:2,workshop:2,foodcourt:4,aquarium:3,fair:3,courts:4,auditorium:4,zen:2,track:2,petpark:2,openCinema:4,beach:3,trucks:3,lookout:2,metro:2,lake:3,market:2,plaza:2,game:2,bowling:2,sport:2,cafe:3,shop:4,music:3,pets:2,terrace:3};
  const operations=new Map(floors.map(f=>[f.id,f.operationId]));
  const available=agents.filter(a=>free(a)&&next[a.id]&&operations.has(a.floorId)&&!commute(a,now));
  const profiles=new Map(available.map(a=>[a.id,lifeProfile(a)]));
  for(const a of available){
    const r=next[a.id];
    if(previous[a.id]?.stop===r.stop||r.stop==='base'||r.stop==='shop'||r.stop==='spa'||r.energy<25||r.hydration<30)continue;
    if(previous[a.id]?.stop!=='base' && !weekend(now) && r.social>=25)continue;
    const same=available.filter(b=>operations.get(a.floorId)===operations.get(b.floorId));
    const profile=profiles.get(a.id)!;
    const friends=same.filter(b=>b.id!==a.id).map(b=>{
      const other=profiles.get(b.id)!;
      const contacts=Number(r.contacts[b.id])||0;
      const score=contacts*3+affinity(profile,other);
      return {member:b,score,eligible:contacts>0||profile.circle===other.circle||a.personality==='social'||r.social<25};
    }).filter(match=>match.eligible).sort((left,right)=>right.score-left.score||left.member.id.localeCompare(right.member.id));
    for(const {member:b} of friends){
      const friend=next[b.id],capacity=groups[friend.stop];
      if(!capacity || friend.stop===r.stop || (friend.stop==='market'&&!isShopOpen('grocery',now)) || (friend.stop==='trucks'&&!truckHours(now)))continue;
      if(friend.since>r.since || (friend.since===r.since && b.id>a.id) || now-friend.since>30000 || r.recent?.slice(1).includes(friend.stop))continue;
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
  return visitors.map(a=>{
    if(!free(a)||!lives[a.id])return a;
    const {pace,gesture,topStyle}=lifeProfile(a);
    return {...a,pace,appearance:{...a.appearance,gesture,topStyle}};
  });
}
