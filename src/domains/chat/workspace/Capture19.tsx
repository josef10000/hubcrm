import { useState, useRef } from 'react';
import { BookmarkPlus, X } from 'lucide-react';
import { toast } from 'sonner';
import { ideasService } from '@/domains/ideas';
import { createApproval } from '@/domains/command';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { Button } from '@shared/design-system';
import { dismissDialogBackdrop } from '@/shared/utils/dialogBackdrop';
import type { Chat, ChatMessage } from '@/types/chat.types';

export function Capture19({ chat, messages, done }: { chat: Chat; messages: ChatMessage[]; done: () => void }) {
  const { orgId, uid } = useOrgQueryScope();
  const masked = useHubPrivacy();
  const [busy, save] = useState(false);
  const [text, edit] = useState('');
  const [decision, choose] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const selected = messages.filter(
    (m) => !m.isDeleted && m.status !== 'scheduled' && (m.text?.trim() || m.transcription?.trim()),
  );
  if (!orgId || orgId !== chat.orgId || !uid || masked || !selected.length) return null;
  const body = text.trim();
  async function capture() {
    if (busy || !uid || !orgId || !body || body.length > 10000) return;
    save(true);
    try {
      if (decision)
        await createApproval(orgId, body.slice(0, 100), body, '/chat?chatId=' + encodeURIComponent(chat.id), {
          chatId: chat.id,
          messageId: selected[0].id,
          agentId: chat.agentId || '',
        });
      else
        await ideasService.create(orgId, {
          title: body.slice(0, 80),
          body,
          url: '',
          imageUrl: '',
          tags: ['chat'],
          collection: '',
          status: 'inbox',
          relations: [],
          canvasIds: [],
          createdBy: uid,
        });
      toast.success(decision ? 'Solicitação enviada para Decisões.' : 'Ideia guardada no Estúdio de Ideias.');
      ref.current?.close();
      done();
    } catch {
      toast.error('Não foi possível registrar. O texto continua disponível para revisão.');
    } finally {
      save(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className="flex items-center gap-2 rounded-xl border border-current/15 p-2 text-sm"
        onClick={() => {
          edit(selected.map((m) => m.transcription?.trim() || m.text.trim()).join('\n\n'));
          choose(false);
          ref.current?.showModal();
        }}
      >
        <BookmarkPlus size={16} />
        Registrar
      </button>
      <dialog
        className="hub-panel m-auto max-h-[90dvh] w-[min(30rem,94vw)] p-5 text-text-main overscroll-contain"
        aria-label="Registrar mensagens"
        ref={ref}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClick={(e) => dismissDialogBackdrop(e, () => ref.current?.close(), busy)}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">Revisar antes de compartilhar</h3>
          <Button
            variant="ghost"
            size="sm"
            aria-label="Fechar registro"
            disabled={busy}
            onClick={() => ref.current?.close()}
          >
            <X size={16} />
          </Button>
        </div>
        <div className="flex gap-2 flex-wrap">
          {['Estúdio de Ideias', 'Decisões'].map((name, i) => (
            <Button
              key={name}
              size="sm"
              variant={decision === Boolean(i) ? 'primary' : 'secondary'}
              aria-pressed={decision === Boolean(i)}
              disabled={busy}
              onClick={() => choose(Boolean(i))}
            >
              {name}
            </Button>
          ))}
        </div>
        <p className="my-3 text-sm text-text-muted">
          O texto ficará visível para quem tem acesso a{' '}
          {decision ? 'Decisões. A solicitação ficará pendente de aprovação.' : 'Estúdio de Ideias.'} Remova dados
          privados.
        </p>
        <textarea
          aria-label="Texto compartilhado"
          className="block h-40 w-full rounded-xl border border-text-muted/20 p-3 text-sm"
          value={text}
          onChange={(e) => edit(e.target.value)}
          disabled={busy}
        />
        <p className="my-2 text-xs text-text-muted">{body.length} / 10.000 caracteres</p>
        <Button disabled={!body || body.length > 10000 || busy} onClick={() => void capture()}>
          {decision ? 'Solicitar decisão' : 'Salvar ideia'}
        </Button>
      </dialog>
    </>
  );
}
