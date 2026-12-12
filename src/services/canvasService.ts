import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  writeBatch,
  Bytes,
  orderBy,

  serverTimestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface CanvasDocument {
  id?: string;
  title: string;
  document: string; // JSON string containing tldraw snapshot
  createdBy: string;
  isPublic: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export interface CanvasCheckpoint {
  id: string;
  label: string;
  date: Date;
}

// Reserved virtual board, never added to the canvas list. Version metadata
// is queried separately from the drawing so history doesn't download all artwork.
const history = (orgId: string, canvasId: string, userId: string) =>
  collection(db, 'organizations', orgId, 'canvases', `history:${canvasId.length}:${canvasId}:${userId}`, 'records');
const chunks = (orgId: string, versionId: string) =>
  collection(db, 'organizations', orgId, 'canvases', 'checkpoint:' + versionId, 'records');


export const canvasService = {
  async listCheckpoints(orgId: string, canvasId: string, userId: string): Promise<CanvasCheckpoint[]> {
    const rows = await getDocs(query(history(orgId, canvasId, userId), orderBy('savedAt', 'desc')));
    return rows.docs.map(row => ({
      id: row.id, label: row.get('label'), date: row.get('savedAt')?.toDate() ?? new Date(),
    }));
  },

  async saveCheckpoint(orgId: string, canvasId: string, userId: string, label: string, snapshot: object) {
    const meta = doc(history(orgId, canvasId, userId));
    const bytes = new TextEncoder().encode(JSON.stringify(snapshot));
    if (bytes.length > 8_000_000) throw new Error('Canvas too large');
    const batch = writeBatch(db);
    const size = 700_000;
    for (let offset = 0; offset < bytes.length; offset += size) {
      batch.set(doc(chunks(orgId, meta.id), String(offset / size)), {
        bytes: Bytes.fromUint8Array(bytes.subarray(offset, offset + size)),
      });
    }
    batch.set(meta, { label, savedAt: serverTimestamp(), length: bytes.length, parts: Math.ceil(bytes.length / size) });
    await batch.commit();
  },

  async restoreCheckpoint(orgId: string, canvasId: string, userId: string, versionId: string, title: string) {
    const meta = await getDoc(doc(history(orgId, canvasId, userId), versionId));
    if (!meta.exists()) throw new Error('Version missing');
    const parts = await getDocs(chunks(orgId, versionId));
    if (!parts.size || parts.size !== meta.get('parts')) throw new Error('Incomplete version');
    const bytes = parts.docs.sort((a,b) => Number(a.id) - Number(b.id)).map(part => (part.get('bytes') as Bytes).toUint8Array());
    const binary = new Blob(bytes.map(b => new Uint8Array(b)));
    if (binary.size !== meta.get('length')) throw new Error('Invalid length');
    const snapshot = JSON.parse(await binary.text());
    if (!snapshot?.schema || !snapshot.store || !Object.keys(snapshot.store).length) throw new Error('Invalid drawing');
    const target = doc(collection(db, 'organizations', orgId, 'canvases'));
    const records = Object.entries<Record<string, unknown>>(snapshot.store);
    // A parent becomes visible only after all records exist. A stale snapshot
    // in the parent would resurrect deleted shapes on later reloads.
    for (let i = 0; i < records.length; i += 400) {
      const batch = writeBatch(db);
      for (const [id, record] of records.slice(i, i + 400)) {
        if (id !== record.id || id.includes('/') || typeof record.typeName !== 'string') throw new Error('Invalid record');
        batch.set(doc(target, 'records', id), record);
      }
      if (i + 400 >= records.length) batch.set(target, {
        title: title + ' · cópia de ' + meta.get('label'), document: '{}', createdBy: userId, isPublic: false,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });
      await batch.commit();
    }
    return target.id;
  },

  // Get all canvases (either public or owned by the user)
  async getCanvases(orgId: string, userId: string): Promise<CanvasDocument[]> {
    if (!orgId) return [];
    try {
      const q = query(
        collection(db, 'organizations', orgId, 'canvases'),
        orderBy('createdAt', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      const canvases: CanvasDocument[] = [];
      
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        // Only include if public or created by the user
        if (data.isPublic || data.createdBy === userId) {
          canvases.push({
            id: docSnap.id,
            title: data.title,
            document: data.document,
            createdBy: data.createdBy,
            isPublic: data.isPublic,
            createdAt: data.createdAt?.toDate(),
            updatedAt: data.updatedAt?.toDate(),
          });
        }
      });
      
      return canvases;
    } catch (error) {
      console.error('Error fetching canvases:', error);
      throw error;
    }
  },

  // Get a single canvas
  async getCanvas(orgId: string, canvasId: string): Promise<CanvasDocument | null> {
    if (!orgId) return null;
    try {
      const docRef = doc(db, 'organizations', orgId, 'canvases', canvasId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          title: data.title,
          document: data.document,
          createdBy: data.createdBy,
          isPublic: data.isPublic,
          createdAt: data.createdAt?.toDate(),
          updatedAt: data.updatedAt?.toDate(),
        };
      }
      return null;
    } catch (error) {
      console.error('Error fetching canvas:', error);
      throw error;
    }
  },

  // Create a new canvas
  async createCanvas(orgId: string, data: Omit<CanvasDocument, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    if (!orgId) throw new Error("orgId is required");
    try {
      const docRef = await addDoc(collection(db, 'organizations', orgId, 'canvases'), {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docRef.id;
    } catch (error) {
      console.error('Error creating canvas:', error);
      throw error;
    }
  },

  // Update an existing canvas
  async updateCanvas(orgId: string, canvasId: string, data: Partial<CanvasDocument>): Promise<void> {
    if (!orgId) throw new Error("orgId is required");
    try {
      const docRef = doc(db, 'organizations', orgId, 'canvases', canvasId);
      const updateData = {
        ...data,
        updatedAt: serverTimestamp(),
      };
      
      // Remove undefined values
      Object.keys(updateData).forEach(key => {
        if ((updateData as any)[key] === undefined) {
          delete (updateData as any)[key];
        }
      });

      await updateDoc(docRef, updateData);
    } catch (error) {
      console.error('Error updating canvas:', error);
      throw error;
    }
  },

  // Delete a canvas
  async deleteCanvas(orgId: string, canvasId: string): Promise<void> {
    if (!orgId) throw new Error("orgId is required");
    try {
      const docRef = doc(db, 'organizations', orgId, 'canvases', canvasId);
      await deleteDoc(docRef);
    } catch (error) {
      console.error('Error deleting canvas:', error);
      throw error;
    }
  }
};
