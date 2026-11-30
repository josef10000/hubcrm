import { MessageQuickTemplateMenu } from './MessageQuickTemplateMenu';
import { useMessageVoice } from '../hooks/useMessageVoice';
import { useMessageAttachments } from '../hooks/useMessageAttachments';
import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Smile, X, Loader2, LayoutGrid, Image as ImageIcon, Clock, Mic, MicOff, Trash2, AlertTriangle } from 'lucide-react';
import { parseMentions } from '@/helpers/chatHelpers';
import { filterCommands, findCommand, BotCommand, BotContext } from '@/helpers/botCommands';
import { useCRM } from '@crm';
import { useAuth } from '@auth';
import { ChatMessage } from '@/types/chat.types';
import MentionSuggestions from './MentionSuggestions';
import SlashCommandSuggestions from './SlashCommandSuggestions';


import { toast } from 'sonner';
import EmojiPicker from './EmojiPicker';

import { PollCreatorModal } from './PollCreatorModal';
import { ApprovalCreatorModal } from './ApprovalCreatorModal';
import { BarChart2, CheckCircle2 } from 'lucide-react';
import { ClientSelectorModal } from './ClientSelectorModal';
import { Client } from '@/types';
import { MessageSchedulerModal } from './MessageSchedulerModal';
import { Timestamp } from 'firebase/firestore';
import { GifPickerModal } from './GifPickerModal';
import { useChatStore } from '@/store/useChatStore';
import ManageTemplatesModal from './ManageTemplatesModal';

