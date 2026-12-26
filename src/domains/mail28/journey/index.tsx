import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, GitBranch as Branch, Clock, Mail, Play, Plus, Trash2 } from 'lucide-react';
import { HubSelect } from '@/shared/components/HubSelect';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import type { Ctx } from '../contract';
import {
  type Step,
  type Kind,
  scenario,
  simulate,
  validate,
  kinds,
  newStep,
  triggers,
  tests,
  presets,
  seed,
  needsDetail,
} from './model';
type Draft = { name: string; steps: Step[]; funnelId: string };
type Revision = Draft & { sim: typeof scenario; time: number; version: number; trace: string[] };
function fresh(name = 'Boas-vindas'): Draft {
  return { name, steps: seed(name), funnelId: '' };
}
function Choice({
  label,
  value,
  options,
  change,
  empty = 'Escolher',
}: {
  label: string;
  value: string;
  options: string[] | { id: string; name: string }[];
  change: (s: string) => void;
  empty?: string;
}) {
  return (
    <label className="grid min-w-0 gap-1 text-sm">
      {label}
      <HubSelect
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
        className="w-full min-w-0"
      >
        <option value="">{empty}</option>
        {options.map((o) =>
          typeof o === 'string' ? (
            <option key={o} value={o}>
              {o}
            </option>
          ) : (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ),
        )}
      </HubSelect>
    </label>
  );
}
export default function Journey({ ctx }: { ctx: Ctx }) {
  return <Builder key={ctx.brand.id} ctx={ctx} />;
}
function Builder({ ctx }: { ctx: Ctx }) {
  const { orgId, isOwner } = useOrgQueryScope();
  const [draft, set] = useState(fresh()),
    [id, open] = useState(''),
    [focus, select] = useState('1'),
    [tool, choose] = useState<Kind>('Espera');
  const [sim, options] = useState(scenario),
    [busy, wait] = useState(false),
    [message, tell] = useState('');
  const [funnels, list] = useState<{ id: string; name: string }[]>([]);
  const journeys = ctx.items.filter((x) => x.kind === 'journey');
  const item = journeys.find((x) => x.id === id);
  const history: Revision[] = item?.history || [];
  const campaigns = ctx.items.filter((x) => x.kind === 'campaign' && x.status !== 'cancelled');
  const lists = ctx.items.filter((x) => x.kind === 'list');
  const { name, steps, funnelId } = draft;
  const step = steps.find((s) => s.id === focus) ?? steps[0];
  const nodes = steps.map((s, i) => ({ id: s.id, name: i + 1 + ' · ' + s.kind }));
  const choices = nodes.filter((s) => s.id !== step.id && s.id !== steps[0].id);
  const find = (key: string) => nodes.find((x) => x.id === key)?.name ?? 'Sem conexão';
  const issue =
    validate(
      steps,
      campaigns.map((x) => x.id),
    ) || (!name.trim() ? 'Dê um nome à jornada.' : '');
  const config = new Map(campaigns.map((c) => [c.id, c.name]));
  const limitOK = Number.isInteger(sim.limit) && sim.limit >= 0 && sim.limit <= 40;
  const trace = issue || !limitOK ? [] : simulate(steps, sim, config);
  function load(d: Draft & { sim?: typeof scenario }, ref: string) {
    set({ name: d.name, steps: d.steps, funnelId: d.funnelId || '' });
    select(d.steps[0].id);
    open(ref);
    tell('');
    options(d.sim || scenario);
  }
  function patch(changes: Partial<Step>) {
    set({ ...draft, steps: steps.map((s) => (s === step ? { ...s, ...changes } : s)) });
    tell('');
  }
  function insert(slot: 'next' | 'no') {
    const key = crypto.randomUUID();
    const node = newStep(key, tool, tool === 'Fim' ? '' : step[slot]);
    const after = steps.indexOf(step);
    const next = [...steps];
    next.splice(after, 1, { ...step, [slot]: key }, node);
    set({ ...draft, steps: next });
    select(key);
    tell('');
  }
  function remove() {
    set({
      ...draft,
      steps: steps
        .filter((s) => s !== step)
        .map((s) => ({
          ...s,
          next: s.next === step.id ? step.next : s.next,
          no: s.no === step.id ? step.next : s.no,
        })),
    });
    select(steps[0].id);
    tell('');
  }
  async function save() {
    wait(true);
    tell('');
    try {
      const revision: Revision = {
        ...draft,
        version: (history[0]?.version || 0) + 1,
        time: Date.now(),
        trace,
        sim,
      };
      const key = await ctx.save({
        kind: 'journey',
        name: name.trim(),
        ...(id ? { id, updatedAt: item?.updatedAt } : {}),
        status: 'draft',
        history: [revision, ...history].slice(0, 8),
      });
      open(key);
      tell('Rascunho salvo · versão ' + revision.version);
    } catch {
      tell('Não foi possível salvar. Confira a conexão e o tamanho do histórico.');
    } finally {
      wait(false);
    }
  }
  async function getFunnels() {
    if (!orgId || !isOwner) return;
    try {
      const { funnelService } = await import('@/services/funnelService');
      const data = await funnelService.getFunnels(orgId);
      const mapped = data
        .filter((f) => f.id && !['vsl_script', 'sales_page', 'quiz_funnel'].includes(f.category || ''))
        .map((f) => ({ id: f.id || '', name: f.title }));
      list(mapped);
      tell(mapped.length ? 'Selecione o funil abaixo.' : 'Não há funis disponíveis.');
    } catch {
      tell('Não foi possível consultar os funis.');
    }
  }
  const desc = (s: Step) =>
    s.kind === 'E-mail'
      ? config.get(s.value) || 'Selecione a campanha'
      : s.value + (s.kind === 'Espera' ? ' h' : '');
  return (
    <div className="grid min-w-0 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold">Jornadas</h2>
          <p className="text-sm text-text-muted">
            Simulação local · sem disparos ou alterações nos contatos. Execução aguarda a VPS.
          </p>
        </div>
        <Link to="/funnels" className="text-primary-400">
          Abrir Funis →
        </Link>
      </div>
      <fieldset disabled={busy} className="grid min-w-0 gap-4">
        <section className="hub-panel grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
          <Choice
            label="Abrir rascunho"
            value={id}
            empty="Nova jornada"
            options={journeys}
            change={(v) => {
              const x = journeys.find((y) => y.id === v);
              load(x?.history?.[0] || fresh(), v);
            }}
          />
          <Choice
            label="Começar outra com modelo"
            value=""
            options={Object.keys(presets)}
            change={(v) => v && load(fresh(v), '')}
          />
          <label className="grid gap-1 text-sm">
            Nome da jornada
            <input
              maxLength={90}
              value={name}
              onChange={(e) => {
                set({ ...draft, name: e.target.value });
                tell('');
              }}
            />
          </label>
          {isOwner && (
            <>
              <button type="button" onClick={getFunnels}>
                Consultar funis para vincular
              </button>
              {(funnels.length > 0 || funnelId) && (
                <Choice
                  label="Funil de origem"
                  value={funnelId}
                  empty="Sem vínculo"
                  options={
                    funnelId && !funnels.some((x) => x.id === funnelId)
                      ? [{ id: funnelId, name: 'Vínculo salvo' }, ...funnels]
                      : funnels
                  }
                  change={(v) => set({ ...draft, funnelId: v })}
                />
              )}
              {funnelId && (
                <Link
                  className="self-center text-primary-400"
                  to={'/funnels/' + encodeURIComponent(funnelId)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Inspecionar funil ↗
                </Link>
              )}
            </>
          )}
        </section>
        <section className="grid gap-4 lg:grid-cols-2">
          <div className="hub-panel max-h-[65vh] min-w-0 overflow-y-auto overscroll-contain p-4">
            <h3 className="mb-4 font-semibold">Fluxo · {steps.length} blocos</h3>
            {steps.map((s, i) => {
              const Icon =
                s.kind === 'Condição'
                  ? Branch
                  : s.kind === 'E-mail'
                    ? Mail
                    : s.kind === 'Espera'
                      ? Clock
                      : s.kind === 'Início'
                        ? Play
                        : ArrowUp;
              return (
                <div key={s.id} className="grid justify-items-center">
                  <button
                    type="button"
                    aria-pressed={s === step}
                    onClick={() => select(s.id)}
                    className="grid w-full gap-2 rounded-xl border border-current/10 p-3 text-left aria-pressed:border-primary-400 aria-pressed:bg-primary-500/10"
                  >
                    <span className="flex items-center gap-2">
                      <Icon size={16} />
                      {nodes[i].name}
                    </span>
                    <span className="break-words text-sm text-text-muted">{desc(s)}</span>
                  </button>
                  {s.kind !== 'Fim' && (
                    <div className="flex flex-wrap items-center justify-center gap-1 py-2 text-xs text-primary-400">
                      <ArrowDown size={14} />
                      {s.kind === 'Condição' ? 'Sim → ' : ''}
                      {find(s.next)}
                      {s.kind === 'Condição' && ' / Não → ' + find(s.no)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="hub-panel grid min-w-0 content-start gap-3 p-4">
            <h3 className="font-semibold">{find(step.id)}</h3>
            {step.kind === 'Início' || step.kind === 'Condição' || step.kind === 'E-mail' ? (
              <>
                <Choice
                  label={
                    step.kind === 'Início' ? 'Gatilho' : step.kind === 'Condição' ? 'Condição' : 'Campanha'
                  }
                  value={step.value}
                  options={step.kind === 'Início' ? triggers : step.kind === 'Condição' ? tests : campaigns}
                  change={(v) => patch({ value: v, detail: '' })}
                />
                {needsDetail(step) &&
                  (['Entrada na lista', 'Na lista'].includes(step.value) ? (
                    <Choice
                      label="Lista"
                      value={step.detail}
                      options={lists}
                      change={(v) => patch({ detail: v })}
                    />
                  ) : (
                    <label>
                      Referência de {step.value.toLowerCase()}
                      <input
                        maxLength={100}
                        value={step.detail}
                        onChange={(e) => patch({ detail: e.target.value })}
                      />
                    </label>
                  ))}
                {step.kind === 'E-mail' && !campaigns.length && (
                  <p className="text-sm">Salve a jornada como rascunho e crie uma campanha nesta marca.</p>
                )}
              </>
            ) : (
              step.kind !== 'Fim' && (
                <label>
                  {step.kind === 'Espera' ? 'Duração em horas' : 'Detalhes da ação'}
                  <input
                    maxLength={100}
                    value={step.value}
                    inputMode={step.kind === 'Espera' ? 'numeric' : 'text'}
                    onChange={(e) => patch({ value: e.target.value })}
                  />
                </label>
              )
            )}
            {step.kind !== 'Fim' && (
              <>
                <Choice
                  label={step.kind === 'Condição' ? 'Se sim' : 'Próximo bloco'}
                  value={step.next}
                  options={choices}
                  change={(v) => patch({ next: v })}
                />
                {step.kind === 'Condição' && (
                  <Choice label="Se não" value={step.no} options={choices} change={(v) => patch({ no: v })} />
                )}
                <Choice
                  label="Inserir na saída"
                  value={tool}
                  options={kinds.slice(1)}
                  change={(v) => v && choose(v as Kind)}
                />
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={steps.length >= 40} onClick={() => insert('next')}>
                    <Plus size={15} /> {step.kind === 'Condição' ? 'No caminho Sim' : 'Inserir bloco'}
                  </button>
                  {step.kind === 'Condição' && (
                    <button type="button" disabled={steps.length >= 40} onClick={() => insert('no')}>
                      + No caminho Não
                    </button>
                  )}
                </div>
              </>
            )}
            {step.kind !== 'Início' && (
              <button type="button" onClick={remove}>
                <Trash2 size={15} /> Remover bloco
              </button>
            )}
            <p className="text-sm text-text-muted" role="status">
              {issue || 'Fluxo válido para simulação.'}
            </p>
            <button type="button" disabled={!name.trim()} className="text-primary-400" onClick={save}>
              Salvar versão do rascunho
            </button>
            <p role="status">{message}</p>
          </div>
        </section>
        <section className="hub-panel grid gap-4 p-4 lg:grid-cols-2">
          <div className="grid content-start gap-3 text-sm">
            <h3 className="text-base font-semibold">Cenário de teste</h3>
            <label>
              <input
                type="checkbox"
                checked={sim.consent}
                onChange={(e) => options({ ...sim, consent: e.target.checked })}
              />{' '}
              Consentimento ativo
            </label>
            <label>
              <input
                type="checkbox"
                checked={sim.revoked}
                onChange={(e) => options({ ...sim, revoked: e.target.checked })}
              />{' '}
              Descadastrou durante a espera
            </label>
            <label>
              Limite de e-mails (0 a 40)
              <input
                inputMode="numeric"
                value={sim.limit}
                onChange={(e) => options({ ...sim, limit: Number(e.target.value) || 0 })}
              />
            </label>
            <label>
              Tags iniciais separadas por vírgula
              <input value={sim.tags} onChange={(e) => options({ ...sim, tags: e.target.value })} />
            </label>
            {steps
              .filter((s) => s.kind === 'Condição' && ![tests[3], tests[4], tests[7]].includes(s.value))
              .map((s) => {
                const key = s.value === tests[2] ? 'lists' : 'answers',
                  ref = key === 'lists' ? s.detail : s.id;
                return (
                  <label key={s.id}>
                    <input
                      type="checkbox"
                      checked={sim[key].includes(ref)}
                      onChange={(e) =>
                        options({
                          ...sim,
                          [key]: e.target.checked ? [...sim[key], ref] : sim[key].filter((v) => v !== ref),
                        })
                      }
                    />{' '}
                    {s.value} ·{' '}
                    {key === 'lists' ? lists.find((x) => x.id === ref)?.name : s.detail || find(s.id)}
                  </label>
                );
              })}
          </div>
          <div>
            <h3 className="font-semibold">Prévia do caminho</h3>
            <ol aria-live="polite" className="mt-2 grid gap-2 border-l border-primary-400/40 pl-3 text-sm">
              {trace.length ? (
                trace.map((line, i) => (
                  <li key={i} className="break-words">
                    {line}
                  </li>
                ))
              ) : (
                <li>{issue || 'Revise o limite de e-mails.'}</li>
              )}
            </ol>
          </div>
        </section>
        <section className="hub-panel grid gap-3 p-4">
          <h3 className="font-semibold">Histórico · últimas oito versões e simulações</h3>
          {!history.length && <p>Salve a primeira versão para rever o caminho.</p>}
          {history.map((h) => (
            <details key={h.version}>
              <summary className="cursor-pointer">
                v{h.version} · {h.name} · {new Date(h.time).toLocaleString('pt-BR')}
              </summary>
              {h.trace.map((line, i) => (
                <p className="text-sm" key={i}>
                  {line}
                </p>
              ))}
              <button type="button" onClick={() => load(h, id)}>
                Restaurar no editor
              </button>
            </details>
          ))}
        </section>
      </fieldset>
    </div>
  );
}
