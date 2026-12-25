import {Context19} from '../workspace/Context19';
import { useChatStore } from '@/store/useChatStore';
import React from 'react';
import { Phone, Video, Search, Folder, CheckSquare } from 'lucide-react';
import { ChatIdentityHeader } from './ChatIdentityHeader';
import type { ChatWindowProps } from './chatWindowTypes';
import type { useChatWindowController } from '../hooks/useChatWindowController';

type Controller = ReturnType<typeof useChatWindowController>;
interface ChatWindowHeaderProps {
  chat: ChatWindowProps['chat'];
  openChat?: (id:string)=>void;
  onBack?: () => void;
  controller: Controller;
  onExportConversation: () => void;
}

export function ChatWindowHeader({ chat, onBack, openChat, controller, onExportConversation }: ChatWindowHeaderProps) {
  const otherUserId = controller.otherUserId;
  const older = useChatStore(state => state.loadOlder);
  const loadingOlder = useChatStore(state => state.loadingOlder);
  return (
    <>
      {/* Header do Chat */}
      <div className="hub-chat-header px-4 py-3 border-b border-gray-100 dark:border-white/10 flex items-center justify-between gap-3 min-h-[72px]">
        <ChatIdentityHeader
          chat={chat}
          onBack={onBack}
          otherUserId={controller.otherUserId || null}
          displayName={controller.displayName}
          displayPhoto={controller.displayPhoto}
          typing={controller.typing}
          isOnline={controller.isOnline}
          status={controller.status}
          isSearchOpen={controller.isSearchOpen}
          setIsSearchOpen={controller.setIsSearchOpen}
          searchTerm={controller.searchTerm}
          setSearchTerm={controller.setSearchTerm}
          searchMatches={controller.searchMatches}
          currentMatchIndex={controller.currentMatchIndex}
          setCurrentMatchIndex={controller.setCurrentMatchIndex}
          scrollToMessage={controller.scrollToMessage}
        />

        <div className="hub-chat-actions flex items-center gap-1">
          {chat?.type === 'direct' && otherUserId && !controller.isSearchOpen && (
            <>
              <button
                onClick={() => controller.startCall(otherUserId, controller.displayName, 'audio', controller.displayPhoto)}
                className="p-2.5 text-gray-400 hover:text-emerald-500 hover:bg-emerald-500/5 rounded-xl transition-all"
                title="Chamada de Áudio"
              >
                <Phone size={24} />
              </button>
              <button
                onClick={() => controller.startCall(otherUserId, controller.displayName, 'video', controller.displayPhoto)}
                className="p-2.5 text-gray-400 hover:text-primary-500 hover:bg-primary-500/5 rounded-xl transition-all"
                title="Chamada de Vídeo"
              >
                <Video size={24} />
              </button>
            </>
          )}
          {!controller.isSearchOpen && (
            <button
              aria-label="Buscar na conversa"
              onClick={() => controller.setIsSearchOpen(true)}
              className="p-2.5 text-gray-400 hover:text-primary-500 hover:bg-primary-500/5 rounded-xl transition-all"
            >
              <Search size={24} />
            </button>
          )}
          <button
            onClick={() => { controller.setIsMediaOpen(!controller.isMediaOpen); controller.setIsTasksOpen(false); }}
            className={`p-2.5 rounded-xl transition-all ${controller.isMediaOpen ? 'text-primary-500 bg-primary-500/10' : 'text-gray-400 hover:text-primary-500 hover:bg-primary-500/5'}`}
            aria-pressed={controller.isMediaOpen}
            title="Mídia Compartilhada"
          >
            <Folder size={24} />
          </button>
          <button
            onClick={() => { controller.setIsTasksOpen(!controller.isTasksOpen); controller.setIsMediaOpen(false); }}
            className={`p-2.5 rounded-xl transition-all ${controller.isTasksOpen ? 'text-teal-500 bg-teal-500/10' : 'text-gray-400 hover:text-teal-500 hover:bg-teal-500/5'}`}
            aria-pressed={controller.isTasksOpen}
            title="Tarefas Rápidas"
          >
            <CheckSquare size={24} />
          </button>
          {chat && <Context19 chat={chat} controller={controller} openChat={openChat} onExportConversation={onExportConversation} />}
        </div>
      </div>
      {controller.isSearchOpen && controller.searchTerm.trim() && (
        <div className="flex items-center flex-wrap gap-3 px-4 py-2 text-xs text-text-muted">
          <span role="status">{controller.searchMatches.length} resultado(s) nas mensagens carregadas</span>
          {older && <button onClick={older} type="button" disabled={loadingOlder}
            className="text-primary-400 underline">{loadingOlder ? 'Buscando…' : 'Buscar nas anteriores'}</button>}
        </div>
      )}
    </>
  );
}
