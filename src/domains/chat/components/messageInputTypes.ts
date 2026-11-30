import type { ChatMessage } from '@/types/chat.types';
import type { Timestamp } from 'firebase/firestore';
export interface MessageInputProps {
  onSend: (
    text: string, 
    mentions: string[], 
    attachments: string[], 
    replyTo: ChatMessage['replyTo'] | null, 
    members: string[], 
    type: "text" | "poll" | "approval" | "rich_link" | "client_card" | "sticker" | "bot_response" | "checklist", 
    poll?: ChatMessage['poll'],
    approval?: ChatMessage['approval'],
    richPreview?: ChatMessage['richPreview'],
    parentMessageId?: string,
    scheduledAt?: Timestamp,
    priority?: ChatMessage['priority'],
    checklist?: ChatMessage['checklist'],
    transcription?: string
  ) => void;
  onTyping: (isTyping: boolean) => void;
  replyTo: ChatMessage['replyTo'] | null;
  onCancelReply: () => void;
  editingMessage: ChatMessage | null;
  onCancelEdit: () => void;
  onUpdate: (messageId: string, text: string) => void;
  members: string[];
  parentMessageId?: string; // Para enviar mensagens em Threads
  chatId?: string | null;
  onEdit?: (message: ChatMessage) => void;
}