import type { MessageInputProps } from './messageInputTypes';
export default function MessageInput({ 
  onSend, onTyping, replyTo, onCancelReply, editingMessage, onCancelEdit, onUpdate, members, parentMessageId, chatId, onEdit 
}: MessageInputProps) {
  const drafts = useChatStore(state => state.drafts);
  const setDraft = useChatStore(state => state.setDraft);
  const quickTemplates = useChatStore(state => state.quickTemplates);
  const messages = useChatStore(state => state.messages);

  const [priority, setPriority] = useState<'normal' | 'urgent'>('normal');
  const [showTemplates, setShowTemplates] = useState(false);
  const [isManageTemplatesOpen, setIsManageTemplatesOpen] = useState(false);

  const [isPollModalOpen, setIsPollModalOpen] = useState(false);
  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false);
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [isSchedulerOpen, setIsSchedulerOpen] = useState(false);
  const [isGifModalOpen, setIsGifModalOpen] = useState(false);
  const [scheduledAt, setScheduledAt] = useState<Timestamp | null>(null);
  const [text, setText] = useState('');
  const [showMentions, setShowMentions] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [uploading, setUploading] = useState(false);
  const { teamProfiles, orgRoles, effectiveOrgId, clients } = useCRM();
  const { userProfile } = useAuth();
  const [isEmojiOpen, setIsEmojiOpen] = useState(false);
  const [showSlashCommands, setShowSlashCommands] = useState(false);
  const [slashQuery, setSlashQuery] = useState('');
  const [processingBot, setProcessingBot] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout|null>(null);

  const { analyserRef, isDictating, toggleDictation, isRecording, recordingTime, canvasRef, startRecording, stopRecording, cancelRecording, formatTime } = useMessageVoice({ onSend, members, parentMessageId, chatId, text, setText, setDraft, textareaRef, setUploading });

  const { isDragActive, fileInputRef, handleDrag, handleDrop, handleFileSelect } = useMessageAttachments({ onSend, members, chatId, setUploading });

  // Restaurar rascunho ao trocar de canal
  useEffect(() => {
    if (!editingMessage) {
      if (chatId) {
        setText(drafts[chatId] || '');
      } else {
        setText('');
      }
    }
  }, [chatId]);

  // Focus e carregar texto ao editar ou restaurar rascunho
  useEffect(() => {
    if (editingMessage) {
      setText(editingMessage.text);
      textareaRef.current?.focus();
    } else {
      setText(chatId ? drafts[chatId] || '' : '');
    }
  }, [editingMessage, chatId, drafts]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !uploading) return;

    if (editingMessage) {
      onUpdate(editingMessage.id, text);
      onCancelEdit();
    } else {
      // Lógica de Slash Commands manuais (ex: /pago Joao)
      if (text.startsWith('/')) {
        // Comando /checklist
        if (text.toLowerCase().startsWith('/checklist ')) {
          const itemsText = text.replace(/^\/checklist\s+/i, '');
          const items = itemsText.split(',').map(item => item.trim()).filter(item => item.length > 0);
          if (items.length > 0) {
            const checklistData = items.map(t => ({
              id: crypto.randomUUID(),
              text: t,
              completed: false
            }));
            onSend('', [], [], null, members, 'checklist', undefined, undefined, undefined, parentMessageId, scheduledAt || undefined, priority, checklistData);
            
            if (chatId) {
              setDraft(chatId, '');
            }
            setText('');
            setScheduledAt(null);
            setPriority('normal');
            onTyping(false);
            return;
          }
        }

        const parts = text.trim().split(' ');
        const cmdName = parts[0].toLowerCase();
        const args = parts.slice(1).join(' ');
        const cmd = findCommand(cmdName);
        if (cmd) {
          handleSlashCommand(cmd, args);
          return;
        }
      }

      const mentions = parseMentions(
        text, 
        teamProfiles.map(p => ({ uid: p.uid, displayName: p.displayName, roleId: p.roleId })),
        orgRoles.map(r => ({ id: r.id, name: r.name }))
      );
      onSend(text, mentions, [], replyTo, members, "text", undefined, undefined, undefined, parentMessageId, scheduledAt || undefined, priority);
    }
    
    if (chatId) {
      setDraft(chatId, '');
    }
    setText('');
    setScheduledAt(null);
    setPriority('normal');
    onTyping(false);
    setShowMentions(false);
    setShowSlashCommands(false);
  };

  const handleSlashCommand = async (cmd: BotCommand, args?: string) => {
    if (!effectiveOrgId || !userProfile?.uid) return;
    
    // Se selecionado da lista (sem args) e requer argumentos, apenas preenche o texto para o usuário continuar
    if (cmd.requiresArgs && !args) {
      setText(`${cmd.name} `);
      setShowSlashCommands(false);
      setTimeout(() => textareaRef.current?.focus(), 10);
      return;
    }

    setShowSlashCommands(false);
    setProcessingBot(true);
    if (chatId) {
      setDraft(chatId, '');
    }
    setText('');

    // Envia o comando como mensagem do usuário
    const fullCommand = args ? `${cmd.name} ${args}` : cmd.name;
    onSend(fullCommand, [], [], null, members, 'text', undefined, undefined, undefined, parentMessageId, scheduledAt || undefined);

    const ctx: BotContext = {
      orgId: effectiveOrgId,
      userId: userProfile.uid,
      userName: userProfile.displayName || 'Membro',
      chatId: '', // será preenchido pelo hook
      members,
      teamProfiles,
      clients,
      args
    };

    try {
      const response = await cmd.handler(ctx);
      if (response) {
        // Envia a resposta do bot
        onSend(response, [], [], null, members, 'bot_response', undefined, undefined, undefined, parentMessageId);
      }
    } catch (error) {
      toast.error('Erro ao executar comando do bot.');
    } finally {
      setProcessingBot(false);
    }
  };

  const handleCreatePoll = (question: string, options: string[]) => {
    const pollData = {
      question,
      options: options.map(opt => ({
        id: crypto.randomUUID(),
        text: opt,
        votes: []
      }))
    };

    onSend('', [], [], null, members, 'poll', pollData, undefined, undefined, parentMessageId, scheduledAt || undefined);
  };

  const handleCreateApproval = (question: string, type: 'discount' | 'holiday' | 'expense' | 'other', value?: any) => {
    const approvalData: ChatMessage['approval'] = {
      question,
      type,
      status: 'pending',
      value
    };

    onSend('', [], [], null, members, 'approval', undefined, approvalData, undefined, parentMessageId, scheduledAt || undefined);
  };

  const handleSelectClient = (client: Client) => {
    const clientCardData: ChatMessage['richPreview'] = {
      title: client.name,
      description: client.notes || "Sem observações adicionais.",
      url: `/dashboard`, // No CRM atual, clicamos e abre o modal via estado global ou busca
      status: client.status,
      value: client.planPrice ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(client.planPrice) : 'N/A'
    };

    onSend(`Vinculei a ficha de ${client.name}`, [], [], null, members, 'client_card', undefined, undefined, clientCardData, parentMessageId, scheduledAt || undefined);
    // Nota: O onSend precisa aceitar richPreview ou tratamos internamente no hook. 
    // Vou ajustar o onSend para ser mais flexível se necessário.
    setIsClientModalOpen(false);
  };
  
  const handleSelectGif = (url: string, type: 'sticker') => {
    onSend('', [], [url], null, members, type, undefined, undefined, undefined, parentMessageId, scheduledAt || undefined);
    setIsGifModalOpen(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setText(val);
    if (chatId) {
      setDraft(chatId, val);
    }
    
    // Lógica de Menções
    const cursorPos = e.target.selectionStart;
    const lastAtPos = val.lastIndexOf('@', cursorPos - 1);
    
    if (lastAtPos !== -1) {
      const textAfterAt = val.slice(lastAtPos + 1, cursorPos);
      if (!textAfterAt.includes(' ')) {
        setShowMentions(true);
        setMentionQuery(textAfterAt);
      } else {
        setShowMentions(false);
      }
    } else {
      setShowMentions(false);
    }

    // Lógica de Slash Commands
    if (val.startsWith('/') && !val.includes(' ')) {
      setShowSlashCommands(true);
      setSlashQuery(val);
    } else {
      setShowSlashCommands(false);
    }

    onTyping(true);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      onTyping(false);
    }, 2000);
  };

  const handleMentionSelect = (item: { uid: string; displayName: string }) => {
    const cursorPos = textareaRef.current?.selectionStart || 0;
    const lastAtPos = text.lastIndexOf('@', cursorPos - 1);
    
    const beforeAt = text.slice(0, lastAtPos);
    const afterAt = text.slice(cursorPos);
    const mentionText = `@${item.displayName.replace(/\s/g, '')} `;
    const newVal = beforeAt + mentionText + afterAt;
    
    setText(newVal);
    if (chatId) {
      setDraft(chatId, newVal);
    }
    setShowMentions(false);
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !showMentions) {
      e.preventDefault();
      handleSubmit(e);
    }
    if (e.key === 'Escape') {
      setShowMentions(false);
      setShowSlashCommands(false);
      setIsEmojiOpen(false);
      setShowTemplates(false);
    }
    if (e.key === 'ArrowUp' && !text && !showMentions && !showSlashCommands && !editingMessage) {
      e.preventDefault();
      if (onEdit && userProfile?.uid) {
        const myMsgs = messages.filter(m => m.senderId === userProfile.uid && !m.isDeleted);
        if (myMsgs.length > 0) {
          const lastMsg = myMsgs[myMsgs.length - 1];
          onEdit(lastMsg);
        }
      }
    }
  };

  const handleEmojiSelect = (emoji: string) => {
    const cursorPos = textareaRef.current?.selectionStart || text.length;
    const before = text.slice(0, cursorPos);
    const after = text.slice(cursorPos);
    const newVal = before + emoji + after;
    setText(newVal);
    if (chatId) {
      setDraft(chatId, newVal);
    }
    
    // Devolve o foco ao textarea após 10ms
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 10);
  };

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, []);

  return (
    <div data-chat-composer="true"
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
      className={`hub-chat-composer p-3 sm:p-4 bg-white dark:bg-black/20 border-t border-gray-100 dark:border-white/10 relative transition-all ${
        isDragActive ? 'bg-primary-500/10 border-t-primary-500 scale-[1.01]' : ''
      }`}
    >
      {/* Overlay Visual de Arrastar Arquivo */}
      {isDragActive && (
        <div className="absolute inset-0 bg-primary-500/10 border-2 border-dashed border-primary-500 z-50 flex flex-col items-center justify-center rounded-t-2xl pointer-events-none backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-16 h-16 rounded-full bg-primary-500 text-white flex items-center justify-center shadow-lg shadow-primary-500/20 mb-3">
            <Paperclip size={28} className="animate-bounce" />
          </div>
          <p className="text-sm font-black uppercase tracking-widest text-primary-600 dark:text-primary-400">Solte para enviar arquivo direto para o R2</p>
          <p className="text-[10px] text-gray-500 font-bold mt-1">Imagens, áudios, PDFs, planilhas e mais</p>
        </div>
      )}
      {/* Indicador de Resposta */}
      {replyTo && (
        <div className="absolute bottom-full left-0 right-0 bg-gray-50 dark:bg-white/5 p-3 flex justify-between items-center border-t border-gray-200 dark:border-white/10 animate-in slide-in-from-bottom">
          <div className="flex-1">
            <span className="text-xs font-bold text-primary-500 uppercase block mb-1">Respondendo a {replyTo.senderName}</span>
            <p className="text-sm text-gray-500 break-words line-clamp-1 italic leading-tight">"{replyTo.text}"</p>
          </div>
          <button aria-label="Cancelar resposta" onClick={onCancelReply} className="p-1 hover:bg-gray-200 dark:hover:bg-white/10 rounded-full transition-colors">
            <X size={16} className="text-gray-400" />
          </button>
        </div>
      )}

      {/* Indicador de Edição */}
      {editingMessage && (
        <div className="absolute bottom-full left-0 right-0 bg-amber-50 dark:bg-amber-500/10 p-3 flex justify-between items-center border-t border-amber-200 dark:border-amber-500/20 animate-in slide-in-from-bottom">
          <div className="flex-1">
            <span className="text-xs font-bold text-amber-600 dark:text-amber-500 uppercase block mb-1">Editando mensagem</span>
            <p className="text-sm text-amber-700 dark:text-amber-400 break-words line-clamp-1 italic leading-tight">"{editingMessage.text}"</p>
          </div>
          <button aria-label="Cancelar edição" onClick={onCancelEdit} className="p-1 hover:bg-amber-200 dark:hover:bg-white/10 rounded-full transition-colors">
            <X size={16} className="text-amber-600" />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 max-w-6xl mx-auto w-full">
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.rar"
          onChange={handleFileSelect}
        />
        
        {/* Barra de Ferramentas Superior */}
        <div className="hub-chat-tools flex flex-wrap items-center gap-1">
          <button 
            type="button" 
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="p-2 text-gray-400 hover:text-primary-500 hover:bg-primary-500/10 rounded-lg transition-all disabled:opacity-50"
            title="Anexar arquivo"
          >
            {uploading ? <Loader2 size={18} className="animate-spin text-primary-500" /> : <Paperclip size={18} />}
          </button>

          <button 
            type="button" 
            onClick={() => setIsPollModalOpen(true)}
            className="p-2 text-gray-400 hover:text-primary-500 hover:bg-primary-500/10 rounded-lg transition-all"
            title="Criar Enquete"
          >
            <BarChart2 size={18} />
          </button>

          <button 
            type="button" 
            onClick={() => setIsApprovalModalOpen(true)}
            className="p-2 text-gray-400 hover:text-emerald-500 hover:bg-emerald-500/10 rounded-lg transition-all"
            title="Solicitar Aprovação"
          >
            <CheckCircle2 size={18} />
          </button>

          <button 
            type="button" 
            onClick={() => setIsClientModalOpen(true)}
            className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-500/10 rounded-lg transition-all"
            title="Vincular Cliente CRM"
          >
            <LayoutGrid size={18} />
          </button>

          <button 
            type="button" 
            onClick={() => setIsGifModalOpen(true)}
            className="p-2 text-gray-400 hover:text-amber-500 hover:bg-amber-500/10 rounded-lg transition-all"
            title="GIFs e Stickers"
          >
            <ImageIcon size={18} />
          </button>

          <MessageQuickTemplateMenu showTemplates={showTemplates} setShowTemplates={setShowTemplates} setIsManageTemplatesOpen={setIsManageTemplatesOpen} quickTemplates={quickTemplates} setText={setText} textareaRef={textareaRef}/>

          {/* Seletor de Prioridade (🚨) */}
          <button 
            type="button" 
            onClick={() => setPriority(prev => prev === 'normal' ? 'urgent' : 'normal')}
            className={`p-2 rounded-lg transition-all ${
              priority === 'urgent' 
                ? 'text-red-500 bg-red-500/10 animate-pulse' 
                : 'text-gray-400 hover:text-red-500 hover:bg-red-500/10'
            }`}
            aria-label={priority === 'urgent' ? 'Desativar prioridade urgente' : 'Marcar mensagem como urgente'}
            aria-pressed={priority === 'urgent'}
            title="Prioridade urgente"
          >
            <AlertTriangle size={18} />
          </button>

          {/* Botão de Digitação por Voz (🎤 Ditar) */}
          <button 
            type="button" 
            onClick={toggleDictation}
            disabled={isRecording}
            className={`p-2 rounded-lg transition-all disabled:opacity-30 disabled:cursor-not-allowed ${
              isDictating 
                ? 'text-emerald-500 bg-emerald-500/15 shadow-sm shadow-emerald-500/20 ring-1 ring-emerald-500/30 animate-pulse' 
                : 'text-gray-400 hover:text-emerald-500 hover:bg-emerald-500/10'
            }`}
            aria-label={isDictating ? 'Parar ditado' : 'Ditar por voz'}
            aria-pressed={isDictating}
            title={isDictating ? 'Parar Ditado' : 'Ditar por Voz'}
          >
            {isDictating ? <MicOff size={18} /> : <Mic size={18} />}
          </button>
        </div>

        {/* Área de Texto + Botão de Enviar */}
        <div className="flex items-end gap-2">
          {isRecording ? (
            <div className="flex-1 flex flex-col md:flex-row items-center gap-4 bg-white/70 dark:bg-zinc-950/65 backdrop-blur-2xl border border-white/20 dark:border-white/10 p-4 rounded-[2rem] shadow-2xl shadow-primary-500/5 animate-in fade-in zoom-in-95 duration-300 min-h-[80px]">
              <div className="flex items-center gap-3 shrink-0">
                <div className="relative flex items-center justify-center">
                  <span className="absolute inline-flex h-3.5 w-3.5 rounded-full bg-primary-500 opacity-75 animate-ping" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-primary-500 shadow-md shadow-primary-500/50" />
                </div>
                <span className="text-xs font-semibold text-primary-600 dark:text-primary-400">GRAVAÇÃO ATIVA</span>
                <span className="text-sm font-mono font-black px-3 py-1 bg-primary-500/10 dark:bg-primary-500/20 text-primary-600 dark:text-primary-400 rounded-full border border-primary-500/15 shadow-inner">
                  {formatTime(recordingTime)}
                </span>
              </div>
              
              {/* Waveform em tempo real */}
              <div className="flex-1 h-12 w-full min-w-[120px] bg-gray-50/50 dark:bg-white/5 rounded-2xl border border-gray-100 dark:border-white/5 overflow-hidden p-1.5 flex items-center justify-center relative shadow-inner">
                <canvas 
                  ref={canvasRef} 
                  width={300} 
                  height={40} 
                  className="w-full h-full block relative z-10" 
                />
                
                {/* Fallback animado em CSS se a animação do canvas não rodar */}
                {(!analyserRef.current) && (
                  <div className="absolute inset-0 flex items-center justify-center gap-1 opacity-40">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map((idx) => {
                      const heights = ['h-3', 'h-5', 'h-8', 'h-4', 'h-6', 'h-2', 'h-7', 'h-5', 'h-3', 'h-6', 'h-8', 'h-4', 'h-3', 'h-7', 'h-5', 'h-2'];
                      const delay = `${(idx * 0.08).toFixed(2)}s`;
                      return (
                        <div 
                          key={idx} 
                          className="w-1 bg-primary-500 rounded-full h-3 animate-pulse" 
                          style={{ animationDelay: delay, animationDuration: '0.8s' }} 
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button 
                  type="button" 
                  onClick={cancelRecording}
                  className="px-4 py-2.5 text-gray-500 hover:text-primary-500 hover:bg-primary-500/10 dark:hover:bg-primary-500/20 rounded-2xl transition-all duration-200 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider hover:scale-105 active:scale-95 shadow-sm"
                  title="Cancelar gravação"
                >
                  <Trash2 size={16} />
                  Cancelar
                </button>
                <button 
                  type="button" 
                  onClick={stopRecording}
                  className="px-5 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-2xl shadow-lg shadow-primary-500/20 hover:shadow-primary-500/30 border border-primary-600/10 hover:scale-[1.03] active:scale-95 transition-all duration-200 flex items-center gap-2 text-xs font-black uppercase tracking-wider"
                  title="Enviar gravação"
                >
                  <Send size={14} />
                  Enviar
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 relative">
              {showMentions && (
                <MentionSuggestions 
                  query={mentionQuery} 
                  members={teamProfiles.map(p => ({ uid: p.uid, displayName: p.displayName, photoURL: p.photoURL }))} 
                  roles={orgRoles.map(r => ({ id: r.id, name: r.name }))}
                  onSelect={handleMentionSelect} 
                  onClose={() => setShowMentions(false)} 
                />
              )}
              {showSlashCommands && (
                <SlashCommandSuggestions
                  commands={filterCommands(slashQuery)}
                  onSelect={handleSlashCommand}
                  query={slashQuery}
                />
              )}
              <textarea 
                ref={textareaRef}
                rows={1}
                aria-label="Escreva uma mensagem" placeholder="Escreva uma mensagem..."
                className={`w-full p-3 pr-12 rounded-2xl text-sm focus:outline-none transition-all dark:text-white resize-none max-h-32 custom-scrollbar ${
                  priority === 'urgent'
                    ? 'bg-red-500/5 border-2 border-red-500 focus:border-red-600 shadow-[0_0_12px_rgba(239,68,68,0.2)] animate-pulse'
                    : 'bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 focus:border-primary-500'
                }`}
                value={text}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
              />
              <button 
                type="button" 
                aria-label="Escolher emoji" aria-expanded={isEmojiOpen}
                onClick={() => setIsEmojiOpen(!isEmojiOpen)}
                className="absolute right-3 bottom-3 text-gray-400 hover:text-amber-500 transition-colors"
              >
                <Smile size={20} />
              </button>

              <EmojiPicker 
                isOpen={isEmojiOpen} 
                onSelect={handleEmojiSelect} 
                onClose={() => setIsEmojiOpen(false)} 
              />
            </div>
          )}

          {!isRecording && (
            <div className="flex items-center gap-1">
              <button 
                type="button" 
                onClick={startRecording}
                disabled={uploading}
                className="p-3 text-gray-400 hover:text-red-500 hover:bg-red-500/10 rounded-2xl transition-all h-[46px] w-[46px] flex items-center justify-center shrink-0 disabled:opacity-50"
                title="Gravar Mensagem de Voz"
              >
                <Mic size={20} />
              </button>

              <button 
                type="button" 
                onClick={() => setIsSchedulerOpen(true)}
                className={`p-3 rounded-2xl transition-all h-[46px] w-[46px] flex items-center justify-center shrink-0 ${
                  scheduledAt 
                    ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20' 
                    : 'text-gray-400 hover:text-amber-500 hover:bg-amber-500/10'
                }`}
                title="Agendar Mensagem"
              >
                <Clock size={20} />
              </button>

              <button 
                type="submit"
                aria-label={editingMessage ? "Salvar edição" : "Enviar mensagem"}
                disabled={!text.trim() || uploading}
                className={`p-3 rounded-2xl shadow-lg transition-all h-[46px] w-[46px] flex items-center justify-center shrink-0 ${
                  text.trim() && !uploading
                    ? editingMessage 
                      ? 'bg-amber-500 text-white shadow-amber-500/20 hover:scale-105 active:scale-95'
                      : 'bg-primary-500 text-white shadow-primary-500/20 hover:scale-105 active:scale-95' 
                    : 'bg-gray-100 dark:bg-white/5 text-gray-400 cursor-not-allowed'
                }`}
              >
                {editingMessage ? <CheckCircle2 size={20} /> : <Send size={20} />}
              </button>
            </div>
          )}
        </div>
      </form>

      <PollCreatorModal 
        isOpen={isPollModalOpen}
        onClose={() => setIsPollModalOpen(false)}
        onSelect={handleCreatePoll}
      />

      <ApprovalCreatorModal 
        isOpen={isApprovalModalOpen}
        onClose={() => setIsApprovalModalOpen(false)}
        onSelect={handleCreateApproval}
      />

      <ClientSelectorModal 
        isOpen={isClientModalOpen}
        onClose={() => setIsClientModalOpen(false)}
        onSelect={handleSelectClient}
      />

      <MessageSchedulerModal 
        isOpen={isSchedulerOpen}
        onClose={() => setIsSchedulerOpen(false)}
        onSelect={(timestamp) => {
          if (timestamp && text.trim()) {
            onSend(text, [], [], null, members, "text", undefined, undefined, undefined, parentMessageId, timestamp);
            if (chatId) {
              setDraft(chatId, '');
            }
            setText('');
            setScheduledAt(null);
          } else {
            setScheduledAt(timestamp);
          }
        }}
        currentScheduledAt={scheduledAt}
      />

      <GifPickerModal 
        isOpen={isGifModalOpen}
        onClose={() => setIsGifModalOpen(false)}
        onSelect={handleSelectGif}
      />

      <ManageTemplatesModal 
        isOpen={isManageTemplatesOpen}
        onClose={() => setIsManageTemplatesOpen(false)}
      />
    </div>
  );
}
