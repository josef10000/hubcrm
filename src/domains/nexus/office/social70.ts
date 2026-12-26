import type {Appearance,HeldItem,Pose} from '../officeArt/art/api';
import type {OfficeAgent,OfficeProp} from './officeModel';
import type {TeamActor} from './team60';
import type {OfficeLifePose} from './useOfficeLife';

type Point={x:number;y:number};
type ActorView={agent:OfficeAgent;point:Point;route:readonly Point[]};
type Cast=ReadonlyMap<string,ActorView>;
type Scene={
  appearance:Appearance;actors:Cast;moving:boolean;arrived:boolean;atStation:boolean;
  still?:boolean;usingKit?:boolean;briefing?:boolean;celebrating?:boolean;planLabel?:string;
};
type Action={pose?:Pose;held?:HeldItem;bubble?:string};
const uniforms:readonly [Appearance['topStyle'],string,string][]=[
  ['jacket','#38475c','#efb86a'],['shirt_tie','#d0e5de','#248777'],
  ['hoodie','#405890','#6ad9ee'],['sweater','#b36762','#f2c586'],
  ['polo','#317382','#b5dfcc'],['blouse','#825a93','#efc5e7'],
];
const supportUniforms={
  facilities:['polo','#2c847a','#bcedb6','cap'],
  supplies:['jacket','#b76839','#ffda72','cap'],
  security:['shirt_tie','#364766','#e4bc68','glasses'],
} as const;
const deskTopics=['Uma revisão?','Vamos conferir?','Veja este rascunho.','Uma ideia…','Que tal este plano?'];
const pairTopics=[['Pausa pro café?', 'Vamos!'],['Um café?', 'Sem açúcar!'],['Vamos juntos?', 'Já vou!']];

// Return a temporary destination only. No agent task, real seat or room is changed.
export function staffErrands(crew:readonly TeamActor[],leaders:readonly OfficeAgent[],props:readonly OfficeProp[],life:Map<string,OfficeLifePose>){
  const coffee=crew.filter(a=>!a.responding&&a.errand==='coffee');
  const counter=coffee.length&&props.find(p=>!p.hidden&&['kitchen-counter','coffee-table'].includes(p.kind));
  if(counter&&!Array.from(life.values()).some(p=>p.propId===counter.id)){
    const angle=(counter.rotation??0)*Math.PI/180;
    coffee.slice(0,2).forEach((a,i)=>{
      const dx=counter.kind==='coffee-table'?(counter.size*.375+24):28;
      const side=(i?1:-1)*dx;
      const front=counter.kind==='coffee-table'?0:38;
      life.set(a.id,{
        x:counter.x+(side*Math.cos(angle)-front*Math.sin(angle))/10,
        y:counter.y+(side*Math.sin(angle)+front*Math.cos(angle))/6.4,
        label:'Pausa para café',moving:false,seated:false,social:true,partner:coffee[1-i]?.id,
        facing:i?'left':'right',propId:counter.id,
      });
    });
  }
  const attendant=crew.find(a=>a.support&&!a.responding);
  if(attendant){
    const stop=attendant.checkpoint??0;
    const kinds=attendant.support==='security'?['whiteboard','bookshelf','desk']:
      attendant.support==='facilities'?['plant','kitchen-counter','coffee-table']:['bookshelf','whiteboard','desk'];
    const points=props.filter(p=>!p.hidden&&kinds.includes(p.kind));
    // Once per round the attendant visits the next room instead. The default
    // area target is also the fallback whenever everyone is using the props.
    const reservations=Array.from(life.values());
    const index=stop%(points.length+1);
    if(index!==points.length)for(let n=0;n<points.length;n++){
      const target=points[(index+n)%points.length];
      if(reservations.some(p=>p.propId===target.id))continue;
      const side=target.x>50?-1:1;
      const x=target.x+side*(target.size*.375+22)/10;
      const y=target.y;
      if(reservations.some(p=>Math.hypot((p.x-x)*10,(p.y-y)*6.4)<35))continue;
      life.set(attendant.id,{x,y,facing:side>0?'left':'right',moving:false,social:false,seated:false,
        label:attendant.support==='security'?'Em ronda':attendant.support==='supplies'?'Reposição':
          target.kind==='plant'?'Regando':'Organizando'});
      break;
    }
  }
  const courier=crew.find(a=>!a.responding&&a.errand==='documents');
  if(!courier||!leaders.some(l=>l.id===courier.supervisorId&&l.status==='working'&&!l.walking))return;
  const seat=life.get(courier.supervisorId);
  if(!seat?.seated)return;
  const side=seat.x>50?-1:1;
  life.set(courier.id,{x:seat.x+5.8*side,y:seat.y+1.5,partner:courier.supervisorId,
    moving:false,seated:false,social:true,label:'Entregando documentos',facing:side===1?'left':'right'});
}

