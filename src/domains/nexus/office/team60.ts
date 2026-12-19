import type { OfficeAgent, OfficeArea, OfficeFloor, OfficeProp } from './officeModel';
import {fitFurniture} from './furnitureLayout';
import {isCommonsFloor, isGym} from './commonsFloor';
import {isGamesFloor} from './gamesFloor';
import {venueOf} from './lifeFloors';

// These identities exist only in the local renderer. Never persist them in
// office.agents or forward them to task assignment, the roster or chat.
const professions: [RegExp, string[]][] = [
  [/davinci|diret|ceo|executiv/, ['Assistência executiva','Planejamento','Análise de estratégia','Secretaria']],
  [/financ|fiscal|contáb|gestão/, ['Análise financeira','Conciliação','Controladoria','Análise de custos']],
  [/desenvol|código|tecnolog|engenh|software|program|infra/, ['Desenvolvimento web','QA','Engenharia de dados','Programação']],
  [/marketing|conteúdo|criativ|tráfego|design|social/, ['Design gráfico','Redação','Arte e vídeo','Análise de mídia']],
  [/venda|comercial|atendimento|cliente|suporte/, ['Vendas','Atendimento','Pós-venda','Análise comercial']],
  [/produt|pesquis|catálogo/, ['Pesquisa de produto','Design de produto','Curadoria','Análise de mercado']],
];
const people = ['Íris','Ivo','Alice','Tom','Eva','João','Nara','Hugo','Ester','Davi','Liz','Enzo','Lua','Bento','Elisa','Ian','Sara','Gael','Rita','Raul','Sofia','Otto','Gi','André'];
const families = ['Prado','Pires','Rocha','Leal','Oliveira','Santos','Vale','Reis','Rosa','Mota','Viana','Fernandes','Alves','Dias','Lima','Costa','Silva','Freitas','Vaz','Duarte'];
const habits = [
  ['social','Sociável'],['calm','Tranquilo'],['active','Ativo'],['balanced','Equilibrado'],
] as const;
const hue=['#5db8c0','#d0879c','#6c98d4','#b98ac9','#6ab292','#c7a259','#ca7c60','#89a0b2'];
const hash = (value:string)=>Array.from(value).reduce((n,v)=>Math.imul(n^v.charCodeAt(0),16777619)>>>0,2166136261);
const hour = (value:number)=>String(value%24).padStart(2,'0')+':00';
const starts=[7,10,8,13,9,16,6,22];

export function teamFor(leader:OfficeAgent,size:number) {
  const root=hash(leader.id);
  const roles=professions.find(([match])=>match.test((leader.name+' '+leader.role).toLowerCase()))?.[1]
    ?? ['Planejamento','Coordenação','Análise de processos','Qualidade'];
  return Array.from({length:Math.max(0,Math.min(8,Math.floor(size)))},(_,i)=>{
    const id='~team/'+leader.id+'/'+i;
    const seed=hash(id);
    const [trait,personality]=habits[(root+i)%habits.length];
    const start=i===1 && root%4===1 ? 21 : starts[i]+root%2;
    const name=people[(root+7*i)%people.length]+' '+families[(seed>>>10)%families.length];
    return {id,name,seed,start,shift:hour(start)+' – '+hour(start+9),role:roles[i%roles.length],trait,personality};
  });
}

export interface TeamActor extends OfficeAgent {
  supervisor:string;
  supervisorId:string;
  responding:boolean;
  briefingSeat?:number;
  errand?:'documents'|'coffee'|'returnCoffee';
  department?:number;
  support?:'facilities'|'supplies'|'security';
  checkpoint?:number;
  coffeeSide?:0|1;
}

function breakType(areas:OfficeArea[]) {
  if(isCommonsFloor(areas))return isGym(areas)?'gym':'meal';
  if(isGamesFloor(areas))return 'games';
  const venue=venueOf(areas[0]);
  if(venue==='library'||venue==='cinema')return venue;
  if(areas[0]?.id.startsWith('club-cafe-'))return 'coffee';
}

