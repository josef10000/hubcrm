import { TitleSearch } from './TitleSearch';
import { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileDown, BookOpen } from 'lucide-react';
import { toast } from 'sonner';
import { HubSelect } from '@/shared/components/HubSelect';
import { useMemoryLibrary } from '@/shared/memory/useMemoryLibrary';
import { librarySchema, revise, normalize, storageKey, type Scope, type Memory } from '@/shared/memory/library';
import type { Agent } from '@/shared/operations/contracts';
import { review } from './review';

export default function Knowledge({ scope, agents }: { scope: Scope; agents: Agent[] }) {
  const { records, write, privacy } = useMemoryLibrary(scope);
  if (!records)
    return (
      <p>
        {privacy ? 'Biblioteca protegida · ****' : 'Biblioteca indisponível. Confira o armazenamento local.'}
      </p>
    );
  return <Desk rows={records} write={write} agents={agents} scope={scope} />;
}
const tabs = ['Em análise', 'Disponíveis', 'Conflitos', 'Vencidas', 'Pessoais', 'Todas'];
const linkStyle = 'text-sm text-primary-400 hover:underline';
const chip =
  'rounded-xl px-3 py-2 text-sm hover:bg-white/5 aria-pressed:bg-primary-500/15 aria-pressed:text-primary-400';
