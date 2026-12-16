import { useState, useRef } from 'react';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import { AgentVoiceControls } from './AgentVoiceControls';
import { Link } from 'react-router-dom';
import type { useAgentDispatch } from '../hooks/useAgentDispatch';
import { HubSelect } from '@/shared/components/HubSelect';

export function AgentDispatchStatus({
  state,
  scope,
  reply,
}: {
  state: ReturnType<typeof useAgentDispatch>;
  scope: string;
  reply: string;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const ref = useRef<HTMLDetailsElement>(null);
  useOutsideDismiss(open, () => setOpen(false), ref);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-text-muted/15 px-4 py-2 text-xs text-text-muted">
      <details
        ref={ref}
        open={open}
        onToggle={(event) => setOpen(event.currentTarget.open)}
        className="max-w-full"
      >
        <summary className="cursor-pointer">Opções do agente</summary>
        <div className="grid gap-2 py-2 max-h-[34dvh] overflow-auto">
          <label className="flex items-center gap-2">
            Pedido ao agente
            <HubSelect
              aria-label="Tipo de pedido ao agente"
              value={state.kind}
              onChange={(event) => state.setKind(event.target.value as typeof state.kind)}
              className="min-h-8 rounded-lg border border-text-muted/20 bg-surface-elevated px-2 text-text-main"
            >
              <option value="general">Operação geral</option>
              <option value="coding">Programação</option>
              <option value="content">Conteúdo</option>
            </HubSelect>
          </label>
          {open && <AgentVoiceControls scope={scope} reply={reply} />}
          <div className="flex flex-wrap items-center gap-2">
            <input
              className="min-h-8 bg-transparent border-b border-text-muted/25"
              type="text"
              maxLength={120}
              placeholder="Título da missão"
              aria-label="Título da missão"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
            <Link
              className="min-h-8 content-center text-primary-400 hover:underline"
              to={`/operations?tab=missions&missionTitle=${encodeURIComponent(title.trim() || 'Missão do chat')}`}
            >
              Planejar missão
            </Link>
          </div>
        </div>
      </details>
      {state.notice && (
        <span role="status" className="min-w-0 break-words">
          {state.notice}
        </span>
      )}
      {state.failed && state.retry && (
        <button
          type="button"
          disabled={state.busy}
          onClick={state.retry}
          className="min-h-8 text-primary-400 hover:underline disabled:opacity-50"
        >
          Tentar encaminhar
        </button>
      )}
      <Link
        to={state.executionId ? `/operations?executionId=${encodeURIComponent(state.executionId)}` : '/operations'}
        className="ml-auto min-h-8 content-center text-primary-400 hover:underline"
      >
        {state.executionId ? 'Acompanhar pedido' : 'Configurar agente'}
      </Link>
    </div>
  );
}
