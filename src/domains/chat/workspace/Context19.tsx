import { useContext, useRef, useState } from 'react';
import { useChatStore } from '@/store/useChatStore';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import {
  MoreVertical,
  X,
  GitBranch,
  Settings,
  ExternalLink,
  Download,
  File,
  Maximize,
  Minimize,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AgentsContext, OfficeAvatar } from './OfficeAvatar';
import { conversationTree } from './branches19';
import { dismissDialogBackdrop } from '@/shared/utils/dialogBackdrop';
import type { Chat } from '@/types/chat.types';
import type { useChatWindowController } from '../hooks/useChatWindowController';

type Props = {
  chat: Chat;
  controller: ReturnType<typeof useChatWindowController>;
  onExportConversation: () => void;
  openChat?: (id: string) => void;
};
export function Context19({ chat, controller, onExportConversation, openChat }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const agents = useContext(AgentsContext);
  const masked = useHubPrivacy();
  const { isOwner } = useOrgQueryScope();
  const chats = useChatStore((state) => state.chats);
  const [shown, set] = useState(false);
  const [filter, search] = useState('');
  const agent = agents.find((a) => a.id === chat.agentId);
  const messages = shown ? controller.messages.filter((m) => m.status !== 'scheduled' && !m.isDeleted) : [];
  const usage = [...messages]
    .reverse()
    .find((m) => m.isBot && m.senderId === 'agent:' + chat.agentId && m.tokenUsage)?.tokenUsage;
  const files = messages.filter(
    (m) =>
      m.attachments?.length &&
      [m.senderName, m.text].join(' ').toLowerCase().includes(filter.trim().toLowerCase()),
  );
  const branches = shown ? conversationTree(chat, chats) : [];
  const close = () => ref.current?.close();
  const action =
    'flex gap-2 items-center py-2 px-2 hover:bg-primary-500/10 hover:text-primary-400 rounded-xl text-left';
  const dispatch = controller.agentDispatch;
  const url = '/chat?standalone=true&chatId=' + encodeURIComponent(chat.id);
  const immersive = new URLSearchParams(window.location.search).has('chatFocus');
  const [focus, toggle] = useState(immersive);
  return (
    <>
      <button
        type="button"
        className="text-text-muted hover:text-primary-400"
        title={focus ? 'Sair da conversa imersiva' : 'Conversa imersiva'}
        aria-pressed={focus}
        data-chat-focus={focus}
        onClick={() => toggle(!focus)}
      >
        {focus ? <Minimize /> : <Maximize />}
      </button>
      <button
        type="button"
        className="text-text-muted hover:text-primary-400"
        aria-label="Mais opções da conversa"
        aria-expanded={shown}
        onClick={() => {
          search('');
          set(true);
          ref.current?.showModal();
        }}
      >
        <MoreVertical />
      </button>
      <dialog
        ref={ref}
        aria-label="Contexto da conversa"
        className="hub-panel ml-auto mr-0 my-0 w-[min(26rem,100vw)] max-w-full h-dvh max-h-dvh overflow-auto overscroll-contain p-5 text-sm text-text-main backdrop:bg-black/40"
        onClose={() => set(false)}
        onClick={(e) => dismissDialogBackdrop(e, close)}
      >
        {shown && (
          <>
            <header className="flex gap-3 items-center mb-4">
              {chat.agentId && !masked && (
                <span className="size-12 rounded-2xl bg-primary-500/10 overflow-hidden shrink-0">
                  <OfficeAvatar id={chat.agentId} />
                </span>
              )}
              <div className="min-w-0 grow">
                <h3 className="font-semibold text-lg break-words">
                  {masked ? 'Conversa' : controller.displayName}
                </h3>
                <p className="text-xs text-text-muted">
                  {!masked && (agent?.role || chat.agentRole || 'Contexto da conversa')}
                </p>
              </div>
              <button type="button" className="p-3" onClick={close} aria-label="Fechar contexto">
                <X size={18} />
              </button>
            </header>
            <div className="grid gap-1">
              {['group', 'channel'].includes(chat.type) && (
                <button
                  className={action}
                  onClick={() => {
                    close();
                    controller.setIsSettingsOpen(true);
                  }}
                >
                  <Settings size={17} />
                  Dados do grupo
                </button>
              )}
              <a href={url} target="_blank" rel="noopener noreferrer" className={action}>
                <ExternalLink size={17} />
                Abrir conversa em nova aba
              </a>
              {!masked && (
                <button
                  type="button"
                  className={action}
                  onClick={() => {
                    close();
                    onExportConversation();
                  }}
                >
                  <Download size={17} />
                  Exportar conversa (.txt)
                </button>
              )}
            </div>
            {!masked && (
              <>
                {chat.agentId && (
                  <section className="border-t border-text-muted/15 py-4 mt-3 grid gap-2">
                    <h4 className="font-semibold">Contexto do agente</h4>
                    <p className="text-text-muted">
                      {messages.length} mensagens carregadas neste dispositivo. O pedido usa a mensagem enviada
                      ou a transcrição.
                    </p>
                    <p role="status">
                      {dispatch.busy
                        ? 'Encaminhando pedido…'
                        : dispatch.notice || 'Sem confirmação de execução nesta sessão.'}
                    </p>
                    <p className="text-xs text-text-muted">
                      A memória privada do Akita fica fora do chat.{' '}
                      {usage
                        ? 'Resposta mais recente com medição · entrada ' +
                          (usage.input ?? '—') +
                          ' · saída ' +
                          (usage.output ?? '—') +
                          ' tokens'
                        : 'Aguardando contagem de tokens do servidor.'}
                    </p>
                    {isOwner && (
                      <Link className="text-primary-400" to="/operations?tab=knowledge">
                        Consultar conhecimento ↗
                      </Link>
                    )}
                    {isOwner && dispatch.executionId && (
                      <Link
                        className="text-primary-400"
                        to={'/operations?executionId=' + encodeURIComponent(dispatch.executionId)}
                      >
                        Acompanhar execução ↗
                      </Link>
                    )}
                  </section>
                )}
                <section className="border-t border-text-muted/15 py-4 mt-2">
                  <h4 className="flex items-center gap-2 mb-3 font-semibold">
                    <GitBranch size={16} />
                    Ramificações
                  </h4>
                  {branches.length === 1 && (
                    <p className="text-text-muted">
                      Selecione mensagens e use Ramificar para explorar outra alternativa.
                    </p>
                  )}
                  {branches.length > 1 &&
                    branches.map((item) => (
                      <button
                        type="button"
                        key={item.chat.id}
                        style={{ paddingInlineStart: Math.min(item.depth, 6) * 12 + 4 }}
                        aria-current={chat.id === item.chat.id ? 'page' : undefined}
                        disabled={!openChat || chat.id === item.chat.id}
                        className="block truncate w-full text-left rounded-xl py-2 pr-2 aria-[current=page]:bg-primary-500/10 aria-[current=page]:text-primary-400 hover:bg-primary-500/10"
                        onClick={() => {
                          close();
                          openChat?.(item.chat.id);
                        }}
                      >
                        {item.depth ? '└ ' : ''}
                        {item.chat.name}
                      </button>
                    ))}
                </section>
                <section className="border-t border-text-muted/15 py-4">
                  <h4 className="font-semibold mb-3">Arquivos nas mensagens carregadas</h4>
                  <input
                    type="search"
                    className="w-full mb-2 rounded-lg border border-current/15 px-3 py-2"
                    aria-label="Buscar por remetente ou legenda"
                    placeholder="Remetente ou legenda"
                    value={filter}
                    onChange={(e) => search(e.target.value)}
                  />
                  {!files.length && <p className="text-text-muted">Nenhum anexo encontrado.</p>}
                  {files.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={action + ' w-full'}
                      onClick={() => {
                        close();
                        controller.scrollToMessage(m.parentMessageId || m.id);
                      }}
                    >
                      <File size={16} className="shrink-0" />
                      <span className="truncate">
                        {m.senderName} · {m.attachments.length} anexo(s) {m.text}
                      </span>
                    </button>
                  ))}
                </section>
              </>
            )}
          </>
        )}
      </dialog>
    </>
  );
}
