import {OfficeAvatar} from '../workspace/OfficeAvatar';
import React, { useState, useMemo, useEffect } from 'react';
import { Plus, MessageCircle, User, Users, Star, Bookmark, Calendar, BellOff, Bell, ShieldOff, Hash, Compass } from 'lucide-react';
import { ToggleButton } from '@heroui/react';
import { Bookmark as GBookmark, Heart as GHeart } from '@gravity-ui/icons';
import { toast } from 'sonner';
import { Chat } from '@/types/chat.types';
import { formatChatTime } from '@/helpers/chatHelpers';
import { clearChatHistory, deleteChatAndMessages, leaveChat, toggleChatMute } from './chatSidebarActions';
import { filterChatList, sortChatList, type ChatSidebarTab } from './chatSidebarModel';
import { useAuth } from '@auth';
import { useCRM } from '@crm';
import CreateGroupModal from './CreateGroupModal';
import NewChatModal from './NewChatModal';
import { ChatSidebarHeader } from './ChatSidebarHeader';
import { ChatSidebarContextMenu, type ChatSidebarContextMenuState } from './ChatSidebarContextMenu';
import { ChatSidebarTabs } from './ChatSidebarTabs';
import { useBookmarks } from '@/hooks/useBookmarks';
import CreateChannelModal from './CreateChannelModal';
import ExploreChannelsModal from './ExploreChannelsModal';
import { useDialog } from '@auth';
import { usePermissions } from '@auth';
import { useNavigate } from 'react-router-dom';

