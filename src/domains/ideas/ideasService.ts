import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, orderBy, query, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export type IdeaStatus = 'inbox' | 'exploring' | 'chosen' | 'archived';
export type IdeaRelation = { id: string; label: string };
export interface IdeaRecord {
  id: string;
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
  id: String(item.id || ''), title: String(item.title || ''), body: String(item.body || ''), url: String(item.url || ''), imageUrl: String(item.imageUrl || ''),
  tags: Array.isArray(item.tags) ? item.tags.filter((tag): tag is string => typeof tag === 'string') : [], collection: String(item.collection || ''),
  audience: String(item.audience || ''), problem: String(item.problem || ''), promise: String(item.promise || ''), hook: String(item.hook || ''), channel: String(item.channel || ''), nextStep: String(item.nextStep || ''), draftType: String(item.draftType || ''), revisitAt: dateValue(item.revisitAt),
  status: ['inbox','exploring','chosen','archived'].includes(String(item.status)) ? item.status as IdeaStatus : 'inbox',
  relations: Array.isArray(item.relations) ? item.relations.filter((relation): relation is IdeaRelation => Boolean(relation) && typeof relation === 'object' && typeof relation.id === 'string' && typeof relation.label === 'string') : [], canvasIds: Array.isArray(item.canvasIds) ? item.canvasIds.filter((id): id is string => typeof id === 'string') : [], createdBy: String(item.createdBy || ''),
  createdAt: dateValue(item.createdAt), updatedAt: dateValue(item.updatedAt),
});
export const ideasService = {
  async get(orgId: string, id: string): Promise<IdeaRecord | null> {
    const snapshot = await getDoc(doc(db, 'organizations', orgId, 'ideas', id));
    return snapshot.exists() ? clean({ id: snapshot.id, ...snapshot.data() }) : null;
  },
  async list(orgId: string): Promise<IdeaRecord[]> {
    const snap = await getDocs(query(path(orgId), orderBy('createdAt', 'desc')));
    return snap.docs.map(entry => clean({ id: entry.id, ...entry.data() }));
  },
  async create(orgId: string, data: Omit<IdeaRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const ref = await addDoc(path(orgId), { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    return ref.id;
  },
  async update(orgId: string, id: string, data: Partial<Omit<IdeaRecord, 'id' | 'createdAt' | 'updatedAt'>>): Promise<void> {
    await updateDoc(doc(db, 'organizations', orgId, 'ideas', id), { ...data, updatedAt: serverTimestamp() });
  },
  async remove(orgId: string, id: string): Promise<void> {
    await deleteDoc(doc(db, 'organizations', orgId, 'ideas', id));
  },
};
