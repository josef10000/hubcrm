import { MessageCircle, Plus, Search } from 'lucide-react';
import UserStatusSelector from './UserStatusSelector';

interface ChatSidebarHeaderProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  onNewChat: () => void;
  onNewGroup: () => void;
}

export function ChatSidebarHeader({ searchTerm, onSearchChange, onNewChat, onNewGroup }: ChatSidebarHeaderProps) {
  return (
    <div className="hub-chat-sidebar-heading p-4">
      <div className="mb-4"><UserStatusSelector /></div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Mensagens</h2>
        <div className="flex gap-2">
          <button onClick={onNewChat} title="Nova Conversa 1:1" className="p-2 bg-white dark:bg-white/10 text-gray-600 dark:text-white border border-gray-200 dark:border-white/10 rounded-xl shadow-sm hover:scale-105 transition-transform">
            <MessageCircle size={18} />
          </button>
          <button onClick={onNewGroup} title="Criar Novo Grupo" className="p-2 bg-primary-500 text-white rounded-xl shadow-lg shadow-primary-500/20 hover:scale-105 transition-transform">
            <Plus size={18} />
          </button>
        </div>
      </div>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
        <input
          type="text"
          aria-label="Buscar conversas"
          placeholder="Buscar conversas..."
          className="w-full bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 pl-10 pr-4 py-2.5 rounded-2xl text-sm focus:outline-none focus:border-primary-500 transition-all dark:text-white"
          value={searchTerm}
          onChange={event => onSearchChange(event.target.value)}
        />
      </div>
    </div>
  );
}
