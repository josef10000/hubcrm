import type { ChatMessage } from '@/types/chat.types';

export const normalizeSearch = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

export function matchesMessage(message: ChatMessage, term: string) {
  if (message.isDeleted) return false;
  const searchable = normalizeSearch([
    message.text, message.senderName, message.transcription, message.poll?.question,
    message.approval?.question, message.richPreview?.title, message.replyTo?.text,
    ...(message.checklist ?? []).map(item => item.text),
  ].join(' '));
  return normalizeSearch(term).split(/\s+/).every(word => searchable.includes(word));
}
