import { collection, endAt, limit, onSnapshot, orderBy, query, startAfter, type QueryDocumentSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { ChatMessage } from '@/types/chat.types';

const pageSize = 100;

export type ChatHistory = {
  messages: ChatMessage[];
  loadingMessages: boolean;
  loadingOlder: boolean;
  loadOlder: (() => void) | null;
  historyError: string | null;
};

export const emptyHistory: ChatHistory = {
  messages: [], loadingMessages: false, loadingOlder: false, loadOlder: null, historyError: null,
};

export function subscribeHistory(org: string, chat: string, publish: (state: ChatHistory) => void, notify: (latest: ChatMessage) => void) {
  const ordered = query(collection(db, 'organizations', org, 'chats', chat, 'messages'), orderBy('createdAt', 'desc'));
  const pages: QueryDocumentSnapshot[][] = [];
  const stops: (() => void)[] = [];
  let active = true;
  let loadingOlder = false;
  let lastNotified: string | undefined;
  let lockedHead = false;

  function close() {
    active = false;
    stops.forEach(stop => stop());
  }

  function render() {
    const oldest = pages.at(-1);
    const cursor = oldest?.at(-1);
    const messages = pages.flat().map(item => ({ ...item.data(), id: item.id } as ChatMessage)).reverse();
    const latest = messages.at(-1);
    publish({
      messages, loadingMessages: false, loadingOlder, historyError: null,
      loadOlder: oldest && oldest.length >= pageSize && cursor ? () => {
        if (!active || loadingOlder || cursor !== pages.at(-1)?.at(-1)) return;
        loadingOlder = true;
        // Freeze the boundary once so that new arrivals can't push a message
        // into the gap between the live head and the first historical page.
        if (!lockedHead) {
          lockedHead = true;
          stops[0]();
          listen(0, cursor);
        }
        listen(pages.length, cursor);
        render();
      } : null,
    });
    if (latest && latest.id !== lastNotified) {
      lastNotified = latest.id;
      notify(latest);
    }
  }

  function listen(index: number, cursor?: QueryDocumentSnapshot) {
    const source = cursor
      ? index === 0 ? query(ordered, endAt(cursor)) : query(ordered, startAfter(cursor), limit(pageSize))
      : query(ordered, limit(pageSize));
    stops[index] = onSnapshot(source, { includeMetadataChanges: true }, snapshot => {
      if (!active || snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites) return;
      if (index === pages.length) loadingOlder = false;
      if (pages[index] && !snapshot.docChanges().length) return;
      pages[index] = snapshot.docs;
      render();
    }, error => {
      close();
      publish({ ...emptyHistory, historyError: error.code === 'permission-denied'
        ? 'Sem acesso às mensagens desta conversa.' : 'Falha ao carregar as mensagens. Abra a conversa novamente.' });
    });
  }
  listen(0);
  return close;
}
