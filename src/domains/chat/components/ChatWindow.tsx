import {useProductContext} from '@/shared/context26';
import {useOffers} from '@/hooks/queries/useCRMQueries';
import {Capture19} from '../workspace/Capture19';
import {BranchConversation, BranchOrigin} from '../workspace/BranchConversation';
import { AgentDeliveries } from './AgentDeliveries';
import { ChatQuickTasksPanel } from './ChatQuickTasksPanel';
import { ChatWindowHeader } from './ChatWindowHeader';
import { ChatMessageTimeline } from './ChatMessageTimeline';
import { AgentDispatchStatus } from './AgentDispatchStatus';
import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { isMovieRequest, parseMediaIntent } from '@/shared/mediaIntent';
import { AgentsContext } from '../workspace/OfficeAvatar';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import { Search, Folder, X, ChevronDown } from 'lucide-react';
import type { Chat, ChatMessage } from '@/types/chat.types';
import { toast } from 'sonner';
import type { Timestamp } from 'firebase/firestore';
import { useChatWindowController } from '../hooks/useChatWindowController';
import { ChatWindowEmptyState } from './ChatWindowEmptyState';
import type { ChatWindowProps } from './chatWindowTypes';
import MessageInput from './MessageInput';
import ForwardMessageModal from './ForwardMessageModal';
import GroupSettingsModal from './GroupSettingsModal';
import { SupportRequestModal } from '@support';
import { Pin } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import ImageLightbox from './ImageLightbox';
import ThreadSidebar from './ThreadSidebar';