// Slow the faster companion, without waiting in a doorway or steering through other people.
export function staffPace(person:TeamActor,actor:ActorView,cast:Cast){
  if(person.responding || !actor.route.length || (!person.errand&&!person.briefingSeat))return 1;
  const ahead=actor.route[0];
  const dx=ahead.x-actor.point.x,dy=ahead.y-actor.point.y;
  for(const other of cast.values()){
    if(other===actor||!other.route.length||!('supervisorId' in other.agent)||other.agent.supervisorId!==person.supervisorId)continue;
    const ax=actor.point.x-other.point.x,ay=actor.point.y-other.point.y;
    const gap=Math.hypot(ax,ay);
    const bx=other.route[0].x-other.point.x,by=other.route[0].y-other.point.y;
    if(gap>46&&gap<112&&dx*ax+dy*ay>0&&dx*bx+dy*by>0)return .69;
  }
  return 1;
}

export function staffSocial(person:TeamActor,time:number,s:Scene):Action {
  const look=s.appearance;
  if(person.support){
    const [style,top,accent,accessory]=supportUniforms[person.support];
    look.topStyle=style;look.top=top;look.topAccent=accent;
    look.lanyard=accent;look.accessory=accessory;look.accessoryColor=top;
    look.pattern=person.support==='security'?'plain':'stripe';
    look.bottomStyle='pants';look.bottom='#293548';
    if(s.still||s.celebrating||person.responding||!s.planLabel)return {};
    const held=person.support==='supplies'?'box':person.support==='security'?'phone':
      s.planLabel==='Regando'?'water':'tray';
    if(!s.arrived||s.moving)return {held};
    const phase=(time+person.look*391)%15600;
    return {held,pose:phase<3600?'use':'stand',bubble:phase<1400?s.planLabel:undefined};
  }
  if(look.pattern!=='sports'&&person.status==='working'){
    const uniform=uniforms[person.department??-1]??['polo','#526d88','#ebbc7d'];
    look.topStyle=uniform[0];look.top=uniform[1];look.topAccent=uniform[2];
    look.lanyard=uniform[2];look.watch=person.look%2===1;
    look.pattern=person.look%4===0?'stripe':'plain';
  }
  if(s.still||s.celebrating||s.usingKit||person.responding)return {};
  const me=s.actors.get(person.id);
  if(!me)return {};
  const slot=Math.floor(time/18000);
  const speak=time%18000;
  // Select one short exchange per floor, never business statistics or claims.
  let index=0,count=0,nearby=false,leaderHere=false;
  for(const other of s.actors.values()){
    if(other.agent.id===person.id)index=count;
    if('supervisorId' in other.agent)count++;
    if(other===me||Math.hypot(other.point.x-me.point.x,other.point.y-me.point.y)>112)continue;
    if(other.agent.id===person.supervisorId&&!other.route.length)leaderHere=true;
    if('supervisorId' in other.agent&&other.agent.supervisorId===person.supervisorId)nearby=true;
  }
  const speaking=count>0&&index===slot%count&&speak<3000;
  const briefing=s.briefing&&s.arrived;
  if(briefing){
    const side=person.briefingSeat===1?0:1;
    const turn=time%48000;
    if(turn>=side*3400&&turn<side*3400+2900)
      return {pose:'talk',bubble:side?'Vamos ver juntos.':deskTopics[Math.floor(time/48000)%deskTopics.length]};
    return {};
  }
  if(s.planLabel==='Entregando documentos'){
    if(s.moving||!s.arrived)return {held:'papers'};
    if(leaderHere)return {held:'papers',pose:'talk',bubble:speaking?'Aqui está a pasta.':undefined};
    return {held:'papers',pose:'read'};
  }
  if(s.planLabel==='Pausa para café'&&person.errand==='coffee'){
    if(!s.arrived)return {};
    const side=person.coffeeSide??0;
    const turn=time%31000-side*3200;
    if(nearby&&turn>=0&&turn<2600)
      return {pose:'talk',held:'coffee',bubble:pairTopics[Math.floor(time/31000)%pairTopics.length][side]};
    // Stagger a sip and a brief cup-down pause at the counter.
    const cycle=(time+side*2900+person.id.length*173)%9700;
    if(cycle>8100)return {pose:'stand'};
    return {held:'coffee',pose:cycle<1800?'drink':'stand'};
  }
  if(person.errand==='returnCoffee'&&s.moving)return {held:'coffee'};
  if(s.moving&&nearby&&speaking)return {bubble:'Vamos juntos?'};
  if(!s.arrived)return {};
  const beat=(time+person.look*919)%62000;
  if(s.atStation){
    if(beat<2400)return {pose:'drink',held:'coffee'};
    if(beat<5300)return {pose:'read',held:'papers'};
    if(beat>=32000&&beat<35200)return {pose:'use',held:'phone'};
    if(nearby&&speaking)return {pose:'talk',bubble:deskTopics[(slot+person.look)%deskTopics.length]};
  }else if(person.status==='break'&&s.planLabel==='Passeando'&&beat<8500){
    return {pose:'use',held:'phone'};
  }
  return {};
}
