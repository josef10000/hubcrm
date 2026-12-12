import { useChatStore } from '@/store/useChatStore';
import React from 'react';
import type { Chat, ChatMessage } from '@/types/chat.types';
import { isSameDay, formatChatDividerDate } from '@/helpers/chatHelpers';
import MessageBubble from './MessageBubble';

type MessageActions = Omit<
  React.ComponentProps<typeof MessageBubble>,
  'message' | 'isRead' | 'isPinned' | 'isBookmarked' | 'readByUsers' | 'onCreateTicket' | 'onConvertToTask'
>;

interface ChatProfile {
  uid: string;
  displayName?: string;
  photoURL?: string;
}

interface ChatMessageTimelineProps {
  messages: ChatMessage[];
  loading: boolean;
  searchTerm: string;
  chat: Chat | null;
  userUid?: string;
  teamProfiles: ChatProfile[];
  hasInteracted: boolean;
  setHasInteracted: (interacted: boolean) => void;
  setShowScrollToBottom: (show: boolean) => void;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  pinnedMessageIds: string[];
  bookmarkedIds: string[];
  actions: MessageActions;
  onCreateTicket: (text: string) => void;
  onConvertToTask: (message: ChatMessage) => Promise<void>;
}

function getSafeMillis(value: unknown): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return value;
  if (!value || typeof value !== 'object') return 0;

  const timestamp = value as { toMillis?: () => number; seconds?: number };
  if (typeof timestamp.toMillis === 'function') return timestamp.toMillis();
  return typeof timestamp.seconds === 'number' ? timestamp.seconds * 1000 : 0;
}

function toDate(value: unknown): Date | null {
  if (value instanceof Date) return value;
  if (!value || typeof value !== 'object') return null;
  const timestamp = value as { toDate?: () => Date };
  return typeof timestamp.toDate === 'function' ? timestamp.toDate() : null;
}

export function ChatMessageTimeline({
  messages,
  loading,
  searchTerm,
  chat,
  userUid,
  teamProfiles,
  hasInteracted,
  setHasInteracted,
  setShowScrollToBottom,
  scrollRef,
  pinnedMessageIds,
  bookmarkedIds,
  actions,
  onCreateTicket,
  onConvertToTask,
}: ChatMessageTimelineProps) {
  const loadOlder = useChatStore(state => state.loadOlder);
  const loadingOlder = useChatStore(state => state.loadingOlder);
  const historyError = useChatStore(state => state.historyError);
  return (
    <div
      ref={scrollRef}
      onScroll={(event) => {
        if (!hasInteracted) setHasInteracted(true);
        const element = event.currentTarget;
        const isNearBottom = element.scrollHeight - element.scrollTop - element.clientHeight < 350;
        setShowScrollToBottom(!isNearBottom);
      }}
      className="hub-chat-history flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 custom-scrollbar"
    >
      {!loading && loadOlder && (
        <div className="flex justify-center pb-3">
          <button type="button" disabled={loadingOlder} onClick={loadOlder}
            className="rounded-full px-4 py-2 text-xs text-text-main bg-surface-glass hover:text-primary-400 disabled:opacity-60">
            {loadingOlder ? 'Buscando histórico…' : 'Carregar mensagens anteriores'}
          </button>
        </div>
      )}
      {historyError ? <p role="alert" className="p-4 text-center text-sm text-text-main">{historyError}</p> : loading ? (
        <div role="status" className="flex flex-col items-center justify-center h-full text-gray-600 dark:text-gray-300">
          <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-xs font-bold uppercase tracking-widest">Carregando mensagens...</p>
        </div>
      ) : messages.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-full text-center text-gray-600 dark:text-gray-300 px-4">
          <p className="text-sm font-medium">{searchTerm ? 'Nenhum resultado para sua busca' : 'A conversa começa aqui'}</p>
          {!searchTerm && <p className="text-xs mt-2 max-w-sm text-gray-500 dark:text-gray-400">Envie uma mensagem, um arquivo ou um áudio pelo campo abaixo.</p>}
        </div>
      ) : (
        <div className="space-y-1">
          {(() => {
            const myLastReadMillis = getSafeMillis(chat?.lastRead?.[userUid || '']);
            let showedNewMessagesDivider = false;

            return messages.map((message, index) => {
              const currentDate = toDate(message.createdAt);
              const previousDate = index > 0 ? toDate(messages[index - 1].createdAt) : null;
              const showDivider = index === 0 || (currentDate && previousDate && !isSameDay(currentDate, previousDate));
              const messageMillis = getSafeMillis(message.createdAt);
              const isNewMessage = myLastReadMillis > 0 && messageMillis > myLastReadMillis && message.senderId !== userUid;
              const showNewMessagesDivider = isNewMessage && !showedNewMessagesDivider && !hasInteracted;
              if (showNewMessagesDivider) showedNewMessagesDivider = true;

              const lastReadEntries = Object.entries(chat?.lastRead || {});
              const isRead = lastReadEntries
                .filter(([uid]) => uid !== userUid)
                .some(([, timestamp]) => getSafeMillis(timestamp) >= messageMillis && messageMillis > 0);
              const readByUsers = lastReadEntries
                .filter(([uid]) => uid !== message.senderId)
                .filter(([, timestamp]) => getSafeMillis(timestamp) >= messageMillis && messageMillis > 0)
                .map(([uid]) => {
                  const profile = teamProfiles.find(item => item.uid === uid);
                  return {
                    uid,
                    displayName: profile?.displayName || 'Membro do CRM',
                    photoURL: profile?.photoURL || ''
                  };
                });

              return (
                <React.Fragment key={message.id}>
                  {showDivider && currentDate && (
                    <div className="flex items-center gap-4 py-6 px-2">
                      <span className="text-sm font-medium text-gray-500 dark:text-gray-400 capitalize whitespace-nowrap">{formatChatDividerDate(currentDate)}</span>
                    </div>
                  )}
                  {showNewMessagesDivider && (
                    <div className="flex items-center gap-4 py-4 px-2 my-2 select-none animate-in fade-in duration-300">
                      <div className="h-[2px] flex-1 bg-gradient-to-r from-transparent to-red-500/50" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-red-500 bg-red-500/10 px-3 py-1 rounded-full border border-red-500/20 shadow-[0_0_8px_rgba(239,68,68,0.2)]">Novas Mensagens</span>
                      <div className="h-[2px] flex-1 bg-gradient-to-r from-red-500/50 to-transparent" />
                    </div>
                  )}
                  <MessageBubble
                    {...actions}
                    deliveryAgentId={chat?.agentId} deliveryChatId={chat?.id}
                    message={message}
                    isRead={isRead}
                    isPinned={pinnedMessageIds.includes(message.id)}
                    isBookmarked={bookmarkedIds.includes(message.id)}
                    onCreateTicket={onCreateTicket}
                    onConvertToTask={onConvertToTask}
                    readByUsers={readByUsers}
                  />
                </React.Fragment>
              );
            });
          })()}
        </div>
      )}
    </div>
  );
}