type Projection={
  leaders:OfficeAgent[]; size:number; realWork:boolean;
  floors:OfficeFloor[]; current:string; areas:OfficeArea[]; props:OfficeProp[];
  visible:OfficeAgent[]; now:number;
};
export function projectTeam({leaders,size,realWork,floors,current,areas,props,visible,now}:Projection){
  const crew:TeamActor[]=[];
  const desks:OfficeProp[]=[];
  const result={crew,desks};
  const rest=breakType(areas);
  const rooms=areas.filter(a=>!a.openPlan && ['bay','private-office','team-office'].includes(a.kind??'bay'));
  if(!size||(!rooms.length&&!rest)||!areas.length)return result;
  const floorSet=new Set(floors.map(f=>f.id));
  const stations=new Map(floors.map(f=>[breakType(f.areas),f.id]));
  const date=new Date(now);
  const minutes=date.getHours()*60+date.getMinutes();
  const capacity=Math.max(0,(rest?6:Math.min(16,rooms.length*3+2))-visible.length);
  if(!capacity)return result;
  const available=new Map<string,number>();
  const occupied=new Map<string,TeamActor>();
  // Round-robin admission prevents one large team from occupying the floor.
  const groups=leaders.filter(l=>l.floorId===current||(rest&&floorSet.has(l.floorId)))
    .map(leader=>({leader,roster:teamFor(leader,size)}));
  const workroom=(leader:OfficeAgent)=>rooms.find(a=>a.id===leader.areaId)??rooms[hash(leader.id)%rooms.length];
  for(let i=0;i<Math.min(8,size)&&crew.length<capacity;i++)for(const {leader,roster} of groups){
    if(crew.length>=capacity)break;
    const worker=roster[i];
    if(!worker)continue;
    const {id,name,role,trait,start,seed}=worker;
    const responding=realWork&&['working','blocked','review'].includes(leader.status);
    const since=(minutes-start*60+1440)%1440;
    // Stagger lunch, social time and exercise. Colleagues sharing a leader
    // have a common break window and a favourite venue.
    const phase=(Math.floor(now/1000)+hash(leader.id)%480+i%2*17)%480;
    const lunch=since>=230+seed%45 && since<275+seed%45;
    const offDuty=since>=540;
    const preferred=trait==='active'?'gym':trait==='calm'?'library':trait==='social'?'games':'cinema';
    const visit=lunch?'meal':offDuty?preferred:phase<95?(i%2?'coffee':preferred):undefined;
    if(offDuty&&(responding||since>=600))continue;
    const destination=!responding&&visit?stations.get(visit):undefined;
    if((destination??leader.floorId)!==current || (!destination&&offDuty))continue;
    const area=rest?areas[0]:workroom(leader);
    const slots=available.get(area.id)??0;
    if(!rest && slots>=2)continue;
    const idle=!!rest || (!responding && (!!visit||phase>=405));
    const model=/desenvol|engenharia|programa|dados/i.test(role)?'dual-monitor':/assist|redação|pesquisa|atendimento/i.test(role)?'laptop':'desktop';
    const member:TeamActor={
      department:professions.findIndex(([,jobs])=>jobs.includes(role)),
      id,name,role,supervisor:leader.name,supervisorId:leader.id,responding,look:seed%9000,
      personality:trait,pace:trait==='calm'?'slow':'normal',areaId:area.id,floorId:current,
      task:'',update:'Equipe virtual',status:idle?'break':'working',color:hue[(seed>>>5)%hue.length],
      workstationModel:model,workStart:hour(start),workEnd:hour(start+9),
      activity:rest==='meal'?'meal':rest==='games'?'pool':undefined,
      appearance:{look:people.indexOf(name.split(' ')[0])%2?'m':'f',gesture:trait==='active'?'lively':'normal'},
    };
    available.set(area.id,slots+1);
    crew.push(member);
    if(!rest)occupied.set(area.id+'/'+slots,member);
  }
  // Seats stay in place when a worker goes to lunch or finishes a shift.
  if(rest)return result;
  for(const area of rooms){
    if(!groups.some(g=>workroom(g.leader).id===area.id))continue;
    for(let slot=0;slot<2;slot++){
      const id=area.id+'/'+slot;
      const occupant=occupied.get(id);
      desks.push({id:'~desk/'+id,agentId:occupant?.id,kind:'workstation',size:66,
        x:area.x+(slot?7:-7),y:area.y-3.8,name:'Estação virtual',
        workstationModel:occupant?.workstationModel??'desktop'});
    }
  }
  if(!desks.length)return result;
  // Existing props always win. A generated desk may not spill into another department.
  const proposed=new Map(desks.map(d=>[d.id,d]));
  const fitted=fitFurniture(areas,[...props,...desks]).filter(d=>{
    const original=proposed.get(d.id);
    return original && Math.abs(d.x-original.x)<=1 && Math.abs(d.y-original.y)<=1;
  });
  const seated=new Set(fitted.map(p=>p.agentId));
  for(const member of crew)if(!seated.has(member.id))member.status='idle';
  // A short stand-up once per cycle. The scene cancels it immediately if a
  // real meeting needs the table, without ever creating a meeting record.
  const round=Math.floor(now/360000);
  const phase=now%360000;
  const free=crew.filter(a=>!a.responding&&a.status==='working');
  if(free.length&&phase>=85000&&phase<152000&&props.some(p=>!p.hidden&&['kitchen-counter','coffee-table'].includes(p.kind))){
    // Both colleagues visit together and return at their own pace. Existing
    // route planning decides how to walk around desks and through the doors.
    const first=free[round%free.length];
    if(first){
      first.errand=phase<124000?'coffee':'returnCoffee';
      first.coffeeSide=0;
      const second=free.find(a=>a!==first&&a.supervisorId===first.supervisorId);
      if(second){second.errand=first.errand;second.coffeeSide=1;}
    }
  }
  if(phase>=183000&&phase<223000){
    const couriers=free.filter(a=>visible.some(v=>v.id===a.supervisorId&&v.status==='working'&&!v.walking));
    if(couriers.length)couriers[round%couriers.length].errand='documents';
  }
  if(phase<70000&&props.some(p=>!p.hidden&&p.kind==='meeting-table')){
    const pairs=crew.flatMap((a,index)=>{
      if(a.responding||a.status!=='working')return [];
      const b=crew.find((w,i)=>i>index&&w.supervisorId===a.supervisorId&&w.status==='working');
      return b?[[a,b]]:[];
    });
    if(pairs.length){
      const [a,b]=pairs[round%pairs.length];
      a.briefingSeat=1;b.briefingSeat=3;
    }
  }
  // Admit a single attendant only after every regular shift and real assignment.
  // The floor has its own local staff, never added to a leader's roster.
  if(crew.length<Math.min(capacity,8)&&groups.length&&!venueOf(areas[0])){
    const shift=minutes<360||minutes>=1260?'security':minutes<780?'facilities':'supplies';
    const [role,color,start,end]={
      facilities:['Serviços gerais','#2c847a',6,13],
      supplies:['Almoxarifado','#b76839',13,21],
      security:['Vigilância','#364766',21,6],
    }[shift] as [string,string,number,number];
    const id='~support/'+current+'/'+shift;
    const seed=hash(id);
    const checkpoint=Math.floor((now+seed%45000)/45000);
    const area=rooms[checkpoint%rooms.length];
    crew.push({
      id,role,color,name:people[seed%people.length]+' '+families[(seed>>>10)%families.length],
      supervisor:'Infraestrutura',supervisorId:'~support/'+current,responding:false,
      floorId:current,areaId:area.id,look:seed%9000,support:shift,checkpoint,
      workStart:hour(start),workEnd:hour(end),pace:'slow',personality:'calm',
      // Reserve no workstation or leisure seat. staffErrands plans this route.
      walking:true,status:'idle',task:'',update:'Apoio local',
    });
  }
  return {crew,desks:fitted};
}
