import {OfficeAvatar} from '../workspace/OfficeAvatar';
import React from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, MessageSquare, Search, X } from 'lucide-react';
import type { Chat, ChatMessage } from '@/types/chat.types';

interface ChatIdentityHeaderProps {
  chat: Chat | null;
  onBack?: () => void;
  otherUserId: string | null;
  displayName: string;
  displayPhoto: string;
  typing: Array<{ displayName: string }>;
  isOnline: boolean;
  status: string;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  searchMatches: ChatMessage[];
  currentMatchIndex: number;
  setCurrentMatchIndex: (index: number) => void;
  scrollToMessage: (messageId: string) => void;
}

export function ChatIdentityHeader({
  chat,
  onBack,
  otherUserId,
  displayName,
  displayPhoto,
  typing,
  isOnline,
  status,
  isSearchOpen,
  setIsSearchOpen,
  searchTerm,
  setSearchTerm,
  searchMatches,
  currentMatchIndex,
  setCurrentMatchIndex,
  scrollToMessage,
}: ChatIdentityHeaderProps) {
  return (
    <div className="hub-chat-identity flex items-center gap-3 min-w-0">
      {onBack && <button type="button" onClick={onBack} className="hub-chat-back p-2 rounded-xl text-gray-600 dark:text-gray-300" aria-label="Voltar às conversas"><ArrowLeft size={20} /></button>}
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center border overflow-hidden ${
          chat?.type === 'channel'
            ? 'bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 border-violet-500/20'
            : 'bg-primary-500/10 border-primary-500/20'
        } ${otherUserId ? 'cursor-pointer hover:scale-105 transition-transform' : ''}`}
      >
        {chat?.agentId ? <OfficeAvatar id={chat?.agentId}/> : displayPhoto ? (
          <img src={displayPhoto} alt="" className="w-full h-full object-cover" />
        ) : chat?.type === 'channel' ? (
          <span className="text-xl">{chat.icon || '📢'}</span>
        ) : (
          <MessageSquare size={20} className="text-primary-500" />
        )}
      </div>
      {!isSearchOpen ? (
        <div className="min-w-0">
          <h3 className="truncate text-base font-bold text-gray-900 dark:text-white leading-none mb-1">{displayName}</h3>
          {typing.length > 0 ? (
            <p className="text-xs text-primary-500 font-bold animate-pulse">
              {typing.map(t => t.displayName).join(', ')} {typing.length > 1 ? 'estão digitando...' : 'está digitando...'}
            </p>
          ) : (
            <div className="flex items-center gap-1.5">
              <div className={`w-1.5 h-1.5 rounded-full ${
                isOnline ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' :
                status === 'away' ? 'bg-amber-500' :
                status === 'lunch' ? 'bg-blue-500' :
                status === 'meeting' ? 'bg-purple-500' :
                'bg-gray-400'
              }`} />
              <p className="text-xs text-gray-600 dark:text-gray-400 font-medium truncate">
                {chat?.agentId ? 'Agente · conversa direta' : chat?.type === 'self' ? 'Suas Anotações Privadas' :
                 chat?.type === 'direct' ? (
                   isOnline ? 'Online agora' :
                   status === 'away' ? 'Ausente' :
                   status === 'lunch' ? 'Em Almoço' :
                   status === 'meeting' ? 'Em Reunião' :
                   'Offline'
                 ) :
                 chat?.type === 'channel' ? (chat.description || `${chat.members.length} membros • Canal ${chat.isPublic ? 'Público' : 'Privado'}`) :
                 `${chat?.members.length || 0} Membros`}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center bg-gray-100 dark:bg-white/5 rounded-xl px-3 py-1.5 animate-in slide-in-from-left-2 duration-300">
          <Search size={14} className="text-gray-400 mr-2" />
          <input
            autoFocus
            type="text"
            aria-label="Buscar na conversa" placeholder="Buscar na conversa..."
            className="bg-transparent border-none text-xs focus:outline-none dark:text-white w-32 md:w-56"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchMatches.length > 0 && (
            <div className="flex items-center gap-1 border-l border-gray-200 dark:border-white/10 pl-2 mr-2">
              <span className="text-[10px] font-bold text-gray-500 whitespace-nowrap">{currentMatchIndex + 1}/{searchMatches.length}</span>
              <button
                onClick={() => {
                  const nextIndex = (currentMatchIndex - 1 + searchMatches.length) % searchMatches.length;
                  setCurrentMatchIndex(nextIndex);
                  scrollToMessage(searchMatches[nextIndex].id);
                }}
                className="p-1 hover:bg-gray-200 dark:hover:bg-white/10 rounded-lg text-gray-500 transition-colors"
                title="Anterior"
              ><ChevronUp size={12} /></button>
              <button
                onClick={() => {
                  const nextIndex = (currentMatchIndex + 1) % searchMatches.length;
                  setCurrentMatchIndex(nextIndex);
                  scrollToMessage(searchMatches[nextIndex].id);
                }}
                className="p-1 hover:bg-gray-200 dark:hover:bg-white/10 rounded-lg text-gray-500 transition-colors"
                title="Próxima"
              ><ChevronDown size={12} /></button>
            </div>
          )}
          <button aria-label="Fechar busca" onClick={() => { setIsSearchOpen(false); setSearchTerm(''); }} className="text-gray-400 hover:text-gray-600 transition-colors ml-1">
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
