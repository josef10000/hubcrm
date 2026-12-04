import type { Chat } from '@/types/chat.types';

export interface ChatWindowProps {
  chatId: string | null;
  chat: Chat | null;
  onOpenChat?:(id:string)=>void;
  onBack?: () => void;
}
