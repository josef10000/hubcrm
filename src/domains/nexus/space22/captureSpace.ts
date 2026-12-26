import { doc, collection, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { mutateSpace } from '@/store/nexusPrivate';
import { safeWeb } from './model';
export type SpaceCapture = {
  kind: 'note' | 'task' | 'link';
  title: string;
  content?: string;
  url?: string;
  bookId?: string;
  page?: number;
  noteId?: string;
  folderId?: string;
  diary?: string;
};
export async function captureSpace(uid: string, item: SpaceCapture) {
  const title = item.title.trim();
  if (!uid || !title) throw Error('Informe o título.');
  const ref = doc(collection(db, 'profiles', uid, 'notes'));
  const id = ref.id,
    now = Date.now();
  const source = {
    ...(item.bookId ? { bookId: item.bookId } : {}),
    ...(item.page ? { page: item.page } : {}),
    ...(item.noteId ? { noteId: item.noteId } : {}),
  };
  if (item.kind === 'note') {
    await setDoc(ref, {
      title,
      content: item.content || '',
      updatedAt: now,
      folderId: item.folderId || '',
      ...(item.diary ? { diary: item.diary } : {}),
      ...source,
    });
  } else if (item.kind === 'task') {
    await mutateSpace(uid, (data) => ({
      tasks: [{ id, label: title, createdAt: now, completed: false, ...source }, ...(data.tasks || [])],
    }));
  } else {
    const url = safeWeb(item.url || '');
    if (!url) throw Error('Informe um endereço HTTP ou HTTPS válido.');
    await mutateSpace(uid, (data) => ({
      links: [{ id, label: title, icon: 'ph-link', url, folderId: item.folderId || '' }, ...(data.links || [])],
    }));
  }
  return id;
}
