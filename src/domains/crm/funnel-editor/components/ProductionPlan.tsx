import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Check, X } from 'lucide-react';
import { toast } from 'sonner';
import { authFetch } from '@/lib/authFetch';
import type { FunnelBlueprint, FunnelNode } from '@/types';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { HubSelect } from '@/shared/components/HubSelect';
import type { Execution, ExecutionInput, ExecutionStatus, Overview } from '@/shared/operations/contracts';
import {
  done,
  isPipeline,
  prerequisites,
  productionOf,
  safeFile,
  stageRequest,
  type PipelineNode,
} from '../productPipeline';

const statusNames: Record<ExecutionStatus, string> = {
  awaiting_connection: 'Aguardando conexão',
  queued: 'Na fila',
  running: 'Em execução',
  awaiting_review: 'Para revisão',
  completed: 'Pedido concluído',
  failed: 'Falhou',
  cancelled: 'Cancelado',
};
const field = 'block w-full p-2 mt-1 rounded-xl border border-white/10 text-sm';
const button = 'px-3 py-2 rounded-xl border border-white/10 hover:bg-white/10 disabled:opacity-40';
async function operations<T>(orgId: string, request?: ExecutionInput): Promise<T> {
  const params = new URLSearchParams({
    action: 'operations',
    orgId,
    op: request ? 'create-execution' : 'overview',
  });
  const response = await authFetch(
    '/api/system_handler?' + params,
    request ? { method: 'POST', body: JSON.stringify({ orgId, request }) } : {},
  );
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Falha na central de operações.');
  return body;
}

type Props = {
  funnel: FunnelBlueprint;
  onFocus(node: FunnelNode): void;
  onEdit(id: string, changes: Partial<PipelineNode>): void;
};

export function ProductionPlan({ funnel, onFocus, onEdit }: Props) {
  const [open, setOpen] = useState(false);
  const [id, select] = useState('');
  const masked = useHubPrivacy();
  if (!isPipeline(funnel)) return null;
  const total = funnel.nodes.reduce((sum, n) => sum + productionOf(n).costCents, 0);
  const completed = funnel.nodes.filter(done).length;
  const current = funnel.nodes.find((n) => n.id === id) || funnel.nodes.find((n) => !done(n)) || funnel.nodes[0];
  return (
    <div
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') setOpen(false);
      }}
      className="shrink-0 text-xs"
    >
      <button
        className="flex w-full items-center gap-3 px-4 py-2 border-b border-white/10"
        aria-expanded={open}
        onClick={() => {
          select(current.id);
          setOpen(!open);
        }}
      >
        <strong className="text-primary-300">Plano de produção</strong>
        <span>
          {completed}/{funnel.nodes.length}
        </span>
        <progress
          aria-label="Etapas concluídas"
          max={funnel.nodes.length}
          value={completed}
          className="accent-emerald-400 flex-1 min-w-0"
        />
        <span>
          {masked ? '****' : (total / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
        </span>
        {open ? <X size={16} /> : 'Gerenciar'}
      </button>
      {open && (
        <div className="grid md:grid-cols-[15rem_1fr] gap-3 p-3 max-h-[50dvh] overflow-auto border-b border-white/10">
          <nav className="flex md:flex-col gap-1 overflow-auto md:max-h-[44dvh]" aria-label="Etapas de produção">
            {funnel.nodes.map((n, i) => (
              <button
                key={n.id}
                aria-pressed={n.id === current.id}
                onClick={() => select(n.id)}
                className="flex shrink-0 items-center gap-2 text-left py-2 px-3 rounded-lg aria-pressed:bg-primary-500/15 aria-pressed:text-primary-300"
              >
                {done(n) ? <Check className="text-emerald-400" size={15} /> : i + 1} {n.label}
              </button>
            ))}
          </nav>
          <StageEditor
            key={current.id}
            funnel={funnel}
            node={current}
            onEdit={onEdit}
            onFocus={(n) => {
              setOpen(false);
              onFocus(n);
            }}
          />
        </div>
      )}
    </div>
  );
}

