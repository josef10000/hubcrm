import { evidenceSchema, ratingSchema, type Evidence, type Rating } from './knowledge';
import { runTransaction, addDoc, collection, deleteField, writeBatch, doc, getDoc, getDocs, orderBy, query, serverTimestamp, updateDoc } from 'firebase/firestore';
import { formFor, prepareBackup, sameForm } from './ideaRecovery';
import { db } from '@/lib/firebase';

export type IdeaStatus = 'inbox' | 'exploring' | 'chosen' | 'archived';
export type IdeaRelation = { id: string; label: string };
export interface IdeaRecord {
  id: string;
  trashedAt?: Date;
  research?: Evidence[];
  rating?: Rating;
  title: string;
  body: string;
  url: string;
  imageUrl: string;
  tags: string[];
  collection: string;
  audience?: string;
  problem?: string;
  promise?: string;
  hook?: string;
  channel?: string;
  nextStep?: string;
  revisitAt?: Date | null;
  draftType?: string;
  status: IdeaStatus;
  relations: IdeaRelation[];
  canvasIds: string[];
  createdBy: string;
  createdAt?: Date;
  updatedAt?: Date;
}
const path = (orgId: string) => collection(db, 'organizations', orgId, 'ideas');
const dateValue = (value: unknown): Date | undefined => {
  if (value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') { const date: unknown = value.toDate(); return date instanceof Date ? date : undefined; }
  return undefined;
};
const clean = (item: Record<string, unknown>): IdeaRecord => ({
  trashedAt: dateValue(item.trashedAt),
  research: Array.isArray(item.research) ? item.research.slice(-100).flatMap(row => {
    const parsed = evidenceSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  }) : [],
  rating: ratingSchema.safeParse(item.rating).data,
  id: String(item.id || ''), title: String(item.title || ''), body: String(item.body || ''), url: String(item.url || ''), imageUrl: String(item.imageUrl || ''),
  tags: Array.isArray(item.tags) ? item.tags.filter((tag): tag is string => typeof tag === 'string') : [], collection: String(item.collection || ''),
  audience: String(item.audience || ''), problem: String(item.problem || ''), promise: String(item.promise || ''), hook: String(item.hook || ''), channel: String(item.channel || ''), nextStep: String(item.nextStep || ''), draftType: String(item.draftType || ''), revisitAt: dateValue(item.revisitAt),
  status: ['inbox','exploring','chosen','archived'].includes(String(item.status)) ? item.status as IdeaStatus : 'inbox',
  relations: Array.isArray(item.relations) ? item.relations.filter((relation): relation is IdeaRelation => Boolean(relation) && typeof relation === 'object' && typeof relation.id === 'string' && typeof relation.label === 'string') : [], canvasIds: Array.isArray(item.canvasIds) ? item.canvasIds.filter((id): id is string => typeof id === 'string') : [], createdBy: String(item.createdBy || ''),
  createdAt: dateValue(item.createdAt), updatedAt: dateValue(item.updatedAt),
});
export const ideasService = {
  async research(orgId:string, id:string, evidence?:Evidence, rating?:Rating, archive=false) {
    const ref=doc(path(orgId),id);
    return runTransaction(db,async tx=>{
      const snap=await tx.get(ref);
      if(!snap.exists()) throw new Error('Ideia removida');
      const saved=clean({...snap.data(),id});
      const research=saved.research||[];
      if(evidence) {
        if(research.length>=100) throw new Error('Limite de 100 registros atingido.');
        research.push(evidenceSchema.parse(evidence));
      }
      const patch={research,...(archive?{status:"archived" as const}:{}),...(rating?{rating:ratingSchema.parse(rating)}:{})};
      tx.update(ref,{...patch,updatedAt:serverTimestamp()});
      return patch;
    });
  },
  async connect(orgId:string,id:string,target:string,system:boolean,label:string) {
    if(id===target) return;
    return runTransaction(db,async tx=>{
      const links=[[id,target],...(system?[]:[[target,id]])];
      const docs=await Promise.all(links.map(([from])=>tx.get(doc(path(orgId),from))));
      docs.forEach((snap,i)=>{
        if(!snap.exists()) throw new Error('Ideia removida');
        const relations=clean(snap.data()).relations;
        const destination=links[i][1];
        if(!relations.some(r=>r.id===destination)){
          tx.update(snap.ref,{relations:[...relations,{id:destination,label}],updatedAt:serverTimestamp()});
        }
      });
    });
  },
  async get(orgId: string, id: string): Promise<IdeaRecord | null> {
    const snapshot = await getDoc(doc(db, 'organizations', orgId, 'ideas', id));
    return snapshot.exists() && !snapshot.get("trashedAt") ? clean({ id: snapshot.id, ...snapshot.data() }) : null;
  },
  async list(orgId: string) {
    const snap = await getDocs(query(path(orgId), orderBy('createdAt', 'desc')));
    const all = snap.docs.map(entry => clean({ ...entry.data(), id: entry.id }));
    return { active: all.filter(item=>!item.trashedAt), trash: all.filter(item=>item.trashedAt) };
  },
  prepareImport(orgId:string, uid:string, raw:string) {
    const ideas=path(orgId);
    const rows=prepareBackup(raw,uid,()=>doc(ideas).id);
    return {count:rows.length, commit:async()=>{
      const batch=writeBatch(db);
      for(const {id,data} of rows){
        batch.set(doc(ideas,id),{...data,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
      }
      await batch.commit();
    }};

  },
  async create(orgId: string, data: Omit<IdeaRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const ref = await addDoc(path(orgId), { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    return ref.id;
  },
  async update(orgId: string, id: string, data: Partial<Omit<IdeaRecord, 'id' | 'createdAt' | 'updatedAt'>>): Promise<void> {
    await updateDoc(doc(db, 'organizations', orgId, 'ideas', id), { ...data, updatedAt: serverTimestamp() });
  },
  async saveEditor(orgId:string,original:IdeaRecord,data:Partial<IdeaRecord>,archive?:Evidence){
    const ref=doc(path(orgId),original.id);
    return runTransaction(db,async tx=>{
      const snapshot=await tx.get(ref);
      if(!snapshot.exists()||snapshot.get('trashedAt')||!sameForm(formFor(original),formFor(clean(snapshot.data())))) return false;
      if(archive){
        const entries=clean(snapshot.data()).research||[];
        if(entries.length>=100) throw new Error('Limite de 100 registros atingido.');
        data={...data,research:[...entries,evidenceSchema.parse(archive)]};
      }
      tx.update(ref,{...data,updatedAt:serverTimestamp()});
      return true;
    });
  },
  async setTrashed(orgId:string,id:string,trashed:boolean):Promise<void>{
    await updateDoc(doc(path(orgId),id),{trashedAt:trashed?serverTimestamp():deleteField()});
  },
};
