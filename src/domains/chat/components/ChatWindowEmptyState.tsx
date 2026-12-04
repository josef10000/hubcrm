import { MessageSquare } from 'lucide-react';

export function ChatWindowEmptyState() {
  return (
    <div className="hub-chat-welcome flex-1 min-w-0 flex flex-col items-center justify-center p-8 text-center bg-gray-50/50 dark:bg-black/20">
      <MessageSquare size={36} className="text-primary-500 mb-5" aria-hidden="true" />
      <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-3">Hub Chat</h2>
      <p className="text-sm text-gray-600 dark:text-gray-300 max-w-sm leading-relaxed">Escolha uma conversa para retomar suas ideias, compartilhar arquivos ou falar diretamente com um agente.</p>
      <p className="text-xs text-gray-500 dark:text-gray-400 max-w-sm mt-4">As respostas automáticas dos agentes dependem da conexão ao runtime.</p>
    </div>
  );
}