import {AgentHandoff} from '../workspace/AgentHandoff';
export default function ChatWindow({ chatId, chat, onBack,onOpenChat }: ChatWindowProps) {
  const controller = useChatWindowController({ chatId, chat });
  const {
    messages,
    typing,
    sendMessage,
    setTypingStatus,
    loading,
    deleteMessage,
    toggleReaction,
    votePoll,
    togglePin,
    unpinMessage,
    toggleBookmark,
    respondApproval,
    editMessage,
    markMessageAsRead,
    setMessageReminder,
    sharedMedia,
    sendBotMessage,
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
  } = controller;

  const {isOwner} = useOrgQueryScope();
  const masked = useHubPrivacy();
  const agents = React.useContext(AgentsContext);
  const recipient = agents.find(item => item.id === chat?.agentId);
  const davinci = isOwner && chat?.type === 'direct' && !!chat.agentId &&
    (recipient?.name || chat.name).replace(/[^a-z]/gi, '').toLowerCase() === 'davinci';
  const {productId}=useProductContext();
  const {data:offers}=useOffers();
  const product=davinci&&!masked&&productId?offers?.find(o=>o.id===productId):undefined;
  const [share,consent]=React.useState('');
  const contextKey=JSON.stringify([effectiveOrgId,userProfile?.uid,chatId,productId]);
  React.useEffect(()=>consent(''),[contextKey,masked]);
  const [movieTitle, reviewMovie] = React.useState('');
  const mediaPanelRef = useRef<HTMLDivElement>(null);
  useOutsideDismiss(isMediaOpen, () => setIsMediaOpen(false), mediaPanelRef);

  if (!chatId || !chat) {
    return <ChatWindowEmptyState />;
  }

  const handleSend = async (
    text: string, 
    mentions: string[] = [], 
    attachments: string[] = [], 
    replyTo: ChatMessage['replyTo'] = null,
    members: string[] = [],
    type: ChatMessage['type'] = "text",
    poll?: ChatMessage['poll'],
    approval?: ChatMessage['approval'],
    richPreview?: ChatMessage['richPreview'],
    parentMessageId?: string,
    scheduledAt?: Timestamp,
    priority?: ChatMessage['priority'],
    checklist?: ChatMessage['checklist'],
    transcription?: string
  ) => {
    if (!chat) return;
    if (!text.trim() && attachments.length === 0 && type === 'text') return;
    
    const requestedMovie = davinci && type === 'text' && !scheduledAt && !parentMessageId && !attachments.length && isMovieRequest(text);
    const intent = requestedMovie ? parseMediaIntent(text) : null;
    if (requestedMovie && !intent) {
      toast.error('Informe apenas o título do filme, sem endereços, credenciais ou outros comandos.');
      return;
    }

    if (type === 'bot_response') {
      await sendBotMessage('HubBot', text, 'bot_response', parentMessageId);
    } else {
      const savedMessageId = await sendMessage(
        text, 
        mentions, 
        attachments, 
        replyTo,
        chat.members,
        type,
        poll,
        approval,
        richPreview,
        parentMessageId,
        scheduledAt,
        priority,
        checklist,
        transcription
      );
      if (savedMessageId && chat.agentId && !scheduledAt && (type === 'text' || !type)) {
        if (intent?.action === 'download_movie' && intent.query) {
          // Keep the saved chat message, but never dispatch an executable download to the agent.
          reviewMovie(intent.query);
        } else {
          reviewMovie('');
          const contextProductId=product&&share===contextKey?product.id:undefined;
          consent('');
          await agentDispatch.dispatch({contextProductId,agentId:chat.agentId,chatId:chat.id,messageId:savedMessageId,text,transcription,attachments});
        }
      }
    }
    
    setReplyingTo(null);
  };

  const handleUpdate = async (messageId: string, text: string) => {
    await editMessage(messageId, text);
    setEditingMessage(null);
  };

  const handleExportConversation = () => {
    if (messages.length === 0) {
      toast.info('Não há mensagens para exportar.');
      return;
    }
    
    const formattedHistory = messages
      .map(m => {
        const date = (m.createdAt as any)?.toDate?.() || new Date();
        const formattedDate = date.toLocaleString('pt-BR');
        return `[${formattedDate}] [${m.senderName}]: ${m.text || (m.attachments && m.attachments.length > 0 ? '[Anexo]' : '[Mídia]')}`;
      })
      .join('\n');

    const blob = new Blob([formattedHistory], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `historico-chat-${displayName.replace(/[^a-zA-Z0-9]/g, '_')}-${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Histórico de conversa exportado com sucesso!');
  };



  // Coletar todas as URLs de imagem da conversa para navegação no Lightbox
  const allConversationImages = messages
    .flatMap(m => m.attachments || [])
    .filter(url => url.match(/\.(jpeg|jpg|gif|png|webp)/i) || url.includes('firebasestorage'));

  const handleNextImage = () => {
    if (!lightboxImage) return;
    const currentIndex = allConversationImages.indexOf(lightboxImage);
    if (currentIndex < allConversationImages.length - 1) {
      setLightboxImage(allConversationImages[currentIndex + 1]);
    }
  };

  const handlePrevImage = () => {
    if (!lightboxImage) return;
    const currentIndex = allConversationImages.indexOf(lightboxImage);
    if (currentIndex > 0) {
      setLightboxImage(allConversationImages[currentIndex - 1]);
    }
  };

  return (
    <>
      <div className="hub-chat-window flex-1 flex flex-col bg-white dark:bg-black/40 min-w-0 min-h-0 relative">
      <ChatWindowHeader openChat={onOpenChat} chat={chat} onBack={onBack} controller={controller} onExportConversation={handleExportConversation} />

      {/* Banner de Mensagens Fixadas */}
      {pinnedMessagesData.length > 0 && (
        <div className="bg-primary-500/5 border-b border-primary-500/10 px-4 py-2 flex flex-col gap-2 animate-in slide-in-from-top duration-300">
          {pinnedMessagesData.map((pinnedMsg) => (
            <div 
              key={pinnedMsg.id} 
              onClick={() => scrollToMessage(pinnedMsg.id)}
              className="flex items-center gap-3 cursor-pointer hover:bg-primary-500/10 p-1.5 rounded-xl transition-all group"
            >
              <Pin size={16} className="text-amber-500 fill-current shrink-0 group-hover:scale-110 transition-transform" />
              <div className="flex-1 overflow-hidden">
                <p className="text-[10px] font-black uppercase tracking-widest text-primary-600 mb-0.5">Mensagem Fixada</p>
                <div className="flex items-center gap-2">
                   <p className="text-[15px] font-medium text-gray-800 dark:text-gray-200 truncate max-w-md group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                     {getPinnedMessageText(pinnedMsg)}
                   </p>
                </div>
              </div>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  unpinMessage(pinnedMsg.id);
                }}
                className="p-1.5 shrink-0 hover:bg-primary-500/20 rounded-lg text-primary-400 hover:text-red-500 transition-colors"
                title="Desfixar"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {chat.agentId && effectiveOrgId && <AgentDeliveries key={effectiveOrgId+chat.id} org={effectiveOrgId} chat={chat.id}/>}
      {onOpenChat && <BranchOrigin chat={chat} open={onOpenChat}/>}
      {/* Histórico de mensagens */}
      <ChatMessageTimeline
        messages={filteredMessages}
        loading={loading}
        searchTerm={searchTerm}
        chat={chat}
        userUid={userProfile?.uid}
        teamProfiles={teamProfiles}
        hasInteracted={hasInteracted}
        setHasInteracted={setHasInteracted}
        setShowScrollToBottom={setShowScrollToBottom}
        scrollRef={scrollRef}
        pinnedMessageIds={liveChat?.pinnedMessages || []}
        bookmarkedIds={bookmarkedIds}
        actions={{
          onDelete: deleteMessage,
          onReply: setReplyingTo,
          onReact: toggleReaction,
          onVote: votePoll,
          onPin: togglePin,
          onUnpin: unpinMessage,
          onBookmark: toggleBookmark,
          onApprove: respondApproval,
          onEdit: setEditingMessage,
          onImageClick: setLightboxImage,
          onThreadOpen: setActiveThread,
          onSetReminder: setMessageReminder,
          onForward: setForwardingMessage,
        }}
        onCreateTicket={(text) => {
          setInitialTicketMessage(text);
          setIsSupportModalOpen(true);
        }}
        onConvertToTask={async (message) => {
          const newTask = {
            id: crypto.randomUUID(),
            label: `${message.text.replace(/^\[AVISO\]\s*/i, '')} (Chat de ${message.senderName})`,
            completed: false,
            createdAt: Date.now()
          };
          await setNexusTasks([...nexusTasks, newTask]);
          toast.success("Mensagem convertida em Tarefa Rápida com sucesso!");
          setIsTasksOpen(true);
        }}
      />

      {/* Input de Mensagem / Barra de Seleção em Lote */}
      {isSelectionMode ? (
        <div className="max-h-[34dvh] overflow-y-auto overscroll-contain bg-primary-500/10 border-t border-primary-500/20 p-4 flex flex-wrap gap-2 items-center justify-between animate-in slide-in-from-bottom duration-300 z-10">
          <div className="flex items-center gap-3">
            <button 
              onClick={clearSelection}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
              title="Cancelar Seleção"
            >
              <X size={20} />
            </button>
            <span className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-widest">
              {selectedMessageIds.length} mensagem{selectedMessageIds.length > 1 ? 's' : ''} selecionada{selectedMessageIds.length > 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Capture19 chat={chat} messages={messages.filter(m=>selectedMessageIds.includes(m.id))} done={clearSelection}/>
            {onOpenChat && effectiveOrgId && userProfile?.uid && <BranchConversation chat={chat} org={effectiveOrgId} uid={userProfile.uid}
              messages={messages.filter(m=>selectedMessageIds.includes(m.id))} open={id=>{clearSelection();onOpenChat(id);}}/>}
            <button
              onClick={() => {
                const selectedTexts = messages
                  .filter(m => selectedMessageIds.includes(m.id))
                  .map(m => `[${m.senderName}]: ${m.text || '[Mídia/Anexo]'}`)
                  .join('\n');
                navigator.clipboard.writeText(selectedTexts);
                toast.success('Mensagens copiadas para a área de transferência!');
              }}
              className="px-4 py-2 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-white/10 rounded-xl text-xs font-black uppercase tracking-widest text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-700 transition-all flex items-center gap-1.5 shadow-sm"
            >
              Copiar
            </button>
            {onOpenChat&&<AgentHandoff agentId={chat.agentId} chatId={chat.id} messages={messages.filter(m=>selectedMessageIds.includes(m.id))} open={id=>{clearSelection();onOpenChat(id);}}/>}
            <button 
              onClick={() => setIsForwardBatchOpen(true)}
              className="px-4 py-2 bg-primary-500 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-primary-600 transition-all flex items-center gap-1.5 shadow-lg shadow-primary-500/20"
            >
              Encaminhar
            </button>
            <button 
              onClick={async () => {
                if (!effectiveOrgId) return;
                await batchDelete(effectiveOrgId, chatId!);
              }}
              className="px-4 py-2 bg-red-500 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-red-600 transition-all flex items-center gap-1.5 shadow-lg shadow-red-500/20"
            >
              Excluir
            </button>
          </div>
        </div>
      ) : (
        <>
        {davinci && movieTitle && !masked && (
          <div className="flex flex-wrap items-center gap-3 border-t border-text-muted/15 px-4 py-3 text-sm" role="status">
            <span className="min-w-0 break-words">Mídia · {movieTitle} · Aguardando escolha da fonte</span>
            <Link className="text-primary-400 hover:underline" to="/media/processing" state={{movieTitle}}>
              Revisar download →
            </Link>
            <button type="button" aria-label="Dispensar proposta" onClick={()=>reviewMovie('')}><X size={16}/></button>
          </div>
        )}
        {product&&<div className="px-4 py-1 text-xs text-text-muted">
          <label className="flex min-w-0 items-center gap-2">
            <input type="checkbox" checked={share===contextKey} onChange={e=>consent(e.target.checked?contextKey:'')}/>
            <span className="truncate">Analisar no próximo pedido · {product.name}</span>
          </label>
          {share===contextKey&&<p className="pt-1">Texto em Operação geral. Com sua autorização, a IA receberá o identificador e as contagens de pedidos pagos do checkout nas últimas duas semanas completas de 7 dias. Sem dados de clientes. Revise a resposta antes da entrega.</p>}
        </div>}
        {chat.agentId && <AgentDispatchStatus key={chatId} state={agentDispatch}
          scope={`hub:chat-voice:${effectiveOrgId}:${userProfile?.uid}:${chat.agentId}`}
          reply={[...messages].reverse().find(message=>message.isBot && !message.isDeleted && message.senderId==='agent:'+chat.agentId)?.text || ''} />}<MessageInput
          onSend={(text, mentions, att, reply, membersList, type, poll, approval, richPreview, parentMessageId, scheduledAt, priority, checklist, transcription) => 
            handleSend(text, mentions, att, reply, membersList, type, poll, approval, richPreview, parentMessageId, scheduledAt, priority, checklist, transcription)
          } 
          onTyping={setTypingStatus}
          replyTo={replyingTo ? { messageId: replyingTo.id, text: replyingTo.text, senderName: replyingTo.senderName } : null}
          onCancelReply={() => setReplyingTo(null)}
          editingMessage={editingMessage}
          onCancelEdit={() => setEditingMessage(null)}
          onUpdate={handleUpdate}
          members={chat.members}
          chatId={chatId}
          onEdit={setEditingMessage}
        /></>
      )}

      {/* Scroll Rápido Estilo Teams */}
      <AnimatePresence>
        {showScrollToBottom && (
          <motion.button
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9 }}
            onClick={scrollToBottom}
            className="absolute bottom-24 right-6 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border border-gray-150 dark:border-white/10 px-4 py-2 rounded-full shadow-2xl hover:scale-105 active:scale-95 transition-all text-primary-500 hover:shadow-primary-500/10 flex items-center gap-1.5 z-30 font-black text-[11px] uppercase tracking-wider"
          >
            <ChevronDown size={14} className="animate-bounce" />
            Ir para o fim
          </motion.button>
        )}
      </AnimatePresence>

      <GroupSettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        chat={chat} 
      />

      <SupportRequestModal 
        isOpen={isSupportModalOpen}
        onClose={() => setIsSupportModalOpen(false)}
        initialMessage={initialTicketMessage}
      />

      {forwardingMessage && (
        <ForwardMessageModal 
          isOpen={!!forwardingMessage} 
          onClose={() => setForwardingMessage(null)} 
          message={forwardingMessage} 
        />
      )}

      {isForwardBatchOpen && (
        <ForwardMessageModal 
          isOpen={isForwardBatchOpen} 
          onClose={() => setIsForwardBatchOpen(false)} 
          message={null} 
          isBatch={true}
        />
      )}
    </div>

      {/* Sidebar de Mídia Compartilhada */}
      <AnimatePresence>
        {isMediaOpen && (
          <>
            {/* Backdrop para mobile (clique fora para fechar) */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMediaOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
            />
            <div ref={mediaPanelRef} className="fixed inset-y-0 right-0 z-50 w-full sm:w-80 lg:relative lg:inset-auto lg:z-0 border-l border-gray-100 dark:border-white/10 bg-white/50 dark:bg-zinc-950/50 backdrop-blur-xl animate-in slide-in-from-right duration-300 flex flex-col h-full">
          <div className="p-4 border-b border-gray-100 dark:border-white/10 flex justify-between items-center bg-white/10">
            <h4 className="text-sm font-black uppercase tracking-widest text-gray-900 dark:text-white">Mídia & Arquivos</h4>
            <button onClick={() => setIsMediaOpen(false)} className="p-1 hover:bg-black/10 dark:hover:bg-white/10 rounded-full transition-colors">
              <X size={16} className="text-gray-400" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
            <div className="grid grid-cols-2 gap-2">
              {sharedMedia.map((msg) => (
                msg.attachments?.map((url, idx) => (
                  <div 
                    key={`${msg.id}-${idx}`} 
                    onClick={() => setLightboxImage(url)}
                    className="aspect-square rounded-xl overflow-hidden border border-gray-100 dark:border-white/5 group relative cursor-pointer"
                  >
                    <img src={url} alt="" className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Search size={16} className="text-white" />
                    </div>
                  </div>
                ))
              ))}
            </div>
            {sharedMedia.length === 0 && (
              <div className="flex flex-col items-center justify-center mt-20 opacity-30 text-center px-4">
                <Folder size={40} className="mb-4" />
                <p className="text-xs font-bold uppercase tracking-widest leading-relaxed">Nenhuma mídia compartilhada neste chat ainda.</p>
              </div>
            )}
          </div>
        </div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>{isTasksOpen && <ChatQuickTasksPanel setIsTasksOpen={setIsTasksOpen} newTaskText={newTaskText} setNewTaskText={setNewTaskText} nexusTasks={nexusTasks} setNexusTasks={setNexusTasks}/>}</AnimatePresence>

      {/* Lightbox de Imagem */}
      <AnimatePresence>
        {lightboxImage && (
          <ImageLightbox 
            url={lightboxImage} 
            onClose={() => setLightboxImage(null)}
            onNext={allConversationImages.indexOf(lightboxImage) < allConversationImages.length - 1 ? handleNextImage : undefined}
            onPrev={allConversationImages.indexOf(lightboxImage) > 0 ? handlePrevImage : undefined}
          />
        )}
      </AnimatePresence>

      {/* Sidebar de Threads */}
      <AnimatePresence>
        {activeThread && (
          <>
            {/* Backdrop para mobile (clique fora para fechar) */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveThread(null)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
            />
            <ThreadSidebar 
              parentMessage={activeThread} 
              chat={chat} 
              onClose={() => setActiveThread(null)} 
            />
          </>
        )}
      </AnimatePresence>
    </>
  );
}
