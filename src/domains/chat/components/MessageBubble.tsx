import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import {OfficeAvatar} from '../workspace/OfficeAvatar';
import { MessageTypedContent } from '../message-content/MessageTypedContent';
import { MessageAttachments } from '../message-content/MessageAttachments';
import { AudioPlayer } from '../message-content/AudioPlayer';

import { User, Check, CheckCheck, Trash2, Reply, Smile, Bookmark, Pin, LifeBuoy, MessageSquareText, ExternalLink, Hash, ChevronRight, Clock, Bell, Bot, Send, CheckSquare } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '@/types/chat.types';
import { useAuth } from '@auth';
import { useDialog } from '@auth';
import { useCRM } from '@crm';
import { formatChatDateTime } from '@/helpers/chatHelpers';
import { ReminderModal } from './ReminderModal';
import MarkdownText from './MarkdownText';
import { ChecklistMessage } from './ChecklistMessage';
import { LinkPreviewCard } from './LinkPreviewCard';
import { useChatStore } from '@/store/useChatStore';

import confetti from 'canvas-confetti';

interface MessageBubbleProps {
  deliveryAgentId?: string;
  deliveryChatId?: string;
  message: ChatMessage;
  isRead?: boolean;
  isPinned?: boolean;
  isBookmarked?: boolean;
  onDelete?: (id: string) => Promise<boolean>;
  onEdit?: (message: ChatMessage) => void;
  onReply?: (message: ChatMessage) => void;
  onReact?: (id: string, emoji: string) => void;
  onVote?: (messageId: string, optionId: string) => void;
  onBookmark?: (message: ChatMessage) => void;
  onPin?: (id: string) => void;
  onUnpin?: (id: string) => void;
  onCreateTicket?: (text: string) => void;
  onApprove?: (id: string, status: 'approved' | 'rejected') => void;
  onImageClick?: (url: string) => void;
  onThreadOpen?: (message: ChatMessage) => void;
  onSetReminder?: (message: ChatMessage, date: Date) => void;
  onForward?: (message: ChatMessage) => void;
  onConvertToTask?: (message: ChatMessage) => void;
  readByUsers?: { uid: string; displayName: string; photoURL?: string }[];
}

const COMMON_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🔥'];