function Desk({
  scope,
  agents,
  rows,
  write,
}: {
  scope: Scope;
  agents: Agent[];
  rows: Memory[];
  write: (next: Memory[]) => void;
}) {
  const [agentId, pick] = useState(agents[0]?.id || '');
  const selected = agents.find((a) => a.id === agentId);
  const [tab, filter] = useState('Em análise');
  const [category, selectCategory] = useState('');
  const [query, search] = useState('');
  const [max, count] = useState(25);
  const [now, update] = useState(Date.now);
  const [confirmed, confirm] = useState('');
  useEffect(() => {
    const id = setInterval(() => update(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);
  const summary = useMemo(() => review(rows, scope, selected?.id || '', now), [rows, scope, selected, now]);
  const { all, payload, bytes, memories, valid } = summary;
  const authorized = all.filter((item) => item.shared);
  const expiring = authorized.filter(
    (item) =>
      item.available &&
      item.record.expires &&
      item.record.expires <= new Date(now + 30 * 86400000).toISOString().slice(0, 10),
  );
  const visible = all.filter(({ record, conflicts, available, stale }) => {
    if (
      category &&
      !(category === 'Empresa'
        ? !['Pessoal', 'Produto', 'Decisão', 'Erro e aprendizado'].includes(record.category)
        : category === record.category)
    )
      return false;
    if (
      !normalize([record.title, record.source, record.subject, record.body].join(' ')).includes(
        normalize(query),
      )
    )
      return false;
    switch (tab) {
      case 'Em análise':
        return record.state === 'Em análise';
      case 'Disponíveis':
        return available;
      case 'Vencidas':
        return stale;
      case 'Conflitos':
        return !!conflicts;
      case 'Pessoais':
        return record.category === 'Pessoal';
      default:
        return true;
    }
  });
  function change(record: Memory, state: Memory['state'], agents = record.agents) {
    try {
      const updated = revise(record, { ...record, agents }, state);
      write([updated, ...rows.filter((r) => r.id !== record.id)]);
      confirm('');
      toast.success('Revisão salva neste navegador.');
    } catch (e) {
      toast.error(
        e instanceof Error && e.name !== 'ZodError'
          ? e.message
          : 'Confira o cadastro e a quantidade de agentes.',
      );
    }
  }
  function download() {
    if (
      !selected ||
      !valid ||
      confirmed !== payload ||
      document.documentElement.dataset.hubPrivacy === 'active'
    )
      return;
    try {
      if (localStorage.getItem('hubcrm-privacy-mode:' + scope.userId) === 'enabled') return;
      const current = librarySchema.parse(JSON.parse(localStorage.getItem(storageKey(scope)) ?? '[]'));
      if (review(current, scope, agentId, Date.now()).payload !== payload) throw Error();
      const object = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
      const a = document.createElement('a');
      a.download = 'akita-' + agentId + '.json';
      a.href = object;
      a.click();
      setTimeout(() => URL.revokeObjectURL(object), 2000);
      confirm('');
    } catch {
      toast.error('Biblioteca alterada ou indisponível. Refaça a revisão.');
    }
  }
  return (
    <section className="space-y-5">
      <div className="ops-section-heading">
        <div>
          <h2>Conhecimento · AI Memory do Akita</h2>
          <p className="ops-note">
            Segundo Cérebro deste perfil. Revise as fontes e os destinatários antes de gerar uma página.
          </p>
        </div>
        <Link className={linkStyle} to="/wiki?view=memory">
          <BookOpen size={16} className="inline" /> Editar biblioteca
        </Link>
      </div>
      <TitleSearch orgId={scope.orgId} />
      <div className="grid items-end gap-4 md:grid-cols-2">
        <label className="ops-field">
          Agente da prévia
          <HubSelect
            value={selected?.id || ''}
            onChange={(e) => {
              pick(e.target.value);
              confirm('');
            }}
          >
            <option value="">Escolha um agente</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
                {a.enabled ? '' : ' · desativado'}
              </option>
            ))}
          </HubSelect>
        </label>
        <label className="ops-field">
          Pesquisar fonte ou conteúdo
          <input type="search" value={query} onChange={(e) => search(e.target.value)} />
        </label>
      </div>
      {selected && (
        <details className="ops-divider text-sm">
          <summary className="cursor-pointer">
            Escopo de {selected.name} · {memories.length} liberadas · {authorized.length - memories.length}{' '}
            retidas
          </summary>
          <p className="ops-note">
            Acesso individual por autorização. A equipe e o cargo não liberam outras fontes. A leitura do Akita
            requer habilitação na VPS e se limita a pedidos diretos do Hub, fora do chat, laboratório,
            subtarefas e ambientes com ferramentas de código.
          </p>
          {expiring.length > 0 && (
            <p className="text-amber-400">
              Vencem em até 30 dias · {expiring.map((item) => item.record.title).join(' · ')}
            </p>
          )}
          {!selected.enabled && <p>Agente desativado. A prévia não ativa a leitura no servidor.</p>}
          <dl className="ops-facts">
            {[...new Set(authorized.map((item) => item.record.category))].map((category) => (
              <div key={category}>
                <dt>{category}</dt>
                <dd>
                  {memories.filter((item) => item.category === category).length} de{' '}
                  {authorized.filter((item) => item.record.category === category).length}
                </dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      {!agents.length && (
        <Link className={linkStyle} to="/operations?tab=agents">
          Cadastrar um agente para gerar a prévia →
        </Link>
      )}
      <label className="ops-field">
        Acervo de memória
        <HubSelect
          value={category}
          onChange={(e) => {
            selectCategory(e.target.value);
            count(25);
          }}
        >
          <option value="">Todos os acervos</option>
          <option value="Empresa">Empresa, agentes e projetos</option>
          <option value="Pessoal">Pessoal · somente local</option>
          <option value="Produto">Produtos</option>
          <option value="Decisão">Decisões</option>
          <option value="Erro e aprendizado">Erros e aprendizados</option>
        </HubSelect>
      </label>
      <p className="ops-note">
        Filtros afetam a lista. A prévia do Akita continua incluindo todas as memórias autorizadas do agente.
      </p>
      <div className="flex flex-wrap gap-1">
        {tabs.map((value) => (
          <button
            key={value}
            className={chip}
            aria-pressed={tab === value}
            onClick={() => {
              filter(value);
              count(25);
            }}
          >
            {value}
          </button>
        ))}
      </div>
      <p className="ops-note">
        {visible.length} de {all.length} registros em revisão ou aprovados · conflitos e itens pessoais ficam
        fora do envio.
      </p>
      <div className="divide-y divide-current/10">
        {visible.slice(0, max).map(({ record: r, stale, available, conflicts, shared }) => (
          <details className="py-3 text-sm break-words" key={r.id + r.updatedAt}>
            <summary className="cursor-pointer">
              {r.title} ·{' '}
              <span className={available ? 'text-emerald-400' : 'text-text-muted'}>
                {r.category} ·{' '}
                {stale ? 'Vencida' : conflicts ? 'Revisar conflito' : available ? 'Na prévia' : r.state}
              </span>
            </summary>
            <div className="mt-3 space-y-2">
              <p>{r.body}</p>
              <p className="ops-note">
                Fonte · {r.source || 'Ausente'} · Evidência · {r.evidence || 'Ausente'}
              </p>
              <p>
                Validade · {r.expires || 'Sem prazo'} · Destinatários ·{' '}
                {r.category === 'Pessoal'
                  ? 'Somente você'
                  : r.agents
                      .map((id) => agents.find((a) => a.id === id)?.name || 'Agente indisponível')
                      .join(', ') || 'Nenhum'}
              </p>
              {conflicts && <p className="text-amber-400">{conflicts}</p>}
              {shared && r.state === 'Aprovada' && !stale && !available && !conflicts && (
                <p>Conteúdo bloqueado. Revise dados sensíveis, fonte e evidência.</p>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <Link className={linkStyle} to={'/wiki?view=memory&id=' + encodeURIComponent(r.id)}>
                  Editar →
                </Link>
                {r.category !== 'Pessoal' && selected && (
                  <button
                    className={chip}
                    onClick={() =>
                      change(
                        r,
                        'Em análise',
                        shared ? r.agents.filter((id) => id !== agentId) : [...r.agents, agentId],
                      )
                    }
                  >
                    {shared ? 'Remover' : 'Vincular'} {selected.name} e revisar
                  </button>
                )}
                {r.state === 'Em análise' && !stale && !conflicts && (
                  <button className={linkStyle} onClick={() => change(r, 'Aprovada')}>
                    Aprovar
                  </button>
                )}
                <button
                  className={chip}
                  onClick={() => change(r, r.state === 'Aprovada' ? 'Em análise' : 'Rejeitada')}
                >
                  {r.state === 'Aprovada' ? 'Retirar aprovação' : 'Rejeitar'}
                </button>
              </div>
              <details>
                <summary className="cursor-pointer">Histórico · {r.history.length}</summary>
                {r.history.map((h, i) => (
                  <p key={i} className="ops-note">
                    {new Date(h.updatedAt).toLocaleString('pt-BR')} · {h.state} · {h.title} · {h.body} ·{' '}
                    {h.source} · {h.agents.length} agentes
                  </p>
                ))}
              </details>
            </div>
          </details>
        ))}
      </div>
      {visible.length > max && (
        <button className={linkStyle} onClick={() => count(max + 25)}>
          Ver mais memórias
        </button>
      )}
      {selected && (
        <details className="hub-panel space-y-3 p-4 text-sm" key={agentId}>
          <summary className="cursor-pointer font-semibold">
            Prévia de {selected.name} · {memories.length} de 100 itens · {bytes} de 16.000 bytes
          </summary>
          <p>
            A importação manual na VPS substitui toda a página desse agente, mesmo com filtros de busca ativos.
            Alterar o Hub não altera uma cópia já publicada. Datas de validade também são verificadas em UTC.
          </p>
          {!valid && <p role="alert">Confira os limites de tamanho e identificadores do gateway.</p>}
          <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all text-xs">
            {JSON.stringify(JSON.parse(payload), null, 2)}
          </pre>
          <label className="ops-check">
            <input
              type="checkbox"
              checked={confirmed === payload}
              onChange={(e) => confirm(e.target.checked ? payload : '')}
            />
            {memories.length
              ? 'Revisei a prévia completa e autorizo gerar o arquivo local.'
              : 'Quero gerar uma página vazia para revogar a cópia desse agente.'}
          </label>
          <button
            className="inline-flex items-center gap-2 text-primary-400 disabled:opacity-40"
            disabled={!valid || confirmed !== payload}
            onClick={download}
          >
            <FileDown size={16} />
            Baixar página JSON
          </button>
        </details>
      )}
    </section>
  );
}
