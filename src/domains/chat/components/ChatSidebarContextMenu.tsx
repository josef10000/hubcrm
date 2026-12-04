import { AlertTriangle, LogOut, Trash2 } from 'lucide-react';
import { Switch } from '@heroui/react';
import { BellFill, BellSlash, Heart } from '@gravity-ui/icons';
import type { Chat } from '@/types/chat.types';

export interface ChatSidebarContextMenuState {
  x: number;
  y: number;
  chatId: string;
}

interface ChatSidebarContextMenuProps {
  position: ChatSidebarContextMenuState | null;
  chat: Chat | undefined;
  isAdmin: boolean;
  isFavorite: boolean;
  isMuted: boolean;
  onDismiss: () => void;
  onToggleFavorite: () => void;
  onToggleMute: () => void;
  onLeave: () => void;
  onClearHistory: () => void;
  onDelete: () => void;
}

export function ChatSidebarContextMenu({ position, chat, isAdmin, isFavorite, isMuted, onDismiss, onToggleFavorite, onToggleMute, onLeave, onClearHistory, onDelete }: ChatSidebarContextMenuProps) {
  if (!position || !chat) return null;

  return (
    <>
      <div className="fixed inset-0 z-[110]" onClick={onDismiss} onContextMenu={event => { event.preventDefault(); onDismiss(); }} />
      <div className="fixed z-[120] w-56 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-white/10 rounded-2xl shadow-2xl py-2 animate-in fade-in zoom-in-95 duration-200" style={{ left: position.x, top: position.y }}>
        <div className="px-4 py-2 mb-1 border-b border-gray-100 dark:border-white/5">
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Opções de Conversa</p>
        </div>
        <div className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-gray-100 dark:hover:bg-white/5 transition-colors">
          <span className="text-sm font-bold text-gray-700 dark:text-gray-300 flex items-center gap-3">
            {!isMuted ? <BellFill className="w-4 h-4 text-primary-500" /> : <BellSlash className="w-4 h-4 text-gray-400" />}
            Notificações
          </span>
          <Switch size="sm" isSelected={!isMuted} onValueChange={onToggleMute}>
            {({ isSelected }) => <Switch.Icon>{isSelected ? <BellFill className="w-3.5 h-3.5" /> : <BellSlash className="w-3.5 h-3.5" />}</Switch.Icon>}
          </Switch>
        </div>
        <button onClick={onToggleFavorite} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-gray-700 dark:text-gray-300 hover:bg-primary-500 hover:text-white transition-colors">
          <Heart className="w-4 h-4" style={{ fill: isFavorite ? 'currentColor' : 'none' }} />
          {isFavorite ? 'Remover dos Favoritos' : 'Favoritar Conversa'}
        </button>
        {(chat.type === 'channel' || chat.type === 'group') && (
          <button onClick={onLeave} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-gray-700 dark:text-gray-300 hover:bg-amber-500 hover:text-white transition-colors">
            <LogOut size={16} /> Sair do {chat.type === 'channel' ? 'Canal' : 'Grupo'}
          </button>
        )}
        <div className="h-px bg-gray-100 dark:bg-white/5 my-1" />
        <button onClick={onClearHistory} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-amber-600 hover:bg-amber-500 hover:text-white transition-colors">
          <Trash2 size={16} /> Apagar Histórico
        </button>
        {isAdmin && (
          <button onClick={onDelete} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-red-500 hover:bg-red-500 hover:text-white transition-colors">
            <AlertTriangle size={16} /> Excluir {chat.type === 'channel' ? 'Canal' : chat.type === 'group' ? 'Grupo' : 'Conversa'}
          </button>
        )}
      </div>
    </>
  );
}
