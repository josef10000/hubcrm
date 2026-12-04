import React, { useEffect, useRef, useState } from 'react';
import type { Timestamp } from 'firebase/firestore';
import { toast } from 'sonner';
import { parseMentions } from '@/helpers/chatHelpers';
import { filterCommands, findCommand, type BotCommand, type BotContext } from '@/helpers/botCommands';
import { useCRM } from '@crm';
import { useAuth } from '@auth';
import type { ChatMessage } from '@/types/chat.types';
import type { Client } from '@/types';
import { useChatStore } from '@/store/useChatStore';
import { useMessageVoice } from './useMessageVoice';
import { useMessageAttachments } from './useMessageAttachments';
import type { MessageInputProps } from '../components/messageInputTypes';

export function useMessageInputController({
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

  const { pendingVoice,setPendingVoice,analyserRef, isDictating, toggleDictation, isRecording, recordingTime, canvasRef, startRecording, stopRecording, cancelRecording, formatTime } = useMessageVoice({ onSend, members, parentMessageId, chatId, text, setText, setDraft, textareaRef, setUploading });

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

  const handleMentionSelect = (item: { uid: string; displayName: string; token?:string }) => {
    const cursorPos = textareaRef.current?.selectionStart || 0;
    const lastAtPos = text.lastIndexOf('@', cursorPos - 1);

    const beforeAt = text.slice(0, lastAtPos);
    const afterAt = text.slice(cursorPos);
    const mentionText = (item.token ?? `@${item.displayName.replace(/\s/g, '')}`)+' ';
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

  return {
    drafts,
    setDraft,
    quickTemplates,
    messages,
    priority,
    setPriority,
    showTemplates,
    setShowTemplates,
    isManageTemplatesOpen,
    setIsManageTemplatesOpen,
    isPollModalOpen,
    setIsPollModalOpen,
    isApprovalModalOpen,
    setIsApprovalModalOpen,
    isClientModalOpen,
    setIsClientModalOpen,
    isSchedulerOpen,
    setIsSchedulerOpen,
    isGifModalOpen,
    setIsGifModalOpen,
    scheduledAt,
    setScheduledAt,
    text,
    setText,
    showMentions,
    setShowMentions,
    mentionQuery,
    setMentionQuery,
    uploading,
    setUploading,
    teamProfiles,
    orgRoles,
    effectiveOrgId,
    clients,
    userProfile,
    isEmojiOpen,
    setIsEmojiOpen,
    showSlashCommands,
    setShowSlashCommands,
    slashQuery,
    setSlashQuery,
    processingBot,
    setProcessingBot,
    textareaRef,
    typingTimeoutRef,
    pendingVoice,setPendingVoice,analyserRef,
    isDictating,
    toggleDictation,
    isRecording,
    recordingTime,
    canvasRef,
    startRecording,
    stopRecording,
    cancelRecording,
    formatTime,
    isDragActive,
    fileInputRef,
    handleDrag,
    handleDrop,
    handleFileSelect,
    handleSubmit,
    handleSlashCommand,
    handleCreatePoll,
    handleCreateApproval,
    handleSelectClient,
    handleSelectGif,
    handleChange,
    handleMentionSelect,
    handleKeyDown,
    handleEmojiSelect,
    onSend,
    onTyping,
    replyTo,
    onCancelReply,
    editingMessage,
    onCancelEdit,
    onUpdate,
    members,
    parentMessageId,
    chatId,
    onEdit
  };
}