function StageEditor({ funnel, node, onFocus, onEdit }: Props & { node: FunnelNode }) {
  const masked = useHubPrivacy();
  const { orgId, uid, isOwner } = useOrgQueryScope();
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [agentsOpen, setAgentsOpen] = useState(false);
  const stage = productionOf(node);
  const dependencies = prerequisites(funnel, node.id);
  const blocked = dependencies.some((n) => !done(n));
  const overview = useQuery({
    queryKey: ['production-agents', orgId, uid],
    enabled: !!orgId && isOwner && agentsOpen,
    staleTime: 60000,
    retry: false,
    queryFn: () => operations<Overview>(orgId!),
  });
  const agent = overview.data?.agents?.find((a) => a.id === stage.agentId);
  const executionId =
    stage.assignedToFunnel === funnel.id && stage.assignedToNode === node.id ? stage.executionId : '';
  const execution = overview.data?.executions?.find((e) => e.id === executionId);
  const update = (changes: Partial<typeof stage>) => onEdit(node.id, { production: { ...stage, ...changes } });
  async function send() {
    if (!orgId || !agent?.enabled || busy || executionId) return;
    setBusy(true);
    try {
      const result = await operations<{ execution: Execution }>(
        orgId,
        stageRequest(funnel, node, agent.provider === 'opencode-go'),
      );
      if (!result.execution?.id) throw new Error('Pedido sem confirmação. Confira Operações.');
      update({ executionId: result.execution.id, assignedToNode: node.id, assignedToFunnel: funnel.id });
      toast.success(statusNames[result.execution.status]);
      void overview.refetch();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não foi possível registrar o pedido.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-3 min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-semibold text-sm mr-auto">{node.label}</h3>
        <button disabled={busy} className={button} onClick={() => onFocus(node)}>
          Localizar no mapa
        </button>
      </div>
      <p className="text-text-muted">{node.subtitle}</p>
      <p className={blocked ? 'text-amber-300' : 'text-text-muted'}>
        Dependências pelas setas do mapa ·{' '}
        {dependencies.map((n) => n.label + (done(n) ? ' ✓' : ' (pendente)')).join(', ') || 'nenhuma'}
      </p>
      <fieldset disabled={busy} className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <label>
          Responsável
          <input
            maxLength={80}
            className={field}
            value={stage.owner}
            onChange={(e) => update({ owner: e.target.value })}
          />
        </label>
        <label>
          Prazo
          <input
            type="date"
            className={field}
            value={stage.due}
            onChange={(e) => update({ due: e.target.value })}
          />
        </label>
        <label>
          Custo (R$)
          {masked ? (
            <span className="block">****</span>
          ) : (
            <input
              type="number"
              step="0.01"
              min="0"
              className={field}
              max="999999999"
              defaultValue={stage.costCents / 100}
              onBlur={(e) => {
                e.target.value = String(stage.costCents / 100);
              }}
              onChange={(e) => {
                if (e.target.validity.valid) update({ costCents: Math.round(Number(e.target.value) * 100) });
              }}
            />
          )}
        </label>
        <label>
          Situação
          <HubSelect
            aria-label="Situação da etapa"
            value={node.status || 'idea'}
            onChange={(e) => {
              const status = e.target.value as FunnelNode['status'];
              onEdit(node.id, {
                status,
                production: { ...stage, completedAt: done({ ...node, status }) ? Date.now() : undefined },
              });
            }}
          >
            <option value="idea">Planejada</option>
            <option disabled={blocked} value="in_progress">
              Em produção
            </option>
            <option disabled={blocked} value="ready">
              Pronta
            </option>
            <option disabled={blocked} value="live">
              Em uso
            </option>
          </HubSelect>
        </label>
        <label className="col-span-full">
          Instruções e entregas
          <textarea
            className={field}
            maxLength={3000}
            value={node.notes || ''}
            onChange={(e) => onEdit(node.id, { notes: e.target.value })}
          />
        </label>
        <div className="col-span-full flex gap-2 items-end">
          <label className="flex-1 min-w-0">
            Documento ou arquivo
            <input
              type="url"
              placeholder="https://"
              value={link}
              maxLength={1000}
              className={field}
              onChange={(e) => setLink(e.target.value)}
            />
          </label>
          <button
            className={button}
            disabled={!safeFile(link) || stage.files.length >= 10 || stage.files.includes(link)}
            onClick={() => {
              update({ files: [...stage.files, link] });
              setLink('');
            }}
          >
            Anexar link
          </button>
        </div>
        {stage.files.filter(safeFile).map((url) => (
          <div key={url} className="flex gap-2 items-center col-span-full">
            <a href={url} target="_blank" rel="noreferrer" className="truncate text-primary-300">
              {url}
            </a>
            <button
              onClick={() => update({ files: stage.files.filter((f) => f !== url) })}
              aria-label="Remover link"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </fieldset>
      {isOwner && (
        <div className="space-y-2">
          <button className={button} aria-expanded={agentsOpen} onClick={() => setAgentsOpen(!agentsOpen)}>
            Delegar ou acompanhar em Operações
          </button>
          {agentsOpen && (
            <>
              <p>
                Enviar registra o briefing, os links e o contexto das dependências na fila de Operações. O agente
                precisa de conexão. Revise o resultado antes de concluir a etapa.
              </p>
              {overview.isError && (
                <button onClick={() => void overview.refetch()}>
                  Falha ao consultar agentes · Tentar novamente
                </button>
              )}
              {overview.isLoading && <p>Consultando agentes…</p>}
              {executionId && (
                <button className={button} disabled={overview.isFetching} onClick={() => void overview.refetch()}>
                  Atualizar situação do pedido
                </button>
              )}
              {executionId ? (
                <a
                  href={'/operations?executionId=' + encodeURIComponent(executionId)}
                  className="flex gap-1 text-primary-300"
                  target="_blank"
                  rel="noreferrer"
                >
                  {execution ? statusNames[execution.status] : 'Ver pedido em Operações'}
                  <ArrowUpRight size={14} />
                </a>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <HubSelect
                    disabled={busy}
                    aria-label="Agente responsável"
                    value={stage.agentId}
                    onChange={(e) => update({ agentId: e.target.value })}
                  >
                    <option value="">Escolha um agente</option>
                    {overview.data?.agents?.map((a) => (
                      <option value={a.id} key={a.id} disabled={!a.enabled}>
                        {a.name}
                      </option>
                    ))}
                  </HubSelect>
                  <button
                    className={button}
                    disabled={busy || !agent?.enabled || blocked || done(node)}
                    onClick={send}
                  >
                    Enviar para a fila
                  </button>
                  <a className="text-primary-300" href="/operations" target="_blank" rel="noreferrer">
                    Configurar agentes
                  </a>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
