import type {Snapshot60} from './progression60';
import type {CityVisual60} from './cityTypes60';

export const kinds70={
  mission_start:'Missão iniciada',mission_done:'Missão concluída',mission_error:'Missão requer revisão',
  sale:'Venda confirmada',launch:'Novo produto ativo',goal:'Meta atingida',received:'Estoque recebido',
  shipped:'Pedido enviado',record:'Recorde de vendas observado',construction:'Obra em andamento',
};
export type Event70={id:string;kind:keyof typeof kinds70;at:number;productId?:string;agentId?:string;stage?:number};
export type Journal70={events:Event70[];days:Snapshot60[];starts:number[]};
export const initial70=():Journal70=>({events:[],days:[],starts:[]});
const text=(s:unknown)=>typeof s==='string'&&s.length>0&&s.length<=180;
const natural=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
export function parseJournal70(input:unknown):Journal70{
  if(!input||typeof input!=='object')return initial70();
  const source=input as Journal70;
  const events:Event70[]=[];
  for(const e of Array.isArray(source.events)?source.events.slice(-2000):[]){
    if(!e||!text(e.id)||!natural(e.at)||!Object.hasOwn(kinds70,e.kind))continue;
    if(e.kind==='construction'&&(!natural(e.stage)||e.stage>6||!text(e.productId)))continue;
    events.push({id:e.id,kind:e.kind,at:e.at,productId:text(e.productId)?e.productId:undefined,
      agentId:text(e.agentId)?e.agentId:undefined,stage:natural(e.stage)&&e.stage<=6?e.stage:undefined});
  }
  const days:Snapshot60[]=[];
  for(const d of Array.isArray(source.days)?source.days.slice(-1095):[]){
    if(d&&typeof d.day==='string'&&/^\d{4}-\d\d-\d\d$/.test(d.day)&&natural(d.level)&&d.level<=6&&natural(d.goals)&&natural(d.products)&&(d.sales===undefined||natural(d.sales)))
      days.push({day:d.day,level:d.level,products:d.products,sales:d.sales,goals:d.goals});
  }
  return {events,days,starts:Array.isArray(source.starts)?source.starts.slice(0,6).map(v=>natural(v)?v:0):[]};
}
export function mergeDays70(local:Snapshot60[],remote:Snapshot60[]){
  const days=new Map(remote.map(d=>[d.day,d]));
  for(const d of local){
    const shared=days.get(d.day);
    days.set(d.day,{...d,sales:d.sales??shared?.sales,level:Math.max(d.level,shared?.level??0),goals:Math.max(d.goals,shared?.goals??0)});
  }
  let peak=0;
  return [...days.values()].sort((a,b)=>a.day.localeCompare(b.day)).map(d=>({...d,level:peak=Math.max(peak,d.level)})).slice(-1095);
}
export function mergeEvents70(old:Event70[],batch:Event70[]){
  return [...new Map([...old,...batch].map(e=>[e.id,e])).values()].sort((a,b)=>a.at-b.at).slice(-2000);
}
export function building70(start:number|undefined,now:number){
  return start?Math.max(0,Math.min(6,Math.floor((now-start)/3600000))):6;
}
export function eventPulses70(events:Event70[],offset:number){
  const signal:CityVisual60['events']={};
  for(const e of events){
    const k=e.kind;
    if(k==='sale'||k==='launch'||k==='record'||k==='goal'||k==='received'||k==='shipped')signal[k]=e.at-offset;
  }
  return signal;
}
export function stageMap70(events:Event70[]){
  const stages=new Map<string,number>();
  for(const e of events)if(e.productId){
    if(e.kind==='construction'&&e.stage!==undefined)stages.set(e.productId,e.stage);
    if(e.kind==='launch')stages.set(e.productId,5);
    if(e.kind==='sale')stages.set(e.productId,6);
  }
  return stages;
}