import {AttentionInbox} from '../workspace/AttentionInbox';
interface ChatSidebarProps {
  chats: Chat[];
  loading: boolean;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

export default function ChatSidebar({ chats, loading, selectedId, onSelect }: ChatSidebarProps) {
  const { userProfile } = useAuth();
  const { teamProfiles, effectiveOrgId } = useCRM();
  const { confirm } = useDialog();
  const { hasAnyPermission } = usePermissions();
  const navigate = useNavigate();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ChatSidebarTab>('chats');
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');
  const { bookmarks, loading: bookmarksLoading, updateBookmark } = useBookmarks();
  const [contextMenu, setContextMenu] = useState<ChatSidebarContextMenuState | null>(null);
  const [isChannelModalOpen, setIsChannelModalOpen] = useState(false);
  const [isExploreOpen, setIsExploreOpen] = useState(false);
  
  // Controle de Chats Favoritados na Barra Lateral
  const [favoriteChats, setFavoriteChats] = useState<string[]>([]);

  useEffect(() => {
    if (userProfile?.uid) {
      try {
        const saved = localStorage.getItem(`fav_chats_${userProfile.uid}`);
        if (saved) {
          setFavoriteChats(JSON.parse(saved));
        }
      } catch (e) {
        console.error('Erro ao carregar chats favoritos:', e);
      }
    }
  }, [userProfile?.uid]);

  const toggleFavoriteChat = (chatId: string) => {
    if (!userProfile?.uid) return;
    setFavoriteChats(prev => {
      const next = prev.includes(chatId) ? prev.filter(id => id !== chatId) : [...prev, chatId];
      try {
        localStorage.setItem(`fav_chats_${userProfile.uid}`, JSON.stringify(next));
      } catch (e) {
        console.error('Erro ao salvar chats favoritos:', e);
      }
      return next;
    });
  };

  const categories = ['todos', ...new Set(bookmarks.filter(b => b.category).map(b => b.category!))];

  const filteredChats = useMemo(() => filterChatList(chats, searchTerm, 'not-channel'), [chats, searchTerm]);
  const filteredChannels = useMemo(() => filterChatList(chats, searchTerm, 'channel'), [chats, searchTerm]);
  const sortedChats = useMemo(() => sortChatList(filteredChats, favoriteChats), [filteredChats, favoriteChats]);
  const sortedChannels = useMemo(() => sortChatList(filteredChannels, favoriteChats), [filteredChannels, favoriteChats]);

  const isAdmin = userProfile?.role && typeof userProfile.role !== 'string' && (userProfile.role.id === 'ROLE_ADMIN' || userProfile.role.level === 0);

  const handleToggleMute = async (chat: Chat) => {
    if (!userProfile?.uid || !effectiveOrgId) return;
    try {
      const wasMuted = await toggleChatMute(effectiveOrgId, userProfile.uid, chat);
      toast.success(wasMuted ? 'Notificações ativadas' : 'Conversa silenciada');
    } catch {
      toast.error('Erro ao alterar notificações');
    }
    setContextMenu(null);
  };

  const handleClearHistory = async (chat: Chat) => {
    if (!effectiveOrgId) return;
    const confirmed = await confirm({
      title: 'Limpar Histórico',
      message: `Tem certeza que deseja apagar TODO o histórico de "${chat.name}"? Esta ação é irreversível.`,
      confirmText: 'Limpar Tudo',
      variant: 'danger'
    });
    if (!confirmed) return;

    try {
      const count = await clearChatHistory(effectiveOrgId, chat);
      toast.success(`Histórico de "${chat.name}" apagado (${count} mensagens).`);
    } catch (error) {
      console.error('Erro ao apagar histórico:', error);
      toast.error('Erro ao apagar histórico.');
    }
    setContextMenu(null);
  };

  const handleDeleteChat = async (chat: Chat) => {
    if (!effectiveOrgId) return;
    const label = chat.type === 'channel' ? 'canal' : chat.type === 'group' ? 'grupo' : 'conversa';
    const confirmed = await confirm({
      title: `Excluir ${label}`,
      message: `Tem certeza que deseja EXCLUIR permanentemente o ${label} "${chat.name}"? Todas as mensagens serão perdidas.`,
      confirmText: 'Excluir Permanentemente',
      variant: 'danger'
    });
    if (!confirmed) return;
    try {
      onSelect(null);
      await deleteChatAndMessages(effectiveOrgId, chat);
      toast.success(`${label.charAt(0).toUpperCase() + label.slice(1)} "${chat.name}" excluído.`);
    } catch (error) {
      console.error('Erro ao excluir chat:', error);
      toast.error('Erro ao excluir conversa. Verifique suas permissões.');
    }
    setContextMenu(null);
  };

  const handleLeaveChat = async (chat: Chat) => {
    if (!effectiveOrgId || !userProfile?.uid) return;
    const confirmed = await confirm({
      title: 'Sair do Grupo',
      message: `Tem certeza que deseja sair de "${chat.name}"?`,
      confirmText: 'Sair do Grupo',
      variant: 'danger'
    });
    if (!confirmed) return;

    try {
      await leaveChat(effectiveOrgId, userProfile.uid, chat);
      toast.success(`Você saiu de "${chat.name}".`);
      onSelect('');
    } catch {
      toast.error('Erro ao sair do canal.');
    }
    setContextMenu(null);
  };

  const totalUnreadChats = filteredChats.reduce((acc, c) => acc + (c.unreadCount?.[userProfile?.uid || ''] || 0), 0);
  const totalMentionsChannels = filteredChannels.reduce((acc, c) => acc + (c.unreadMentions?.[userProfile?.uid || ''] || 0), 0);
  const contextChat = contextMenu ? chats.find(chat => chat.id === contextMenu.chatId) : undefined;

  return (
    <div className="hub-chat-sidebar w-80 shrink-0 min-h-0 border-r border-gray-100 dark:border-white/10 flex flex-col bg-gray-50/50 dark:bg-black/20">
      <ChatSidebarHeader
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onNewChat={() => setIsNewChatModalOpen(true)}
        onNewGroup={() => setIsGroupModalOpen(true)}
      />
      {effectiveOrgId && hasAnyPermission(['MANAGE_SETTINGS']) && <AttentionInbox chats={chats} uid={userProfile?.uid||''} onSelect={onSelect} key={effectiveOrgId} org={effectiveOrgId}/>}
      <ChatSidebarTabs
        activeTab={activeTab}
        onSelect={setActiveTab}
        unreadChats={totalUnreadChats}
        channelMentions={totalMentionsChannels}
      />

      {/* Lista de Chats */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-3 space-y-1">
        {loading ? (<div role="status" className="p-6 text-sm text-gray-600 dark:text-gray-300">Carregando conversas…</div>) : activeTab === 'chats' ? (
          sortedChats.length === 0 ? (
            <div className="p-6 text-center text-gray-600 dark:text-gray-300">
              <MessageCircle size={32} className="mx-auto mb-2" />
              <p className="text-xs font-medium">Nenhuma conversa encontrada</p>
            </div>
          ) : (
            sortedChats.map(chat => {
              const isSelected = selectedId === chat.id;
              const unread = chat.unreadCount?.[userProfile?.uid || ''] || 0;
              const mention = chat.unreadMentions?.[userProfile?.uid || ''] || 0;

              // Lógica de Identidade do Chat
              let displayName = 'branch' in chat ? 'Ramo · ' + chat.name : chat.name;
              let displayPhoto = '';
              
              if (chat.type === 'direct') {
                const otherUserId = chat.members.find(id => id !== userProfile?.uid);
                const otherUser = teamProfiles.find(p => p.uid === otherUserId);
                if (otherUser) {
                  displayName = otherUser.displayName;
                  displayPhoto = otherUser.photoURL || '';
                }
              } else if (chat.type === 'self') {
                displayName = 'Meu Espaço (Você)';
                displayPhoto = userProfile?.photoURL || '';
              } else if (chat.type === 'group') {
                displayPhoto = chat.avatarUrl || '';
              } else if (chat.type === 'channel') {
                displayPhoto = chat.avatarUrl || '';
              }
              
              return (
                <div key={chat.id} className="hub-chat-list-item group relative">
                <button
                  aria-current={isSelected ? 'true' : undefined}
                  onClick={() => onSelect(chat.id)}
                  className={`hub-chat-conversation w-full flex items-center gap-3 p-3 rounded-xl transition-colors relative ${
                    isSelected 
                      ? 'hub-chat-conversation-selected ring-1 ring-inset ring-primary-500/40'
                      : 'hover:bg-white dark:hover:bg-white/5 text-gray-600 dark:text-gray-400'
                  }`}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setContextMenu({ x: e.clientX, y: e.clientY, chatId: chat.id });
                  }}
                >
                  {/* Avatar */}
                  <div className="relative shrink-0">
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center border border-gray-100 dark:border-white/10 overflow-hidden ${
                      isSelected ? 'bg-white/20' : 'bg-white dark:bg-white/10 shadow-sm'
                    }`}>
                      {chat.agentId ? <OfficeAvatar id={chat.agentId}/> : displayPhoto ? (
                        <img src={displayPhoto} alt="" className="w-full h-full object-cover" />
                      ) : chat.type === 'self' ? (
                        <Star size={18} className={isSelected ? 'text-gray-900 dark:text-white' : 'text-amber-500'} />
                      ) : chat.type === 'direct' ? (
                        <User size={18} />
                      ) : (
                        <Users size={18} />
                      )}
                    </div>

                    {/* Indicador de Silenciado */}
                    {chat.muted?.[userProfile?.uid || ''] && (
                      <div className={`absolute -top-1 -left-1 w-4 h-4 rounded-full flex items-center justify-center border-2 shadow-sm z-20 ${
                        isSelected ? 'bg-white text-primary-500 border-primary-500' : 'bg-gray-400 text-white border-gray-50 dark:border-zinc-900'
                      }`}>
                        <BellOff size={8} />
                      </div>
                    )}
                    
                    {chat.type === 'direct' && (
                      <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 ${isSelected ? 'border-primary-500' : 'border-gray-50 dark:border-zinc-900'} ${
                        (() => {
                          const otherUserId = chat.members.find(id => id !== userProfile?.uid);
                          const otherUser = teamProfiles.find(p => p.uid === otherUserId);
                          const status = otherUser?.presenceStatus || 'offline';
                          const lastSeen = otherUser?.lastSeen;
                          const isOnline = status === 'online' && (Date.now() - (lastSeen || 0) < 120000);
                          
                          return isOnline ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 
                                 status === 'away' ? 'bg-amber-500' : 
                                  status === 'lunch' ? 'bg-rose-500' :
                                 status === 'meeting' ? 'bg-blue-500' :
                                 'bg-gray-500';
                        })()
                      }`} title={(() => {
                          const otherUserId = chat.members.find(id => id !== userProfile?.uid);
                          const otherUser = teamProfiles.find(p => p.uid === otherUserId);
                          const status = otherUser?.presenceStatus || 'offline';
                          const lastSeen = otherUser?.lastSeen;
                          const isOnline = status === 'online' && (Date.now() - (lastSeen || 0) < 120000);
                          return isOnline ? 'Online' : 
                                 status === 'away' ? 'Ausente' : 
                                 status === 'lunch' ? 'Em Almoço' :
                                 status === 'meeting' ? 'Em Reunião' :
                                 'Offline';
                      })()} />
                    )}
                  </div>

                  {/* Conteúdo */}
                  <div className="flex-1 text-left min-w-0">
                    <div className="flex justify-between items-start mb-0.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <h3 className="hub-chat-conversation-title text-base font-semibold truncate">
                          {displayName}
                        </h3>
                      </div>
                      <span className={`text-xs font-medium shrink-0 ${isSelected ? 'text-gray-600 dark:text-gray-300' : 'text-gray-400'}`}>
                        {chat.lastMessage?.createdAt?.toMillis ? formatChatTime(chat.lastMessage.createdAt?.toMillis ? chat.lastMessage.createdAt.toMillis() : 0) : ''}
                      </span>
                    </div>
                    <p className="hub-chat-conversation-preview text-sm truncate leading-tight">
                      {chat.lastMessage ? (
                        <>
                          <span className="font-bold mr-1">{chat.lastMessage.senderId === userProfile?.uid ? 'Você:' : chat.lastMessage.senderName.split(' ')[0] + ':'}</span>
                          {chat.lastMessage.text}
                        </>
                      ) : 'Nenhuma mensagem'}
                    </p>
                  </div>

                  {/* Badges de Notificação */}
                  {(unread > 0 || mention > 0) && !isSelected && (
                    <div className="flex flex-col gap-1 shrink-0">
                      {mention > 0 && (
                        <div className="h-5 min-w-[20px] px-1 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center shadow-lg animate-pulse border-2 border-white dark:border-zinc-900">
                          @
                        </div>
                      )}
                      {unread > 0 && (
                        <div className="bg-primary-500 text-white text-xs font-black px-1.5 py-0.5 rounded-md shadow-lg shadow-primary-500/20">
                          {unread > 9 ? '9+' : unread}
                        </div>
                      )}
                    </div>
                  )}
                </button>
                <ToggleButton
                          isIconOnly
                          aria-label={`${favoriteChats.includes(chat.id) ? 'Desfavoritar' : 'Favoritar'} ${chat.name}`}
                          aria-pressed={favoriteChats.includes(chat.id)}
                          variant="ghost"
                          className={`hub-chat-favorite p-1 min-w-0 rounded-lg transition-colors ${favoriteChats.includes(chat.id) ? 'text-amber-500' : 'text-gray-500 dark:text-gray-400'}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavoriteChat(chat.id);
                          }}
                        >
                          <GHeart style={{ width: '14px', height: '14px', fill: favoriteChats.includes(chat.id) ? '#F59E0B' : 'none' }} />
                        </ToggleButton>
                </div>
              );
            })
          )
        ) : activeTab === 'channels' ? (
          <div className="space-y-2 px-1">
            {/* Ações do Canal */}
            <div className="flex gap-2 mb-3">
              {isAdmin && (
                <button
                  onClick={() => setIsChannelModalOpen(true)}
                  className="flex-1 flex items-center justify-center gap-2 p-3 bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-violet-500/20 hover:scale-[1.02] active:scale-95 transition-all"
                >
                  <Plus size={14} />
                  Criar Canal
                </button>
              )}
              <button
                onClick={() => setIsExploreOpen(true)}
                className="flex-1 flex items-center justify-center gap-2 p-3 bg-white dark:bg-white/5 text-gray-700 dark:text-gray-300 rounded-2xl text-[10px] font-black uppercase tracking-widest border border-gray-200 dark:border-white/10 hover:border-violet-500/30 hover:scale-[1.02] active:scale-95 transition-all"
              >
                <Compass size={14} />
                Explorar
              </button>
            </div>

            {sortedChannels.length === 0 ? (
              <div className="p-6 text-center text-gray-600 dark:text-gray-300">
                <Hash size={32} className="mx-auto mb-2" />
                <p className="text-xs font-medium">Nenhum canal encontrado</p>
                <p className="text-[10px] mt-1">Explore para encontrar canais disponíveis</p>
              </div>
            ) : (
              sortedChannels.map(channel => {
                const isSelected = selectedId === channel.id;
                const unread = channel.unreadCount?.[userProfile?.uid || ''] || 0;
                const mention = channel.unreadMentions?.[userProfile?.uid || ''] || 0;

                return (
                  <div key={channel.id} className="hub-chat-list-item group relative">
                <button
                  aria-current={isSelected ? 'true' : undefined}
                    onClick={() => onSelect(channel.id)}
                    className={`hub-chat-conversation w-full flex items-center gap-3 p-3 rounded-xl transition-colors relative ${
                      isSelected 
                        ? 'hub-chat-conversation-selected hub-chat-channel-selected ring-1 ring-inset ring-violet-500/40'
                        : 'hover:bg-white dark:hover:bg-white/5 text-gray-600 dark:text-gray-400'
                    }`}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setContextMenu({ x: e.clientX, y: e.clientY, chatId: channel.id });
                    }}
                  >
                    {/* Avatar do Canal */}
                    <div className="relative shrink-0">
                      <div className={`w-10 h-10 rounded-2xl flex items-center justify-center border overflow-hidden ${
                        isSelected ? 'bg-white/20 border-white/20' : 'bg-white dark:bg-white/10 border-gray-100 dark:border-white/10 shadow-sm'
                      }`}>
                        {channel.avatarUrl ? (
                          <img src={channel.avatarUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xl">{channel.icon || '📢'}</span>
                        )}
                      </div>

                      {/* Indicador de Silenciado */}
                      {channel.muted?.[userProfile?.uid || ''] && (
                        <div className={`absolute -top-1 -left-1 w-4 h-4 rounded-full flex items-center justify-center border-2 shadow-sm z-20 ${
                          isSelected ? 'bg-white text-violet-500 border-violet-500' : 'bg-gray-400 text-white border-gray-50 dark:border-zinc-900'
                        }`}>
                          <BellOff size={8} />
                        </div>
                      )}
                    </div>

                    {/* Conteúdo */}
                    <div className="flex-1 min-w-0 text-left">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="hub-chat-conversation-title text-sm font-semibold truncate">
                          #{channel.name}
                        </span>
                        {channel.category && (
                          <span className={`text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-full ${
                            isSelected ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300' : 'bg-violet-500/10 text-violet-700 dark:text-violet-300'
                          }`}>
                            {channel.category}
                          </span>
                        )}
                      </div>
                      <p className="hub-chat-conversation-preview text-xs truncate">
                        {channel.lastMessage ? channel.lastMessage.text : (channel.description || `${channel.members.length} membros`)}
                      </p>
                    </div>

                    {/* Badges */}
                    <div className="flex flex-col gap-1">
                      {mention > 0 && (
                        <div className="h-4 min-w-[16px] px-1 bg-red-500 text-white text-[8px] font-black rounded-full flex items-center justify-center shadow-lg animate-pulse border border-white dark:border-zinc-900">
                          @
                        </div>
                      )}
                      {unread > 0 && (
                        <div className="bg-violet-500 text-white text-xs font-black px-1.5 py-0.5 rounded-md shadow-lg shadow-violet-500/20">
                          {unread > 9 ? '9+' : unread}
                        </div>
                      )}
                    </div>
                  </button>
                <ToggleButton
                          isIconOnly
                          aria-label={`${favoriteChats.includes(channel.id) ? 'Desfavoritar' : 'Favoritar'} ${channel.name}`}
                          aria-pressed={favoriteChats.includes(channel.id)}
                          variant="ghost"
                          className={`hub-chat-favorite p-1 min-w-0 rounded-lg transition-colors ${favoriteChats.includes(channel.id) ? 'text-amber-500' : 'text-gray-500 dark:text-gray-400'}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavoriteChat(channel.id);
                          }}
                        >
                          <GHeart style={{ width: '14px', height: '14px', fill: favoriteChats.includes(channel.id) ? '#F59E0B' : 'none' }} />
                        </ToggleButton>
                </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="space-y-1">
            {bookmarksLoading ? (
              <div className="p-8 text-center animate-pulse">
                <div className="w-12 h-12 bg-gray-200 dark:bg-white/10 rounded-full mx-auto mb-3" />
                <p className="text-[10px] uppercase font-bold text-gray-400">Carregando salvos...</p>
              </div>
            ) : bookmarks.length === 0 ? (
              <div className="p-6 text-center text-gray-600 dark:text-gray-300">
                <Bookmark size={32} className="mx-auto mb-2" />
                <p className="text-xs font-medium uppercase tracking-widest">Itens Salvos</p>
                <p className="text-[10px] mt-2 leading-relaxed">Você ainda não salvou nenhuma mensagem para acesso rápido.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Filtro de Categorias */}
                {categories.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar-hide">
                    {categories.map(cat => (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap border ${
                          selectedCategory === cat 
                            ? 'bg-primary-500 text-white border-primary-500 shadow-lg shadow-primary-500/20' 
                            : 'bg-white dark:bg-white/5 text-gray-400 border-gray-100 dark:border-white/10 hover:border-primary-500/30'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}

                {bookmarks
                  .filter(b => selectedCategory === 'todos' || b.category === selectedCategory)
                  .map((b) => (
                    <div 
                      key={b.id}
                      className="p-3 bg-white dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl hover:border-primary-500/30 transition-all group cursor-pointer relative"
                      onClick={() => onSelect(b.chatId)}
                    >
                      {b.category && (
                        <div 
                          className="absolute top-3 right-3 w-2 h-2 rounded-full shadow-sm"
                          style={{ backgroundColor: b.categoryColor || '#3B82F6' }}
                          title={b.category}
                        />
                      )}
                      <div className="flex justify-between items-start mb-1 pr-4">
                        <span className="text-sm font-bold text-primary-500 uppercase tracking-tighter">{b.senderName}</span>
                        <span className="text-xs text-gray-400">{b.savedAt ? formatChatTime(b.savedAt.toDate()) : '...'}</span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 leading-tight">
                        {b.text}
                      </p>
                      
                      {/* Ações Rápidas (Categoria) */}
                      <div className="mt-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                         {['Urgente', 'Regra', 'Ideia'].map(cat => (
                           <button
                             key={cat}
                             onClick={(e) => {
                               e.stopPropagation();
                               updateBookmark(b.id, { 
                                 category: cat, 
                                 categoryColor: cat === 'Urgente' ? '#EF4444' : cat === 'Regra' ? '#10B981' : '#F59E0B'
                               });
                             }}
                             className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-gray-100 dark:bg-white/10 hover:bg-primary-500 hover:text-white transition-colors"
                           >
                             + {cat}
                           </button>
                         ))}
                      </div>
                    </div>
                  ))
                }
              </div>
            )}
          </div>
        )}
      </div>

      <NewChatModal
        isOpen={isNewChatModalOpen}
        onClose={() => setIsNewChatModalOpen(false)}
        onSelect={onSelect}
      />

      <CreateGroupModal 
        isOpen={isGroupModalOpen} 
        onClose={() => setIsGroupModalOpen(false)} 
        onSuccess={onSelect}
      />

      <CreateChannelModal
        isOpen={isChannelModalOpen}
        onClose={() => setIsChannelModalOpen(false)}
        onSuccess={onSelect}
      />

      <ExploreChannelsModal
        isOpen={isExploreOpen}
        onClose={() => setIsExploreOpen(false)}
        onJoin={onSelect}
        currentChats={chats}
      />

      <ChatSidebarContextMenu
        position={contextMenu}
        chat={contextChat}
        isAdmin={!!isAdmin}
        isFavorite={!!contextChat && favoriteChats.includes(contextChat.id)}
        isMuted={!!contextChat?.muted?.[userProfile?.uid || '']}
        onDismiss={() => setContextMenu(null)}
        onToggleFavorite={() => {
          if (contextChat) toggleFavoriteChat(contextChat.id);
          setContextMenu(null);
        }}
        onToggleMute={() => { if (contextChat) void handleToggleMute(contextChat); }}
        onLeave={() => { if (contextChat) void handleLeaveChat(contextChat); }}
        onClearHistory={() => { if (contextChat) void handleClearHistory(contextChat); }}
        onDelete={() => { if (contextChat) void handleDeleteChat(contextChat); }}
      />

    </div>
  );
}
