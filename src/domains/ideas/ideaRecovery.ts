import { z } from 'zod';
import { evidenceSchema, ratingSchema } from './knowledge';
import type { IdeaRecord, IdeaStatus } from './ideasService';

export const initialForm = { title: '', body: '', url: '', imageUrl: '', tags: '', collection: '', audience: '', problem: '', promise: '', hook: '', channel: '', nextStep: '', revisitAt: '', status: 'inbox' as IdeaStatus };
export type IdeaForm = typeof initialForm;

export function formFor(idea?: IdeaRecord): IdeaForm {
  if (!idea) return initialForm;
  const date = idea.revisitAt;
  return {
    title: idea.title, body: idea.body, url: idea.url, imageUrl: idea.imageUrl,
    tags: idea.tags.join(', '), collection: idea.collection, audience: idea.audience || '',
    problem: idea.problem || '', promise: idea.promise || '', hook: idea.hook || '',
    channel: idea.channel || '', nextStep: idea.nextStep || '', status: idea.status,
    revisitAt: date ? new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10) : '',
  };
}

const status = z.enum(['inbox', 'exploring', 'chosen', 'archived']);
const draftSchema = z.object({
  title:z.string(), body:z.string(), url:z.string(), imageUrl:z.string(), tags:z.string(),
  collection:z.string(), audience:z.string(), problem:z.string(), promise:z.string(), hook:z.string(),
  channel:z.string(), nextStep:z.string(), revisitAt:z.string(), status,
});
export const draftKey = (org:string, uid:string, id?:string) => 'hub:idea:v1:' + JSON.stringify([org,uid,id ?? null]);
export const parseDraft = (raw:string) => z.object({base:draftSchema,form:draftSchema}).parse(JSON.parse(raw));
export const sameForm = (a:IdeaForm,b:IdeaForm) => Object.keys(initialForm).every(k => a[k as keyof IdeaForm]===b[k as keyof IdeaForm]);

export type History = { past:IdeaForm[]; form:IdeaForm; future:IdeaForm[] };
export function change(history:History, action:'undo'|'redo'|IdeaForm): History {
  const {past, form, future}=history;
  if(action==='undo') return past.length ? {past:past.slice(0,-1),form:past[past.length-1],future:[form,...future]} : history;
  if(action==='redo') return future.length ? {past:[...past,form],form:future[0],future:future.slice(1)} : history;
  if(sameForm(action,form)) return history;
  return {past:[...past.slice(-49),form],form:action,future:[]};
}

const safeUrl=z.union([z.literal(''),z.string().url().regex(/^https?:\/\//i)]);
const backupSchema=z.array(draftSchema.omit({tags:true,revisitAt:true}).partial({
  audience:true,problem:true,promise:true,hook:true,channel:true,nextStep:true,
}).extend({
  id:z.string().min(1), title:z.string().trim().min(1), body:z.string().trim().min(1),
  url:safeUrl, imageUrl:safeUrl, tags:z.array(z.string()), draftType:z.string().optional(),
  revisitAt:z.string().datetime().nullish(), research:z.array(evidenceSchema).max(100).optional(),rating:ratingSchema.optional(),
  relations:z.array(z.object({id:z.string(),label:z.string()})),
})).min(1).max(450);

export function prepareBackup(raw:string, uid:string, newId:()=>string) {
  const rows=backupSchema.parse(JSON.parse(raw));
  const ids=new Map(rows.map(row=>[row.id,newId()]));
  if(ids.size!==rows.length) throw new Error('IDs duplicados');
  return rows.map(({id,relations,revisitAt,...data})=>({
    id:ids.get(id)!,
    data:{...data,createdBy:uid,canvasIds:[],revisitAt:revisitAt?new Date(revisitAt):null,
      relations:relations.flatMap(r=>ids.has(r.id)&&r.id!==id?[{label:r.label,id:ids.get(r.id)!}]:[])},
  }));
}
