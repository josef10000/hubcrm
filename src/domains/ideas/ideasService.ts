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
  status: IdeaStatus;
  relations: IdeaRelation[];
  canvasIds: string[];
  createdBy: string;
  createdAt?: Date;
  updatedAt?: Date;
}
const path = (orgId: string) => collection(db, 'organizations', orgId, 'ideas');
const clean = (item: any): IdeaRecord => ({
  id: item.id, title: String(item.title || ''), body: String(item.body || ''), url: String(item.url || ''), imageUrl: String(item.imageUrl || ''),
  tags: Array.isArray(item.tags) ? item.tags : [], collection: String(item.collection || ''), status: item.status || 'inbox',
  relations: Array.isArray(item.relations) ? item.relations : [], canvasIds: Array.isArray(item.canvasIds) ? item.canvasIds : [], createdBy: String(item.createdBy || ''),
  createdAt: item.createdAt?.toDate?.(), updatedAt: item.updatedAt?.toDate?.(),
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
