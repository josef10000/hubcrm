import type { ChatSidebarTab } from './chatSidebarModel';

interface ChatSidebarTabsProps {
  activeTab: ChatSidebarTab;
  onSelect: (tab: ChatSidebarTab) => void;
  unreadChats: number;
  channelMentions: number;
}

export function ChatSidebarTabs({ activeTab, onSelect, unreadChats, channelMentions }: ChatSidebarTabsProps) {
  return (
    <div className="px-4 pb-2 flex gap-4 border-b border-gray-100 dark:border-white/5 mb-2">
      <button aria-pressed={activeTab === 'chats'} onClick={() => onSelect('chats')} className={`pb-2 text-xs font-bold uppercase tracking-widest transition-all relative flex items-center gap-2 ${activeTab === 'chats' ? 'text-primary-500' : 'text-gray-400 hover:text-gray-600'}`}>
        Conversas
        {unreadChats > 0 && <span className="w-1.5 h-1.5 bg-primary-500 rounded-full animate-pulse" />}
        {activeTab === 'chats' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-500 rounded-full" />}
      </button>
      <button aria-pressed={activeTab === 'saved'} onClick={() => onSelect('saved')} className={`pb-2 text-xs font-bold uppercase tracking-widest transition-all relative ${activeTab === 'saved' ? 'text-primary-500' : 'text-gray-400 hover:text-gray-600'}`}>
        Salvos
        {activeTab === 'saved' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-500 rounded-full" />}
      </button>
      <button aria-pressed={activeTab === 'channels'} onClick={() => onSelect('channels')} className={`pb-2 text-xs font-bold uppercase tracking-widest transition-all relative flex items-center gap-2 ${activeTab === 'channels' ? 'text-violet-500' : 'text-gray-400 hover:text-gray-600'}`}>
        Canais
        {channelMentions > 0 && <span className="w-2 h-2 bg-red-500 rounded-full animate-bounce shadow-lg shadow-red-500/20" />}
        {activeTab === 'channels' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-500 rounded-full" />}
      </button>
    </div>
  );
}
