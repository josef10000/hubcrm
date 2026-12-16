import { intelligence } from './intelligenceReport.js';
import { z } from 'zod';
import { orgRef } from '../_operations/store.js';
import { parseInput } from '../_operations/errors.js';
import { brDay } from '../../src/shared/intelligence.js';
import type { DayArchive } from '../../src/shared/dayArchive.js';

const sources = [
  ['offers','Produtos'], ['ecommerce_products','Produtos físicos'], ['growth_queue','Campanhas e publicações','createdAt'],
  ['funnels','Funis'], ['ideas','Ideias','updatedAt'], ['enterpriseExperiments','Experimentos','updatedAt'],
  ['operationExecutions','Tarefas dos agentes','updatedAtMs'], ['operationEvents','Decisões e ações','atMs'],
  ['enterpriseAudit','Auditoria','at'], ['distributionPublications','Distribuição'],
] as const;
const closings = (org:string) => orgRef(org).collection('operations').doc('history').collection('closings');
const archive = (org:string) => orgRef(org).collection('operations').doc('history').collection('days');
const compact = (v:unknown) => typeof v==='string'? v.replace(/[\u0000-\u001f]/g,' ').slice(0,100):'';

export async function captureDay(org:string) {
  const at=Date.now(), day=brDay(at);
  const store=archive(org), ref=store.doc(day);
  const existing=await ref.get();
  if(existing.exists) return existing.data() as DayArchive;
  const groups=await Promise.all(sources.map(async ([name,label,sort])=>{
    const base=orgRef(org).collection(name);
    try {
      const snap=await (sort ? base.orderBy(sort,'desc') : base).limit(51)
        .select('title','name','status','action','active','enabled','agentId','kind','platform','nodes','version','stage','entityId','archived','type').get();
      const rows=snap.docs.slice(0,50).map(doc=>{
        const d=doc.data();
        const enabled=d.active??d.enabled;
        const state=d.archived===true?'Arquivado':compact(d.status??d.stage) || (typeof enabled==='boolean'?(enabled?'Ativo':'Inativo'):'');
        const detail=[compact(d.agentId),compact(d.kind??d.type),compact(d.platform),compact(d.entityId),
          Array.isArray(d.nodes)?d.nodes.length+' blocos':'',typeof d.version==='number'?'v'+d.version:''].filter(Boolean).join(' · ').slice(0,140);
        return {id:doc.id.slice(0,128),name:compact(d.title??d.name??d.action)||doc.id.slice(0,80),state,detail};
      });
      return {label,rows,partial:snap.size>50,unavailable:false};
    } catch {return {label,rows:[],partial:true,unavailable:true};}
  }));
  if(groups.every(group=>group.unavailable)) throw new Error('archive unavailable');
  const snapshot:DayArchive={version:1,at,day,groups};
  try { await ref.create(snapshot); }
  catch(error) {
    if((error as {code?:number}).code!==6) throw error;
    return (await ref.get()).data() as DayArchive;
  }
  return snapshot;
}
export async function archiveAction(org:string,op:string,input:unknown) {
  if(op==='archive-create') return captureDay(org);
  const {day}=parseInput(z.object({day:z.iso.date()}),input);
  const [snapshot,closing]=await Promise.all([archive(org).doc(day).get(),closings(org).doc(day).get()]);
  return {snapshot:snapshot.data()??null,closing:closing.data()??null};
}
async function closeYesterday(org:string,now:number) {
  const day=brDay(now-86400000);
  const ref=closings(org).doc(day);
  if((await ref.get()).exists) return;
  const {metrics,readAt,partial,daily,to}=await intelligence(org,'daily',now);
  if(day!==to) throw new Error('Unexpected closing date');
  await ref.create({day,metrics,readAt,partial,traffic:!!daily?.[0]?.trafficRecorded});
}
export async function dailyArchive(org:string) {
  const now=Date.now();
  await Promise.all([captureDay(org),closeYesterday(org,now),...[archive(org),closings(org)].map(async store=>{
    const expired=await store.where('day','<',brDay(now-730*86400000)).limit(10).get();
    await Promise.all(expired.docs.map(doc=>doc.ref.delete()));
  })]);
}