export default function MessageBubble({ 
  deliveryAgentId, deliveryChatId, message, isRead, isPinned, isBookmarked, onDelete, onEdit, onReply, onReact, onVote,
  onBookmark, onPin, onUnpin, onCreateTicket, onApprove, onImageClick, onThreadOpen, onSetReminder,
  onForward, onConvertToTask, readByUsers
}: MessageBubbleProps) {
  const { userProfile } = useAuth();
  const { teamProfiles, effectiveOrgId } = useCRM();
  const { confirm } = useDialog();
  const navigate = useNavigate();
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showReadBy, setShowReadBy] = useState(false);
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);
  const emojiMenuRef = useRef<HTMLDivElement>(null);
  const readByMenuRef = useRef<HTMLDivElement>(null);
  useOutsideDismiss(showEmojiPicker, () => setShowEmojiPicker(false), emojiMenuRef);
  useOutsideDismiss(showReadBy, () => setShowReadBy(false), readByMenuRef);

  const isSelectionMode = useChatStore(state => state.isSelectionMode);
  const selectedMessageIds = useChatStore(state => state.selectedMessageIds);
  const toggleSelectMessage = useChatStore(state => state.toggleSelectMessage);
  const setSelectionMode = useChatStore(state => state.setSelectionMode);
  const activeChatId = useChatStore(state => state.activeChatId);

  const isMine = message.senderId === userProfile?.uid;
  const isDeleted = message.isDeleted;
  const isBot = message.isBot || message.type === 'bot_response';
  const isSelected = selectedMessageIds.includes(message.id);
  const isUrgent = message.priority === 'urgent';
  const isNotice = !isDeleted && message.text?.trim().startsWith('[AVISO]');
  
  // Se a mensagem for agendada E estiver deletada, não mostrar nada (sumir completamente)
  if (isDeleted && message.status === 'scheduled') return null;

  const isMentioned = message.mentions?.includes(userProfile?.uid || '') || message.mentionAll;

  const handleMessageClick = (e: React.MouseEvent) => {
    if (isSelectionMode && !isDeleted) {
      e.preventDefault();
      e.stopPropagation();
      toggleSelectMessage(message.id);
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = await confirm({
      title: 'Apagar Mensagem',
      message: 'Deseja apagar esta mensagem permanentemente?',
      confirmText: 'Sim, apagar',
      variant: 'danger'
    });
    if (ok) {
      await onDelete?.(message.id);
    }
  };

  const handleReact = (emoji: string) => {
    try {
      const scalar = 2.5;
      const emojiShape = confetti.shapeFromText({ text: emoji, scalar });
      confetti({
        shapes: [emojiShape],
        scalar,
        particleCount: 20,
        spread: 50,
        origin: { y: 0.8 }
      });
    } catch (e) {
      try {
        confetti({
          particleCount: 30,
          spread: 60,
          origin: { y: 0.8 }
        });
      } catch (err) {}
    }

    onReact?.(message.id, emoji);
    setShowEmojiPicker(false);
  };

  return (
    <div 
      id={`msg-${message.id}`}
      onClick={handleMessageClick}
      className={`flex flex-col mb-4 ${isMine ? 'items-end' : 'items-start'} group animate-in fade-in slide-in-from-bottom-2 duration-300 scroll-mt-12 transition-all duration-300 ${
        isSelectionMode ? 'cursor-pointer select-none hover:bg-zinc-50/10 dark:hover:bg-zinc-950/10 px-2 rounded-2xl py-1' : ''
      }`}
      onDoubleClick={() => {
        if (!isDeleted) {
          if (!isSelectionMode) {
            setSelectionMode(true);
          }
          toggleSelectMessage(message.id);
        }
      }}
    >
      {/* Nome do Remetente (Apenas Grupos/Outros) */}
      {!isMine && !isDeleted && (
        <span className="text-[13px] font-semibold text-gray-500 mb-1 ml-11 tracking-tight flex items-center gap-2 flex-wrap">
          {isBot ? (
            <>
              <span className="text-violet-500 font-black">HubBot</span>
              <span className="text-[8px] font-black uppercase tracking-widest bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white px-2 py-0.5 rounded-full shadow-sm">BOT</span>
            </>
          ) : (
            <span>{message.senderName}</span>
          )}
        </span>
      )}

      <div className={`flex items-end gap-2 max-w-[85%] ${isMine ? 'flex-row-reverse' : ''}`}>
        {isSelectionMode && !isDeleted && (
          <div className="flex items-center justify-center shrink-0 px-1.5 self-center select-none">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => toggleSelectMessage(message.id)}
              className="w-4 h-4 text-violet-600 border-zinc-300 dark:border-zinc-700 rounded focus:ring-violet-500 bg-white dark:bg-zinc-950 cursor-pointer transition-all duration-200"
            />
          </div>
        )}
        {/* Avatar */}
        {!isMine && (
          <div 
            className={`w-8 h-8 rounded-xl border overflow-hidden flex items-center justify-center shrink-0 shadow-sm mb-1 transition-transform ${
              isBot 
                ? 'bg-gradient-to-br from-violet-500 to-fuchsia-500 border-violet-500/30 shadow-violet-500/20 shadow-lg' 
                : 'bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 cursor-pointer hover:scale-105'
            }`}
          >
            {deliveryAgentId ? <OfficeAvatar id={deliveryAgentId}/> : isBot ? (
              <Bot size={14} className="text-white" />
            ) : message.senderPhotoURL ? (
              <img src={message.senderPhotoURL} alt="" />
            ) : (
              <User size={14} className="text-gray-400" />
            )}
          </div>
        )}

        <div className="flex flex-col flex-1 relative group/bubble">
          {/* Timestamp no Topo (Teams Style) */}
          {!isDeleted && (
            <div className={`mb-1 text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-tighter ${isMine ? 'text-right pr-4' : 'pl-4'}`}>
              {message.createdAt && (message.createdAt as any).toDate ? formatChatDateTime((message.createdAt as any).toDate()) : 'Enviando...'}
            </div>
          )}

          {/* Menu de Ações Flutuante */}
          {!isDeleted && !isSelectionMode && (
            <div className={`absolute -top-8 flex items-center gap-1 opacity-0 group-hover/bubble:opacity-100 transition-all z-20 ${isMine ? 'right-0' : 'left-0'}`}>
              <div className="flex bg-white dark:bg-zinc-900 shadow-xl border border-gray-100 dark:border-white/10 rounded-full py-1 px-2 gap-1 items-center">
                {/* Botão de Responder */}
                <button 
                  onClick={() => onReply?.(message)}
                  className="p-1.5 text-gray-400 hover:text-primary-500 hover:bg-primary-500/10 rounded-full transition-colors"
                  title="Responder"
                >
                  <Reply size={14} />
                </button>

                {/* Botão de Reação Rápida (Emoji) */}
                <div ref={emojiMenuRef} className="relative">
                  <button 
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    className="p-1.5 text-gray-400 hover:text-amber-500 hover:bg-amber-500/10 rounded-full transition-colors"
                    title="Reagir"
                  >
                    <Smile size={14} />
                  </button>
                  
                  {showEmojiPicker && (
                    <div className="absolute bottom-full mb-2 left-0 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-white/10 rounded-full shadow-2xl p-1 flex items-center gap-1 animate-in zoom-in-95 duration-200">
                      {COMMON_EMOJIS.map(emoji => (
                        <button 
                          key={emoji}
                          onClick={() => handleReact(emoji)}
                          className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-white/5 rounded-full transition-colors text-lg"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button 
                  onClick={() => onBookmark?.(message)}
                  className={`p-1.5 rounded-full transition-colors ${isBookmarked ? 'text-blue-500 bg-blue-500/10' : 'text-gray-400 hover:text-blue-500 hover:bg-blue-500/10'}`}
                  title={isBookmarked ? "Remover dos Favoritos" : "Salvar nos Favoritos"}
                >
                  <Bookmark size={14} className={isBookmarked ? 'fill-current' : ''} />
                </button>

                <button 
                  onClick={() => isPinned ? onUnpin?.(message.id) : onPin?.(message.id)}
                  className={`p-1.5 rounded-full transition-colors ${isPinned ? 'text-amber-500 bg-amber-500/10' : 'text-gray-400 hover:text-amber-500 hover:bg-amber-500/10'}`}
                  title={isPinned ? "Desafixar" : "Fixar no Topo"}
                >
                  <Pin size={14} className={isPinned ? 'fill-current' : ''} />
                </button>


                <button 
                  onClick={() => onCreateTicket?.(message.text)}
                  className="p-1.5 text-gray-400 hover:text-purple-500 hover:bg-purple-500/10 rounded-full transition-colors"
                  title="Abrir Ticket Suporte"
                >
                  <LifeBuoy size={14} />
                </button>

                <button 
                  onClick={() => setIsReminderModalOpen(true)}
                  className="p-1.5 text-gray-400 hover:text-amber-500 hover:bg-amber-500/10 rounded-full transition-colors"
                  title="Lembrar-me"
                >
                  <Bell size={14} />
                </button>

                <button 
                  onClick={() => onForward?.(message)}
                  className="p-1.5 text-gray-400 hover:text-primary-500 hover:bg-primary-500/10 rounded-full transition-colors"
                  title="Encaminhar"
                >
                  <Send size={14} className="-rotate-45" />
                </button>

                {isMine && (
                  <>
                    <button 
                      onClick={() => onEdit?.(message)}
                      className="p-1.5 text-gray-400 hover:text-amber-500 hover:bg-amber-500/10 rounded-full transition-colors"
                      title="Editar"
                    >
                      <Check size={14} className="scale-75" />
                    </button>
                    <button 
                      onClick={handleDelete}
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-500/10 rounded-full transition-colors"
                      title="Apagar"
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                )}

                <button 
                  onClick={() => onThreadOpen?.(message)}
                  className="p-1.5 text-gray-400 hover:text-emerald-500 hover:bg-emerald-500/10 rounded-full transition-colors"
                  title="Responder em Tópico (Thread)"
                >
                  <MessageSquareText size={14} />
                </button>

                {deliveryAgentId && deliveryChatId && <button type="button" title="Vincular entrega para revisão" aria-label="Vincular entrega para revisão" onClick={()=>navigate('/operation-desk?'+new URLSearchParams({agent:deliveryAgentId,chat:deliveryChatId,message:message.id}))}><CheckSquare size={16}/></button>}
                <button 
                  onClick={() => onConvertToTask?.(message)}
                  className="p-1.5 text-gray-400 hover:text-teal-500 hover:bg-teal-500/10 rounded-full transition-colors"
                  title="Converter em Tarefa Rápida"
                >
                  <CheckSquare size={14} />
                </button>
              </div>
            </div>
          )}

          {/* Citação de Resposta (Reply) */}
          {message.replyTo && !isDeleted && (
            <div className={`p-4 rounded-t-2xl border-l-4 bg-gray-100 dark:bg-black/20 border-gray-300 dark:border-white/20 mb-[-12px] pb-6 ${isMine ? 'text-right rounded-tr-none mr-1' : 'text-left rounded-tl-none ml-1'}`}>
              <span className="font-bold block mb-1 opacity-60 text-xs">{message.replyTo.senderName}</span>
              <span className="italic whitespace-pre-wrap break-words line-clamp-2 block text-sm leading-tight">"{message.replyTo.text}"</span>
            </div>
          )}

          {/* Conteúdo da Mensagem */}
          <div className={`p-4 rounded-[1.8rem] shadow-sm relative overflow-visible transition-all ${
            isDeleted 
              ? 'bg-gray-50 dark:bg-white/5 border border-dashed border-gray-200 dark:border-white/10 italic text-gray-400 dark:text-gray-500' 
              : isSelected
                ? 'bg-violet-50/60 dark:bg-violet-950/20 border-2 border-violet-500 shadow-[0_0_12px_rgba(139,92,246,0.15)] text-zinc-900 dark:text-zinc-100'
              : isNotice
                ? 'bg-amber-500/10 dark:bg-amber-500/5 text-amber-900 dark:text-amber-100 border-2 border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.4)] ring-1 ring-amber-500/50 rounded-tl-none animate-pulse'
              : isUrgent
                ? 'bg-red-50 dark:bg-red-950/15 text-red-900 dark:text-red-100 border-2 border-red-500 shadow-[0_0_12px_rgba(239,68,68,0.25)] animate-pulse'
              : isBot
                ? 'bg-gradient-to-br from-violet-500/10 to-fuchsia-500/10 dark:from-violet-500/5 dark:to-fuchsia-500/5 text-gray-800 dark:text-gray-100 border border-violet-500/20 rounded-tl-none'
              : message.type === 'sticker'
                ? 'bg-transparent shadow-none border-none !p-0'
                : message.status === 'scheduled'
                  ? 'bg-amber-500/5 dark:bg-amber-500/10 text-gray-800 dark:text-amber-100 border border-dashed border-amber-500/30'
                  : isMine 
                    ? 'bg-black dark:bg-zinc-950 text-white rounded-tr-none ring-1 ring-white/10' 
                    : 'bg-primary-500/10 dark:bg-primary-500/5 text-gray-800 dark:text-gray-100 border border-primary-500/20 rounded-tl-none'
          }`}>
            {isMentioned && !isMine && (
              <div className="absolute top-0 right-0 -mt-1 -mr-1 w-2 h-2 bg-primary-500 rounded-full ring-2 ring-white dark:ring-black/20" />
            )}
            {isDeleted ? (
              <div className="flex items-center gap-2 py-1">
                <Trash2 size={12} className="opacity-40" />
                <span className="text-xs">Mensagem apagada</span>
              </div>
            ) : (
              <>
                {isNotice && (
                  <div className="flex items-center gap-1.5 mb-2.5 text-[9px] font-black bg-gradient-to-r from-amber-500 to-orange-600 text-white px-2.5 py-1 rounded-full w-fit shadow-md shadow-amber-500/30 tracking-widest uppercase animate-pulse">
                    <span>📢 COMUNICADO IMPORTANTE</span>
                  </div>
                )}
                {isUrgent && (
                  <div className="flex items-center gap-1.5 mb-2.5 text-[9px] font-black bg-red-500 text-white px-2.5 py-1 rounded-full w-fit shadow-md shadow-red-500/30 tracking-widest uppercase animate-bounce">
                    <span>🚨 Urgente</span>
                  </div>
                )}
                {message.forwardedFrom && (
                  <div className={`flex items-center gap-1.5 mb-2 text-[10px] font-black uppercase tracking-widest ${isMine ? 'text-white/60' : 'text-primary-500'}`}>
                    <Reply size={10} className="transform scale-x-[-1]" />
                    <span>Encaminhada de {message.forwardedFrom}</span>
                  </div>
                )}
                <MessageTypedContent message={message} userProfile={userProfile} isMine={isMine} onVote={onVote} onApprove={onApprove} onImageClick={onImageClick} activeChatId={activeChatId} effectiveOrgId={effectiveOrgId}/>

                {/* Indicador de Thread (Tópico) */}
                {message.threadReplyCount && message.threadReplyCount > 0 && (
                  <button 
                    onClick={() => onThreadOpen?.(message)}
                    className={`mt-3 flex items-center gap-2 py-1.5 px-3 rounded-xl border transition-all w-fit group/thread ${
                      isMine 
                        ? 'bg-white/10 border-white/20 hover:bg-white/20 text-white' 
                        : 'bg-primary-500/10 border-primary-500/20 hover:bg-primary-500/20 text-primary-600 dark:text-primary-400'
                    }`}
                  >
                    <MessageSquareText size={12} className="group-hover/thread:scale-110 transition-transform" />
                    <span className="text-[10px] font-black uppercase tracking-widest">
                      {message.threadReplyCount} {message.threadReplyCount === 1 ? 'Resposta' : 'Respostas'}
                    </span>
                    <ChevronRight size={12} className="opacity-40" />
                  </button>
                )}
                
                {/* Card de Cliente Vinculado */}
                {message.type === 'client_card' && message.richPreview && (
                  <div className="my-2 min-w-[280px] bg-white dark:bg-black/40 rounded-[2rem] border border-primary-500/30 overflow-hidden shadow-2xl shadow-primary-500/10">
                    <div className="bg-primary-500/10 p-4 border-b border-primary-500/10 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-primary-500 flex items-center justify-center text-white shadow-lg shadow-primary-500/20">
                          <Hash size={16} />
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-primary-600">Ficha do Cliente</span>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/50 dark:bg-black/20 border border-primary-500/20 text-primary-500">
                        {message.richPreview.status}
                      </span>
                    </div>
                    <div className="p-5">
                      <h4 className="text-xl font-black tracking-tight text-gray-900 dark:text-white mb-1">
                        {message.richPreview.title}
                      </h4>
                      <p className="text-xs text-gray-500 mb-4 line-clamp-2">
                        {message.richPreview.description}
                      </p>
                      
                      <div className="grid grid-cols-2 gap-3 mb-5">
                        <div className="p-3 bg-gray-50 dark:bg-white/5 rounded-2xl border border-gray-100 dark:border-white/5">
                          <span className="text-[9px] font-bold text-gray-400 uppercase block mb-1">Nichos</span>
                          <span className="text-xs font-bold text-gray-700 dark:text-gray-300">Digital / Tech</span>
                        </div>
                        <div className="p-3 bg-gray-50 dark:bg-white/5 rounded-2xl border border-gray-100 dark:border-white/5">
                          <span className="text-[9px] font-bold text-gray-400 uppercase block mb-1">Valor Mensal</span>
                          <span className="text-xs font-black text-primary-500">{message.richPreview.value}</span>
                        </div>
                      </div>

                      <button 
                        onClick={() => navigate(message.richPreview!.url)}
                        className="w-full py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-lg shadow-primary-500/20 flex items-center justify-center gap-2"
                      >
                        Abrir no CRM
                        <ExternalLink size={14} />
                      </button>
                    </div>
                  </div>
                )}
                
                {message.isEdited && (
                  <span className="text-[10px] italic opacity-50 block mt-1">(editado)</span>
                )}

                {/* Badge de Agendamento */}
                {message.status === 'scheduled' && message.scheduledAt && (
                  <div className="mt-3 py-1.5 px-3 rounded-full bg-amber-500/20 border border-amber-500/30 flex items-center gap-2 w-fit">
                    <Clock size={12} className="text-amber-600 dark:text-amber-400" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-400">
                      Agendado para {formatChatDateTime(message.scheduledAt.toDate())}
                    </span>
                  </div>
                )}

                 {/* Anexos Multimídia (Apenas se não for sticker) */}
                 {message.type !== 'sticker' && message.attachments && message.attachments.length > 0 && <MessageAttachments message={message} isMine={isMine} onImageClick={onImageClick}/>}
              </>
            )}

            {/* Status (Checkmarks) */}
            {isMine && !isDeleted && (
              <div className={`flex items-center justify-end mt-1`}>
                <div ref={readByMenuRef} className="relative">
                  <button 
                    onClick={() => readByUsers && readByUsers.length > 0 && setShowReadBy(!showReadBy)}
                    className="hover:scale-110 transition-transform flex items-center"
                    title={readByUsers && readByUsers.length > 0 ? `${readByUsers.length} visualizações` : "Enviada"}
                  >
                    {message.createdAt ? (
                      isRead || (readByUsers && readByUsers.length > 0) ? <CheckCheck size={14} className="text-emerald-400" /> : <Check size={14} className="text-white/40" />
                    ) : (
                      <div className="w-2.5 h-2.5 border border-white/40 border-t-transparent rounded-full animate-spin" />
                    )}
                  </button>
                  
                  {showReadBy && readByUsers && readByUsers.length > 0 && (
                    <div className="absolute bottom-full right-0 mb-2 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-white/10 rounded-2xl shadow-2xl p-3 min-w-[200px] z-[100] animate-in zoom-in-95 overflow-hidden">
                      <p className="text-[10px] font-black uppercase text-gray-400 mb-3 px-1 tracking-widest">Visualizado por</p>
                      <div className="flex flex-col gap-2 max-h-56 overflow-y-auto custom-scrollbar">
                        {readByUsers.map(reader => {
                          return (
                            <div key={reader.uid} className="flex items-center gap-3 p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/5 transition-colors group/reader">
                               <div className="w-8 h-8 rounded-lg bg-primary-500/10 flex items-center justify-center overflow-hidden border border-primary-500/20 shrink-0">
                                 {reader.photoURL ? (
                                   <img src={reader.photoURL} alt="" className="w-full h-full object-cover" />
                                 ) : (
                                   <User size={14} className="text-primary-500" />
                                 )}
                               </div>
                               <div className="flex flex-col min-w-0">
                                 <span className="text-[12px] font-bold truncate text-gray-800 dark:text-gray-100">
                                   {reader.displayName}
                                 </span>
                                 <span className="text-[9px] text-primary-500 font-bold uppercase tracking-tighter opacity-60">Lido</span>
                               </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Reações */}
            {message.reactions && Object.keys(message.reactions).length > 0 && !isDeleted && (
              <div className={`absolute -bottom-3 flex flex-wrap gap-1 ${isMine ? 'right-2' : 'left-2'} z-10`}>
                {(Object.entries(message.reactions) as [string, string[]][]).map(([emoji, uids]) => {
                  if (!uids || uids.length === 0) return null;
                  const hasReacted = uids.includes(userProfile?.uid || '');
                  return (
                    <button
                      key={emoji}
                      onClick={() => handleReact(emoji)}
                      className={`flex items-center gap-1 px-1.5 h-7 rounded-full text-sm font-bold border transition-all ${
                        hasReacted 
                          ? 'bg-primary-500/10 border-primary-500/50 text-primary-600' 
                          : 'bg-white dark:bg-zinc-900 border-gray-100 dark:border-white/10 text-gray-500 hover:border-gray-300'
                      }`}
                      title={uids.length > 1 ? `${uids.length} pessoas reagiram` : `${uids.length} pessoa reagiu`}
                    >
                      <span>{emoji}</span>
                      {uids.length > 1 && <span>{uids.length}</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          
        </div>
      </div>

      <ReminderModal 
        isOpen={isReminderModalOpen}
        onClose={() => setIsReminderModalOpen(false)}
        onConfirm={(date) => onSetReminder?.(message, date)}
        messageText={message.text}
      />
    </div>
  );
}
