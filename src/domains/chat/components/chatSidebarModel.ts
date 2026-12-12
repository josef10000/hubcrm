import { normalizeSearch } from './chatSearch';
import type { Chat } from '@/types/chat.types';

export type ChatSidebarTab = 'chats' | 'channels' | 'saved';

export function filterChatList(chats: Chat[], searchTerm: string, type: Chat['type'] | 'not-channel') {
  const normalizedTerm = normalizeSearch(searchTerm);
  return chats.filter(chat => {
    const matchesType = type === 'not-channel' ? chat.type !== 'channel' : chat.type === type;
    return matchesType && normalizeSearch([chat.name, chat.description, chat.lastMessage?.text].join(' ')).includes(normalizedTerm);
  });
}

export function sortChatList(chats: Chat[], favoriteIds: string[]) {
  return [...chats].sort((a, b) => {
    const favoriteOrder = Number(favoriteIds.includes(b.id)) - Number(favoriteIds.includes(a.id));
    if (favoriteOrder !== 0) return favoriteOrder;
    const aTime = a.lastMessage?.createdAt?.toMillis ? a.lastMessage.createdAt.toMillis() : 0;
    const bTime = b.lastMessage?.createdAt?.toMillis ? b.lastMessage.createdAt.toMillis() : 0;
    return bTime - aTime;
  });
}
