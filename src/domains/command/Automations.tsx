import { AutomationMap } from './AutomationMap';
import { useEditHistory } from './recovery15/useEditHistory';
import { moveToTrash } from '@/shared/growth/recoveryClient';
import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Plus, Trash2, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HubSelect } from '@/shared/components/HubSelect';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { growthRequest } from '@/shared/growth/growthApi';
import {
  actions,
  isRequest,
  triggers,
  statuses,
  flowSchema,
  type Flow,
  type Step,
  type Run,
} from '@/shared/automation';

type List = { flows: Flow[]; runs: Run[]; agents: { id: string; name: string }[] };
const button =
  'rounded-xl px-3 py-2 text-sm border border-current/15 hover:text-primary-400 disabled:opacity-40';
const field = 'block w-full rounded-xl border border-text-muted/25 p-2 mt-1';
const step = (kind: Step['kind'] = 'task'): Step => ({ kind, text: kind === 'wait' ? '1' : '', agentId: '' });
const blank = (): Flow => ({
  id: crypto.randomUUID(),
  trigger: 'manual',
  enabled: false,
  name: '',
  revision: 0,
  steps: [step()],
});

export default function Automations({ orgId }: { orgId: string }) {
  return <Builder key={orgId} orgId={orgId} />;
}
function Builder({ orgId }: { orgId: string }) {
  const [flow, setFlow] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [dirty, setDirty] = useState(false);
  const key = useRef('');
  const request = <T,>(body: unknown) => growthRequest<T>(orgId, 'automation', body);
  const list = useQuery({
    queryKey: ['automations', orgId],
    queryFn: () => request<List>({ action: 'list' }),
    retry: 1,
    staleTime: 30000,
  });
  const privacy = useHubPrivacy();
  const history = useEditHistory(flow, (value) => {
    setFlow(value);
    setDirty(true);
    setMessage('');
  });
  const open = (value: Flow) => {
    history.reset();
    setFlow(value);
    setDirty(false);
    setMessage('');
    key.current = '';
  };
  const edit = (patch: Partial<Flow>) => {
    history.remember();
    setFlow({ ...flow, ...patch });
    setDirty(true);
    setMessage('');
  };
  const change = (i: number, patch: Partial<Step>) =>
    edit({ steps: flow.steps.map((s, j) => (i === j ? { ...s, ...patch } : s)) });
  function move(i: number, j: number) {
    const steps = [...flow.steps];
    [steps[i], steps[j]] = [steps[j], steps[i]];
    edit({ steps });
  }
  async function send(action: string, run?: Run) {
    if (busy) return;
    setMessage('');
    setBusy(true);
    try {
      if (action === 'trash') {
        await moveToTrash(orgId, 'enterpriseAutomations', flow.id, flow.revision);
        open(blank());
        setMessage('Fluxo enviado à lixeira. Execuções já iniciadas continuam.');
      } else if (action === 'save') {
        const parsed = flowSchema.safeParse(flow);
        if (!parsed.success) {
          setMessage(
            parsed.error.issues.find((issue) => issue.code === 'custom' && !issue.path.length)?.message ||
              'Informe um nome e preencha todas as etapas. Escolha o agente e use prazos de 1 a 90 dias.',
          );
          return;
        }
        open(await request<Flow>({ action, flow: parsed.data }));
        setMessage('Fluxo salvo. As execuções já iniciadas mantêm suas etapas originais.');
      } else {
        if (action === 'start') key.current ||= crypto.randomUUID();
        await request(
          run
            ? { action, id: run.id, index: run.index, status: run.status }
            : { action, id: flow.id, revision: flow.revision, key: key.current },
        );
        if (action === 'start') key.current = '';
        setMessage('Solicitação processada. Confira a situação no histórico.');
      }
      await list.refetch();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Falha na operação. Confira o histórico antes de repetir.');
    } finally {
      setBusy(false);
    }
  }
  if (privacy) return <p className="hub-panel p-5">Instruções ocultas no modo privacidade.</p>;
  if (list.isPending) return <p>Carregando automações…</p>;
  if (!list.data || list.isError)
    return (
      <button className={button} onClick={() => void list.refetch()}>
        Não foi possível ler os fluxos. Tentar de novo
      </button>
    );
  const { flows, runs, agents } = list.data;
  const unlocked = flow.revision > 0 && flow.enabled && !dirty;

  return (
    <fieldset disabled={busy} className="min-w-0 space-y-5 text-sm">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <h2 className="font-bold text-xl">Automações</h2>
          <p className="text-text-muted mt-1">
            O servidor verifica os gatilhos diariamente. Para antecipar a leitura, use Verificar agora.
          </p>
        </div>
        <button disabled={dirty} className={button} onClick={() => open(blank())}>
          + Novo fluxo
        </button>
      </div>
      <div className="grid gap-4 lg:grid-cols-[15rem_1fr]">
        <aside className="space-y-2">
          {flows.map((item) => (
            <button
              className={button + ' block text-left w-full break-words aria-pressed:text-primary-400'}
              key={item.id}
              disabled={dirty}
              aria-pressed={flow.id === item.id}
              onClick={() => open(item)}
            >
              {item.name}
              <small className="block text-text-muted">
                {item.enabled ? triggers[item.trigger] : 'Pausado'}
              </small>
            </button>
          ))}
          {!flows.length && <p className="text-text-muted">Crie seu primeiro fluxo. Ele começa pausado.</p>}
        </aside>
        <section className="hub-panel p-4 space-y-4 min-w-0">
          <div className="grid sm:grid-cols-2 gap-3">
            <label>
              Nome do fluxo
              <input
                className={field}
                value={flow.name}
                placeholder="Pós-venda"
                maxLength={96}
                onChange={(e) => edit({ name: e.target.value })}
              />
            </label>
            <label>
              Gatilho
              <HubSelect
                className={field}
                value={flow.trigger}
                onChange={(e) =>
                  edit({
                    trigger: e.target.value as Flow['trigger'],
                    enabled: false,
                    thresholdCents: undefined,
                    steps: flow.steps.map((s) => ({ ...s, branch: undefined })),
                  })
                }
              >
                {Object.entries(triggers).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </HubSelect>
            </label>
          </div>
          <p className="text-text-muted">
            Use <code>{'{{evento}}'}</code> para inserir a referência do pedido, data ou execução manual.
            Alertas internos podem ser lidos pela organização. Evite dados sensíveis.
          </p>
          <AutomationMap key={flow.id} flow={flow} edit={edit} move={move} />
          {flow.steps.map((s, i) => (
            <div
              key={i}
              id={'automation-step-' + i}
              tabIndex={-1}
              className="relative border-l border-primary-400/40 pl-4 space-y-2 scroll-mt-20 focus:ring-1 focus:ring-primary-400"
            >
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-primary-400 mr-auto font-medium">Etapa {i + 1}</span>
                <button
                  className={button}
                  aria-label="Mover para cima"
                  disabled={i === 0}
                  onClick={() => move(i, i - 1)}
                >
                  <ArrowUp size={15} />
                </button>
                <button
                  className={button}
                  aria-label="Mover para baixo"
                  disabled={i === flow.steps.length - 1}
                  onClick={() => move(i, i + 1)}
                >
                  <ArrowDown size={15} />
                </button>
                <button
                  className={button}
                  aria-label="Excluir etapa"
                  disabled={flow.steps.length === 1}
                  onClick={() => edit({ steps: flow.steps.filter((_, j) => j !== i) })}
                >
                  <Trash2 size={15} />
                </button>
              </div>
              <HubSelect
                aria-label="Ação"
                className={field}
                value={s.kind}
                onChange={(e) => change(i, { ...step(e.target.value as Step['kind']), branch: s.branch })}
              >
                {Object.entries(actions).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </HubSelect>
              {flow.thresholdCents !== undefined && (
                <HubSelect
                  aria-label="Caminho"
                  className={field}
                  value={s.branch || 'all'}
                  onChange={(e) =>
                    change(i, {
                      branch: e.target.value === 'all' ? undefined : (e.target.value as Step['branch']),
                    })
                  }
                >
                  <option value="all">Ambos os caminhos</option>
                  <option value="above">Sim · atingiu o limite</option>
                  <option value="below">Não · abaixo do limite</option>
                </HubSelect>
              )}
              {isRequest(s.kind) && (
                <p className="text-xs text-amber-400">
                  Requer aprovação. Cria um pedido de revisão no Meu Espaço. A alteração de saldo, estoque ou o
                  envio externo continuam manuais. Use referências, sem chaves nem URLs privadas.
                </p>
              )}
              {s.kind === 'agent' && (
                <>
                  <HubSelect
                    aria-label="Agente"
                    className={field}
                    value={s.agentId}
                    onChange={(e) => change(i, { agentId: e.target.value })}
                  >
                    <option value="">Escolha um agente</option>
                    {agents.map((a) => (
                      <option value={a.id} key={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </HubSelect>
                  <p>
                    A execução aguarda a conexão e a conclusão em{' '}
                    <Link className="text-primary-400" to="/operations">
                      Operações
                    </Link>
                    . Use agentes com provedor auxiliar.
                  </p>
                </>
              )}
              <input
                className={field}
                aria-label={s.kind === 'wait' ? 'Dias' : 'Instrução'}
                type={s.kind === 'wait' ? 'number' : 'text'}
                min={1}
                max={90}
                maxLength={400}
                value={s.text}
                placeholder={s.kind === 'wait' ? 'Dias' : 'Ex. Conferir entrega do pedido {{evento}}'}
                onChange={(e) => change(i, { text: e.target.value })}
              />
            </div>
          ))}
          <button
            className={button}
            disabled={flow.steps.length >= 10}
            onClick={() => edit({ steps: [...flow.steps, step()] })}
          >
            <Plus size={16} className="inline" /> Adicionar etapa
          </button>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={flow.enabled}
              onChange={(e) => edit({ enabled: e.target.checked })}
            />{' '}
            Ativo após salvar
          </label>
          <p className="text-text-muted">
            Pausar impede novas execuções. Pagamentos entram a partir da ativação, em lotes de até 25 por
            verificação. Execuções manuais fazem ações reais.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={button} disabled={!history.canUndo} onClick={history.undo}>
              Desfazer
            </button>
            <button type="button" className={button} disabled={!history.canRedo} onClick={history.redo}>
              Refazer
            </button>
            <button className={button + ' text-primary-400'} onClick={() => void send('save')}>
              Salvar fluxo
            </button>
            {!dirty && flow.revision > 0 && !flow.enabled && (
              <button
                type="button"
                className={button}
                disabled={busy}
                onClick={() => {
                  if (window.confirm('Mover o fluxo pausado à lixeira? Execuções iniciadas continuam.'))
                    void send('trash');
                }}
              >
                Mover à lixeira
              </button>
            )}
            {dirty && (
              <button className={button} onClick={() => open(flows.find((f) => f.id === flow.id) ?? blank())}>
                Descartar edição
              </button>
            )}
            <button
              disabled={!unlocked || flow.thresholdCents !== undefined}
              className={button}
              onClick={() => void send('start')}
            >
              <Zap size={15} className="inline" /> Executar manualmente
            </button>
            {flow.trigger !== 'manual' && (
              <button disabled={!unlocked} className={button} onClick={() => void send('sync')}>
                Verificar agora
              </button>
            )}
          </div>
        </section>
      </div>
      <p role="status" className="text-primary-400">
        {message}
      </p>
      <section className="hub-panel p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold">Últimas 50 execuções e até 100 pendências</h3>
          <button className={button} onClick={() => void list.refetch()}>
            Atualizar
          </button>
        </div>
        {!runs.length && <p className="text-text-muted py-3">Nenhuma execução registrada.</p>}
        {runs.map((r) => (
          <article key={r.id} className="mt-3 border-t border-text-muted/20 py-3 space-y-2 break-words">
            <strong>
              {r.flow.name} · {statuses[r.status]}
            </strong>
            <p className="text-text-muted">
              {new Date(r.createdAt).toLocaleString('pt-BR')} · {r.event} · {r.index}/{r.flow.steps.length}{' '}
              etapas · Tentativa {r.attempts}
            </p>
            <p>{r.log.join(' → ')}</p>
            {r.flow.steps[r.index] && (
              <p>
                {actions[r.flow.steps[r.index].kind]} ·{' '}
                {r.flow.steps[r.index].text.replaceAll('{{evento}}', () => r.event)}
              </p>
            )}
            {r.error && <p className="text-red-400">{r.error}</p>}
            {r.status === 'waiting' && <p>A partir de {new Date(r.nextAt).toLocaleString('pt-BR')}</p>}
            <div className="flex flex-wrap gap-2">
              {r.status === 'approval' && (
                <button className={button} onClick={() => void send('approve', r)}>
                  {isRequest(r.flow.steps[r.index].kind) ? 'Aprovar pedido para revisão' : 'Aprovar etapa'}
                </button>
              )}
              {r.status === 'failed' && (
                <button className={button} onClick={() => void send('retry', r)}>
                  Tentar novamente
                </button>
              )}
              {['approval', 'failed', 'waiting'].includes(r.status) && (
                <button className={button} onClick={() => void send('cancel', r)}>
                  Cancelar fluxo
                </button>
              )}
              {(r.status === 'agent' || (r.nextAt > 0 && r.nextAt <= Date.now())) && (
                <button className={button} onClick={() => void send('refresh', r)}>
                  Verificar execução
                </button>
              )}
            </div>
          </article>
        ))}
      </section>
    </fieldset>
  );
}
