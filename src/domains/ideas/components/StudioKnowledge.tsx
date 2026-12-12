import { ResearchInbox } from './ResearchInbox';
import { useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { HubSelect } from '@/shared/components/HubSelect';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { ideasService, type IdeaRecord } from '../ideasService';
import { studioKindLabel, type StudioGraphNode } from '../studioGraph';
import {
  criteria,
  evidenceSchema,
  evidenceSources,
  opportunityScore,
  related,
  agentBrief,
  type Rating,
  type Evidence,
  type StudioIndex,
} from '../knowledge';
import { SalesTrends, StudioAnalysis } from './StudioAnalysis';

type Props = {
  orgId: string;
  userId: string;
  owner: boolean;
  radar: boolean;
  index: StudioIndex;
  filtered: StudioGraphNode[];
  selectedId: string;
  ideas: IdeaRecord[];
  select: (id: string) => void;
  open: (id: string) => void;
  search: (name: string) => void;
  patch: (id: string, p: Partial<IdeaRecord>) => void;
  reload: () => Promise<void>;
  create: () => void;
};
const primary =
  'inline-flex items-center justify-center rounded-xl bg-teal-300 px-3 py-2 text-xs font-semibold text-slate-950 disabled:opacity-40';
const input = 'rounded-xl border border-white/10 bg-white/[.035] px-3 py-2 text-sm';

export function StudioKnowledge(props: Props) {
  const { radar, index, filtered, ideas, owner, orgId } = props;
  const masked = useHubPrivacy();
  const [max, setMax] = useState(40);
  const byId = useMemo(() => new Map(ideas.map((i) => [i.id, i])), [ideas]);
  const rows = useMemo(() => {
    const matches = filtered.map((node) => {
      const idea = byId.get(node.id);
      return { node, idea, score: idea?.rating ? opportunityScore(idea.rating) : null };
    });
    if (!radar) return matches;
    return matches
      .filter((r) => r.idea && r.idea.status !== 'archived')
      .sort((a, b) => (masked ? 0 : (b.score ?? -1) - (a.score ?? -1)));
  }, [filtered, radar, byId, masked]);
  const active = rows.find((r) => r.node.id === props.selectedId) || rows[0];
  const recommendations = useMemo(() => (active ? related(index, active.node.id) : []), [active, index]);
  const neighbors = useMemo(
    () =>
      active
        ? index.filter(({ node }) => active.node.relations.some((r) => r.id === node.id)).map(({ node }) => node)
        : [],
    [active, index],
  );
  async function connect(target: StudioGraphNode) {
    try {
      await ideasService.connect(orgId, active.node.id, target.id, target.system, 'Relacionada a');
      await props.reload();
      toast.success('Conexão salva no mapa.');
    } catch {
      toast.error('Não foi possível conectar os itens.');
    }
  }
  const item = active?.node;
  const history = active?.idea?.research || [];
  return (
    <section className="studio-learning grid min-h-0 flex-1 gap-3 overflow-y-auto lg:grid-cols-[minmax(260px,32%)_1fr]">
      <aside className="hub-panel max-h-72 space-y-3 overflow-y-auto p-4 lg:max-h-none">
        <h2 className="text-lg font-semibold">{radar ? 'Radar de oportunidades' : 'Memória empresarial'}</h2>
        <p className="text-xs leading-5 text-slate-400">
          {radar
            ? 'Avalie ideias ativas e registre sinais de mercado. Fontes externas são manuais.'
            : 'Pesquise por termos, conceitos relacionados e decisões da organização. A busca local usa sinônimos e palavras em comum.'}
        </p>
        {owner && radar && !masked && <ResearchInbox orgId={orgId} reload={props.reload} />}
        {owner && radar && <SalesTrends orgId={orgId} onPick={props.search} />}
        <button className="text-xs font-semibold text-teal-200" onClick={props.create}>
          + Registrar ideia
        </button>
        {!rows.length && (
          <p className="text-sm text-slate-400">Nenhum resultado. Crie uma ideia ou ajuste os filtros.</p>
        )}
        {rows.slice(0, max).map(({ node, score }) => (
          <button
            key={node.id}
            aria-pressed={node.id === item?.id}
            onClick={() => props.select(node.id)}
            className="flex w-full items-center justify-between gap-3 rounded-xl border border-transparent p-3 text-left hover:bg-white/5 aria-pressed:border-teal-300/30 aria-pressed:bg-teal-300/10"
          >
            <span className="min-w-0">
              <small className="text-slate-400">
                {studioKindLabel[node.nodeKind]} · {node.collection || node.subtitle || 'Studio'}
              </small>
              <span className="block truncate text-sm font-medium">{node.title}</span>
            </span>
            {radar && (
              <strong className="text-sm tabular-nums text-teal-200">
                {score === null ? 'Avaliar' : masked ? '****' : score + '/100'}
              </strong>
            )}
          </button>
        ))}
        {rows.length > max && <button onClick={() => setMax((n) => n + 40)}>Ver mais</button>}
      </aside>
      {item && (
        <article
          key={item.id}
          className="hub-panel min-w-0 space-y-5 p-5 [overflow-wrap:anywhere] lg:overflow-y-auto"
        >
          <header className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="text-xl font-semibold">{item.title}</h2>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <button className="text-teal-200" onClick={() => props.open(item.id)}>
                Ver no mapa
              </button>
              {item.targetPath && (
                <a href={item.targetPath} target="_blank" rel="noreferrer">
                  Abrir original ↗
                </a>
              )}
              {active.idea && (
                <a
                  href={'/funnels?' + new URLSearchParams({ idea: item.title.slice(0, 160), ideaId: item.id })}
                  className={primary}
                  target="_blank"
                  rel="noreferrer"
                >
                  Transformar em produto ↗
                </a>
              )}
            </div>
          </header>
          <p className="max-h-40 overflow-y-auto whitespace-pre-line text-sm text-slate-300">{item.body}</p>
          {active.idea && radar && !masked && <Assessment idea={active.idea} {...props} />}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Conexões sugeridas e materiais reutilizáveis</h3>
            {!recommendations.length && (
              <p className="text-xs text-slate-400">Sem novas correspondências no acervo disponível.</p>
            )}
            {recommendations.map(({ node, common }) => (
              <div
                className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 py-2 text-xs"
                key={node.id}
              >
                <button className="text-left hover:text-teal-200" onClick={() => props.open(node.id)}>
                  {node.title} · {studioKindLabel[node.nodeKind]}
                  <span className="mt-1 block text-slate-400">
                    {node.nodeKind === 'product' && item.nodeKind === 'product'
                      ? 'Possível sobreposição'
                      : 'Conceitos em comum'}{' '}
                    · {common.slice(0, 4).join(', ')}
                  </span>
                </button>
                {active.idea && (
                  <button className="text-teal-200" onClick={() => void connect(node)}>
                    Conectar
                  </button>
                )}
              </div>
            ))}
          </div>
          {neighbors.length > 0 && (
            <nav className="flex flex-wrap gap-3 text-xs text-teal-200" aria-label="Itens vinculados">
              {neighbors.map((n) => (
                <button key={n.id} onClick={() => props.open(n.id)}>
                  {n.title} ↗
                </button>
              ))}
            </nav>
          )}
          {active.idea && <Research idea={active.idea} {...props} />}
          {owner && !masked && active.idea && (
            <StudioAnalysis
              key={history.length + '-' + neighbors.length}
              orgId={orgId}
              title={item.title}
              brief={agentBrief(item, history, neighbors)}
            />
          )}
        </article>
      )}
    </section>
  );
}

function Assessment({ idea, orgId, patch }: Props & { idea: IdeaRecord }) {
  const [rating, setRating] = useState<Rating>(idea.rating || [3, 3, 3, 3, 3]);
  const [saving, setSaving] = useState(false);
  async function save() {
    setSaving(true);
    try {
      patch(idea.id, await ideasService.research(orgId, idea.id, undefined, rating));
      toast.success('Avaliação salva.');
    } catch {
      toast.error('Falha ao salvar avaliação.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <section className="space-y-3 border-y border-white/10 py-4">
      <h3 className="font-semibold">Potencial estimado · {opportunityScore(rating)}/100</h3>
      <p className="text-xs text-slate-400">
        Estimativa manual de 1 (baixo) a 5 (alto). Demanda pesa 30%, margem e afinidade 20% cada. Concorrência e
        dificuldade reduzem a nota em até 15 pontos cada.
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {criteria.map((name, i) => (
          <label className="grid gap-2 text-xs" key={name}>
            {name} · {rating[i]}
            <input
              className="w-full"
              type="range"
              min={1}
              max={5}
              value={rating[i]}
              onChange={(e) => {
                const copy: Rating = [...rating];
                copy[i] = e.target.valueAsNumber;
                setRating(copy);
              }}
            />
          </label>
        ))}
      </div>
      <button className={primary} disabled={saving} onClick={() => void save()}>
        Salvar avaliação
      </button>
    </section>
  );
}

function Research({ idea, orgId, userId, patch, radar }: Props & { idea: IdeaRecord }) {
  const [source, setSource] = useState<Evidence['source']>(radar ? 'Pesquisa' : 'Decisão');
  const [note, setNote] = useState('');
  const [url, setUrl] = useState('');
  const [saving, setSaving] = useState(false);
  async function save(event: FormEvent) {
    event.preventDefault();
    const row = evidenceSchema.safeParse({
      source,
      note: note.trim(),
      url: url.trim(),
      by: userId,
      at: Date.now(),
    });
    if (!row.success) {
      toast.error('Informe uma nota e, se houver, uma referência HTTP ou HTTPS válida.');
      return;
    }
    setSaving(true);
    try {
      patch(idea.id, await ideasService.research(orgId, idea.id, row.data));
      setNote('');
      setUrl('');
      toast.success('Registro salvo.');
    } catch {
      toast.error('Não foi possível guardar o registro. Confira a conexão e o limite de 100 registros por ideia.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold">Fontes e histórico de decisões</h3>
      <form className="grid gap-2" onSubmit={save}>
        <div className="flex flex-wrap gap-3">
          <HubSelect
            aria-label="Fonte"
            className={input}
            value={source}
            onChange={(e) => setSource(e.target.value as Evidence['source'])}
          >
            {evidenceSources.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </HubSelect>
          <input
            type="url"
            className={input + ' min-w-0 flex-1'}
            maxLength={1000}
            aria-label="Referência externa"
            placeholder="Link opcional"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </div>
        <textarea
          required
          maxLength={700}
          className={input}
          aria-label="Evidência ou decisão"
          placeholder="Qual foi o sinal ou a decisão? Evite informações privadas."
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <button className={primary + ' justify-self-start'} disabled={saving}>
          Guardar registro
        </button>
      </form>
      {idea.research
        ?.slice()
        .reverse()
        .map((e, i) => (
          <div className="border-l-2 border-teal-300/30 pl-3 text-xs" key={e.at + '-' + i}>
            <div className="text-slate-400">
              {e.source} · {new Date(e.at).toLocaleString('pt-BR')}{' '}
              {e.url && (
                <a href={e.url} target="_blank" rel="noreferrer" className="text-teal-200">
                  Abrir fonte ↗
                </a>
              )}
            </div>
            <p className="mt-1 whitespace-pre-wrap text-sm">{e.note}</p>
          </div>
        ))}
    </section>
  );
}
