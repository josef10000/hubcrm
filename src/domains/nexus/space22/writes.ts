import { doc, runTransaction } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { toast } from 'sonner';
import { mutateSpace } from '@/store/nexusPrivate';
import type { NexusData, NexusNote } from '@/store/useNexusStore';
import { revisions, sameRecord } from './model';

export async function action(work: () => Promise<unknown>, success?: string) {
  try {
    await work();
    if (success) toast.success(success);
    return true;
  } catch (err) {
    toast.error(
      err instanceof Error && err.message === 'conflito'
        ? 'Este item foi alterado em outro lugar. Reabra para conferir.'
        : 'Não foi possível salvar. Confira sua conexão e permissões.',
    );
    return false;
  }
}
type Group = 'goals' | 'links' | 'tasks' | 'folders' | 'noteFolders' | 'discardedBooks';
export function changeItem<K extends Group>(
  uid: string,
  key: K,
  old: NonNullable<NexusData[K]>[number] | null,
  next: NonNullable<NexusData[K]>[number] | null,
) {
  return mutateSpace(uid, (data) => {
    const rows = data[key] || [];
    const found = rows.find((r) => r.id === (old || next)?.id);
    if ((old && !found) || (!old && found)) throw Error('conflito');
    if (old && found && !sameRecord(found, old)) throw Error('conflito');
    const list = next
      ? old
        ? rows.map((r) => (r.id === old.id ? next : r))
        : [next, ...rows]
      : rows.filter((r) => r.id !== old?.id);
    return { [key]: list };
  });
}
export async function saveNote(uid: string, n: NexusNote, patch: Partial<NexusNote> | null) {
  if (n.id === 'space-data') throw Error();
  const ref = doc(db, 'profiles', uid, 'notes', n.id);
  return runTransaction(db, async (tx) => {
    const old = (await tx.get(ref)).data() as NexusNote | undefined;
    if (!old || old.updatedAt !== n.updatedAt) throw Error('conflito');
    if (!patch) {
      if (!old.trashedAt) throw Error();
      tx.delete(ref);
      return n;
    }
    const changed =
      (patch.title !== undefined && patch.title !== old.title) ||
      (patch.content !== undefined && patch.content !== old.content);
    const data = {
      ...patch,
      ...(changed ? { history: revisions(old), aiConsentAt: 0 } : {}),
      updatedAt: Math.max(n.updatedAt + 1, Date.now()),
    };
    tx.update(ref, data);
    return { ...n, ...data };
  });
}
