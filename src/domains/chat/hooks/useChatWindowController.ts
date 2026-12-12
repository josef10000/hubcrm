import { matchesMessage } from '../components/chatSearch';
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Chat, ChatMessage } from '@/types/chat.types';
import { useChat } from '@/hooks/useChat';
import { useBookmarks } from '@/hooks/useBookmarks';
import { useAuth } from '@auth';
import { useCRM } from '@crm';
import { toast } from 'sonner';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAgentDispatch } from '../hooks/useAgentDispatch';
import { useChatStore } from '@/store/useChatStore';
import { useWebRTC } from '@/hooks/useWebRTC';
import { useNexusStore } from '@store/useNexusStore';
import type { ChatWindowProps } from '../components/chatWindowTypes';

export function useChatWindowController({ chatId, chat }: Pick<ChatWindowProps, 'chatId' | 'chat'>) {
  const navigate = useNavigate();
  const { userProfile } = useAuth();
  const { teamProfiles, effectiveOrgId } = useCRM();
  const agentDispatch = useAgentDispatch(effectiveOrgId, chatId);
  const {
    messages, typing, sendMessage, setTypingStatus, loading, deleteMessage,
    toggleReaction, votePoll, togglePin, unpinMessage, toggleBookmark, respondApproval,
    editMessage, markMessageAsRead, setMessageReminder, sharedMedia, sendBotMessage
  } = useChat(chatId);
  const { startCall } = useWebRTC();
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [pinnedMessagesData, setPinnedMessagesData] = useState<ChatMessage[]>([]);
  const [liveChat, setLiveChat] = useState<Chat | null>(chat);
  const { bookmarks } = useBookmarks();
  const bookmarkedIds = bookmarks.map(b => b.messageId);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [initialTicketMessage, setInitialTicketMessage] = useState('');
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const [isMediaOpen, setIsMediaOpen] = useState(false);
  const [isTasksOpen, setIsTasksOpen] = useState(false);
  const nexusTasks = useNexusStore(state => state.tasks);
  const setNexusTasks = useNexusStore(state => state.setTasks);
  const [newTaskText, setNewTaskText] = useState('');
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [activeThread, setActiveThread] = useState<ChatMessage | null>(null);
  const [forwardingMessage, setForwardingMessage] = useState<ChatMessage | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);

  const scrollToBottom = () => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth'
    });
  };

  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);
  const [isForwardBatchOpen, setIsForwardBatchOpen] = useState(false);

  const isSelectionMode = useChatStore(state => state.isSelectionMode);
  const selectedMessageIds = useChatStore(state => state.selectedMessageIds);
  const clearSelection = useChatStore(state => state.clearSelection);
  const batchDelete = useChatStore(state => state.batchDelete);

  // Resetar a interação quando mudar de chat para permitir exibir o divisor de novas mensagens novamente
  useEffect(() => {
    setHasInteracted(false);
    setShowScrollToBottom(false);
    setSearchTerm('');
  }, [chatId]);

  // Filtragem de Mensagens (Ocultar Threads do fluxo principal)
  const mainMessages = messages.filter(m => !m.parentMessageId);
  const filteredMessages = mainMessages;

  const searchMatches = searchTerm.trim()
    ? mainMessages.filter(msg => matchesMessage(msg, searchTerm))
    : [];

  // Foco inicial e rolagem para o primeiro match ao buscar
  useEffect(() => {
    if (searchMatches.length > 0) {
      setCurrentMatchIndex(0);
      scrollToMessage(searchMatches[0].id);
    }
  }, [searchTerm, searchMatches[0]?.id]);

  // Atalho global de teclado Ctrl+Shift+F
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Lógica de Identidade do Chat
  let displayName = chat?.name || '';
  let displayPhoto = '';

  if (chat?.type === 'direct') {
    const otherUserId = chat.members.find(id => id !== userProfile?.uid);
    const otherUser = teamProfiles.find(p => p.uid === otherUserId);
    if (otherUser) {
      displayName = otherUser.displayName;
      displayPhoto = otherUser.photoURL || '';
    }
  } else if (chat?.type === 'self') {
    displayName = 'Meu Espaço (Você)';
    displayPhoto = userProfile?.photoURL || '';
  } else if (chat?.type === 'group') {
    displayPhoto = chat.avatarUrl || '';
  } else if (chat?.type === 'channel') {
    displayName = `#${chat.name}`;
    displayPhoto = chat.avatarUrl || '';
  }

  // Lógica de Status (Presence)
  const otherUserId = chat?.type === 'direct' ? chat.members.find(id => id !== userProfile?.uid) : null;
  const otherUser = otherUserId ? teamProfiles.find(p => p.uid === otherUserId) : null;
  const status = otherUser?.presenceStatus || 'offline';
  const lastSeen = otherUser?.lastSeen;
  const isOnline = status === 'online' && (Date.now() - (lastSeen || 0) < 120000); // 2 mins threshold

  const latestId = mainMessages.at(-1)?.id;
  useEffect(() => {
    if (scrollRef.current && !showScrollToBottom && !searchTerm.trim()) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [latestId, chatId]);

  // Assinar o chat em tempo real para pins imediatos
  useEffect(() => {
    if (!chatId || !effectiveOrgId) return;

    const unsubscribe = onSnapshot(doc(db, 'organizations', effectiveOrgId, 'chats', chatId), (snap: any) => {
      if (snap.exists()) {
        setLiveChat({ id: snap.id, ...snap.data() } as Chat);
      }
    });
    return () => unsubscribe();
  }, [chatId, effectiveOrgId]);

  // Sincronizar chat inicial mudado pela sidebar
  useEffect(() => {
    if (chat && (!liveChat || liveChat.id !== chat.id)) {
      setLiveChat(chat);
    }
  }, [chat]);

  // Listener para carregar TODAS as mensagens fixadas se não estiverem no buffer
  useEffect(() => {
    const pinnedList = liveChat?.pinnedMessages || [];

    if (pinnedList.length === 0) {
      setPinnedMessagesData([]);
      return;
    }

    const fetchPinnedMessages = async () => {
      const orgId = effectiveOrgId;
      if (!orgId) return;

      const loaded: ChatMessage[] = [];
      for (const pid of pinnedList) {
        const msgInBuffer = messages.find(m => m.id === pid);
        if (msgInBuffer) {
          loaded.push(msgInBuffer);
        } else {
          try {
            const msgRef = doc(db, 'organizations', orgId, 'chats', chatId!, 'messages', pid);
            const snap = await getDoc(msgRef);
            if (snap.exists()) {
              loaded.push({ id: snap.id, ...snap.data() } as ChatMessage);
            }
          } catch (error) {
            console.error("Erro ao buscar mensagem fixada:", error);
          }
        }
      }
      setPinnedMessagesData(loaded);
    };

    fetchPinnedMessages();
  }, [liveChat?.pinnedMessages, messages, chatId, effectiveOrgId]);

  const getPinnedMessageText = (msg: ChatMessage): string => {
    if (!msg) return "Carregando...";

    // Se for enquete
    if (msg.type === 'poll' || msg.poll) {
      return `📊 Enquete: ${msg.poll?.question || msg.text || 'Nova Enquete'}`;
    }

    // Se for aprovação
    if (msg.type === 'approval' || msg.approval) {
      return `🔑 Aprovação: ${msg.approval?.question || msg.text || 'Aprovação'}`;
    }

    // Se for resposta de bot
    if (msg.type === 'bot_response') {
      return msg.text ? `🤖 ${msg.text}` : `🤖 Resposta de Assistente`;
    }

    // Se tiver anexos
    if (msg.attachments && msg.attachments.length > 0) {
      const firstAttachment = msg.attachments[0];
      if (firstAttachment.match(/\.(jpeg|jpg|gif|png|webp|svg)($|\?)/i) || firstAttachment.includes('/images/')) {
        return "📷 Imagem / Foto";
      }
      if (firstAttachment.match(/\.(mp3|wav|ogg|m4a|webm)($|\?)/i) || firstAttachment.includes('/audios/')) {
        return "🎙️ Mensagem de Voz / Áudio";
      }
      if (firstAttachment.match(/\.(mp4|mov|webm)($|\?)/i) || firstAttachment.includes('/videos/')) {
        return "🎥 Vídeo Compartilhado";
      }
      return "📄 Arquivo Anexo";
    }

    if (msg.text && msg.text.trim()) {
      return msg.text;
    }

    return "Mensagem de Mídia";
  };

  const scrollToMessage = (messageId: string) => {
    const element = document.getElementById(`msg-${messageId}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element.classList.add('animate-highlight-message');
      setTimeout(() => {
        element.classList.remove('animate-highlight-message');
      }, 2500);
    } else {
      toast.info('Mensagem muito antiga, tente rolar para cima para carregar.');
    }
  };

  return {
    messages, typing, sendMessage, setTypingStatus, loading, deleteMessage,
    toggleReaction, votePoll, togglePin, unpinMessage, toggleBookmark, respondApproval,
    editMessage, markMessageAsRead, setMessageReminder, sharedMedia, sendBotMessage,
    navigate,
    userProfile,
    teamProfiles,
    effectiveOrgId,
    agentDispatch,
    startCall,
    replyingTo,
    setReplyingTo,
    pinnedMessagesData,
    setPinnedMessagesData,
    liveChat,
    setLiveChat,
    bookmarks,
    bookmarkedIds,
    isSettingsOpen,
    setIsSettingsOpen,
    isSearchOpen,
    setIsSearchOpen,
    isMenuOpen,
    setIsMenuOpen,
    searchTerm,
    setSearchTerm,
    initialTicketMessage,
    setInitialTicketMessage,
    editingMessage,
    setEditingMessage,
    isMediaOpen,
    setIsMediaOpen,
    isTasksOpen,
    setIsTasksOpen,
    nexusTasks,
    setNexusTasks,
    newTaskText,
    setNewTaskText,
    isSupportModalOpen,
    setIsSupportModalOpen,
    lightboxImage,
    setLightboxImage,
    activeThread,
    setActiveThread,
    forwardingMessage,
    setForwardingMessage,
    hasInteracted,
    setHasInteracted,
    scrollRef,
    showScrollToBottom,
    setShowScrollToBottom,
    scrollToBottom,
    currentMatchIndex,
    setCurrentMatchIndex,
    isForwardBatchOpen,
    setIsForwardBatchOpen,
    isSelectionMode,
    selectedMessageIds,
    clearSelection,
    batchDelete,
    mainMessages,
    filteredMessages,
    searchMatches,
    displayName,
    displayPhoto,
    otherUserId,
    otherUser,
    status,
    lastSeen,
    isOnline,
    getPinnedMessageText,
    scrollToMessage
  };
}
