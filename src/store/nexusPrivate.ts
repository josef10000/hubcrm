import { collection, doc, runTransaction, type Transaction } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { NexusData, NexusNote, NexusBook } from './useNexusStore';

export const privateSpace = (uid: string) => doc(db, 'profiles', uid, 'notes', 'space-data');
export const clean = <T extends object>(row: T) =>
  Object.fromEntries(Object.entries(row).filter(([, value]) => value !== undefined)) as T;
export function shareableBook(book: NexusBook) {
  const { id, title, author, description, category, publishedAt, pdfUrl, coverUrl, totalPages, format } = book;
  return clean({
    id,
    title,
    author,
    description,
    category,
    publishedAt,
    pdfUrl,
    coverUrl,
    totalPages,
    format,
    currentPage: 0,
    addedAt: Date.now(),
  });
}

// No updatedAt on the singleton. The existing ordered notes query returns only personal notes.
export async function readSpace(tx: Transaction, uid: string): Promise<Partial<NexusData>> {
  const ref = privateSpace(uid);
  const saved = await tx.get(ref);
  if (saved.exists()) {
    if (saved.data().spaceVersion !== 22) throw Error('Identificador reservado em uso');
    return saved.data() as Partial<NexusData>;
  }
  const profile = await tx.get(doc(db, 'profiles', uid));
  if (!profile.exists()) throw Error('Perfil não encontrado');
  const legacy = profile.data().nexusData || {};
  const data = clean({
    folders: legacy.folders,
    links: legacy.links,
    goals: legacy.goals,
    tasks: legacy.tasks,
    books: legacy.books,
    noteFolders: legacy.noteFolders,
    bookCategories: legacy.bookCategories,
    spaceVersion: 22,
  });
  const notes: NexusNote[] =
    typeof legacy.notes === 'string' && legacy.notes.trim()
      ? [{ id: 'legacy', title: 'Minhas notas', content: legacy.notes, updatedAt: Date.now() }]
      : Array.isArray(legacy.notes)
        ? legacy.notes
        : [];
  const refs = notes.map((note, i) =>
    doc(
      collection(db, 'profiles', uid, 'notes'),
      note.id && note.id !== 'space-data' && !note.id.includes('/') ? note.id : 'imported-' + i,
    ),
  );
  const old = await Promise.all(refs.map((ref) => tx.get(ref)));
  notes.forEach((note, i) => {
    if (!old[i].exists()) tx.set(refs[i], { ...note, updatedAt: note.updatedAt || Date.now() });
  });
  tx.set(ref, data);
  return data;
}
export function mutateSpace(uid: string, change: (data: Partial<NexusData>) => Partial<NexusData>) {
  if (!uid) throw Error('Sessão encerrada');
  return runTransaction(db, async (tx) => {
    const data = await readSpace(tx, uid);
    tx.set(privateSpace(uid), change(data), { merge: true });
  });
}
