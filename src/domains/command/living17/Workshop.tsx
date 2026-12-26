import { Research } from './Research';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { HubSelect } from '@/shared/components/HubSelect';
import { offerService } from '@/services/offerService';
import type { Offer } from '../../../../shared/types';
import type { DependencyAsset } from '../dependencyModel';
import { checklist, structure } from './model';
const destinations: Record<string, string> = {
  'Meu dia': '/business?tab=dia',
  Produtos: '/products',
  Ofertas: '/offers',
  Funis: '/funnels',
  Jornadas: '/growth?view=journeys',
  Financeiro: '/finance',
  Agentes: '/operations',
  'Mídia': '/media',
  Ideias: '/ideas-studio',
  Office: '/workspace/office',
  Simulação: '/business?tab=simulador',
  Radar: '/business?tab=studio&tool=radar',
  DNA: '/business?tab=studio&tool=dna',
};
const controls = [
  'Backup testado',
  'Responsável definido',
  'Credenciais referenciadas no cofre',
  'Procedimento de recuperação',
  'Dependências revisadas',
];
type Entry = {
  id: string;
  title: string;
  parts: string[];
  notes: string;
  at: string;
  deadline: string;
  price: number;
  product: string;
  layout?: string;
};
function read(key: string): Entry[] {
  try {
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(list)
      ? list.filter((r) => r && Array.isArray(r.parts) && typeof r.title === 'string')
      : [];
  } catch {
    return [];
  }
}
const names = { blueprint: 'modelo', market: 'pesquisa', vault: 'plano de recuperação', spaces: 'espaço' };
export function Workshop({
  page,
  scope,
  uid,
  orgId,
  offers,
  assets,
}: {
  page: keyof typeof names;
  scope: string;
  uid: string;
  orgId: string;
  offers: Offer[];
  assets: (DependencyAsset & { renewalAt?: number })[];
}) {
  const { state } = useLocation(),
    nav = useNavigate();
  const key = scope + page;
  const [entries, store] = useState(() => read(key));
  const [note, tell] = useState('');
  const [busy, wait] = useState(false);
  const [name, title] = useState('');
  const blueprint = page === 'blueprint',
    vault = page === 'vault',
    spaces = page === 'spaces',
    market = page === 'market';
  const options = blueprint
    ? checklist
    : vault
      ? controls
      : spaces
        ? Object.keys(destinations)
        : ['Demanda', 'Preço', 'Concorrência', 'Reclamações', 'Tendência'];
  const blank = (product = ''): Entry => ({
    id: '',
    title: '',
    parts: blueprint ? structure(offers.find((o) => o.id === product)) : [],
    notes: '',
    at: '',
    deadline: '',
    price: 0,
    product,
  });
  const [entry, edit] = useState(() => {
    const current = blank(state?.source || '');
    if (
      blueprint &&
      state?.experiment &&
      typeof state.experiment.title === 'string' &&
      Number.isFinite(state.experiment.price)
    )
      return {
        ...current,
        title: String(state.experiment.title).slice(0, 100),
        price: Number(state.experiment.price),
      };
    return current;
  });
  const executiveKey = 'hub-executive:v2:' + uid + ':' + orgId;
  const [published, publish] = useState('');
  async function toIdeas() {
    wait(true);
    try {
      const { ideasService } = await import('@/domains/ideas');
      const id = await ideasService.create(orgId, {
        title: entry.title.trim(),
        body: [entry.deadline, entry.price ? 'Preço observado ' + entry.price : '', entry.notes]
          .filter(Boolean)
          .join('\n'),
        url: '',
        imageUrl: '',
        tags: entry.parts,
        collection: 'Pesquisa de mercado',
        status: 'inbox',
        relations: [],
        canvasIds: [],
        createdBy: uid,
      });
      publish(id);
      tell('Ideia criada na caixa de entrada do Estúdio de Ideias.');
    } catch {
      tell('Não foi possível enviar a pesquisa. Confira a caixa de entrada antes de repetir.');
    } finally {
      wait(false);
    }
  }
  function restore() {
    try {
      if (entry.layout) localStorage.setItem(executiveKey, entry.layout);
      nav('/');
    } catch {
      tell('Sem acesso ao layout neste navegador.');
    }
  }
  const [search, find] = useState('');
  const set = (v: Partial<Entry>) => edit({ ...entry, ...v });
  function save() {
    const item = {
      ...entry,
      id: entry.id || crypto.randomUUID(),
      at: new Date().toISOString(),
      title: entry.title.trim(),
      product: blueprint ? '' : entry.product,
    };
    const next = [item, ...entries.filter((e) => e.id !== item.id)];
    try {
      if (spaces) item.layout = localStorage.getItem(executiveKey) || undefined;
      localStorage.setItem(key, JSON.stringify(next));
      store(next);
      edit(item);
      tell('Salvo neste navegador.');
    } catch {
      tell('Sem espaço para salvar.');
    }
  }
  async function launch() {
    wait(true);
    try {
      const id = await offerService.createOffer(orgId, {
        title: name.trim(),
        status: 'draft',
        productId: '',
        icpId: '',
        promise: '',
        mechanism: '',
        deliverables: '',
        bonuses: '',
        guarantee: '',
        pricingAnchoring: entry.price ? String(entry.price) : '',
        scratchpad: entry.parts.map((t) => '☐ ' + t).join('\n') + '\n' + entry.notes,
        createdBy: uid,
      });
      nav('/offers/' + id);
    } catch {
      tell('Falha ao criar rascunho. Confira a lista de ofertas antes de repetir.');
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <p>
        {blueprint
          ? 'Reutilize as etapas de um lançamento. O produto original fornece apenas a seleção de etapas. Dados operacionais e clientes ficam de fora.'
          : vault
            ? 'Registre responsáveis, referência do cofre e instruções de emergência. Nunca cole senhas, chaves ou tokens.'
            : spaces
              ? 'Salve atalhos, o filtro de produto para Jornadas e o layout atual da Visão Geral. Restaurar substitui o layout em uso.'
              : 'Registre a fonte, a data e as evidências observadas. A coleta externa depende de provedores conectados.'}{' '}
        Dados locais deste usuário e organização.
      </p>
      {market && (
        <Research
          orgId={orgId}
          onSelectRow={(r) => {
            publish('');
            edit({
              ...blank(),
              title: r.title,
              parts: [r.category],
              deadline: r.date,
              notes: r.source + '\n' + r.summary,
              price: r.price || 0,
            });
          }}
        />
      )}
      <div className="li-split">
        <div>
          <input
            value={search}
            onChange={(e) => find(e.target.value)}
            placeholder="Filtrar registros"
            aria-label="Filtrar registros"
          />
          <button
            onClick={() => {
              publish('');
              edit(blank());
              tell('');
              title('');
            }}
          >
            Novo {names[page]}
          </button>
          <div className="li-scroll">
            {entries
              .filter((r) => r.title.toLowerCase().includes(search.toLowerCase()))
              .map((r) => (
                <button
                  key={r.id}
                  aria-pressed={entry.id === r.id}
                  onClick={() => {
                    publish('');
                    edit(r);
                    title('');
                    tell('');
                  }}
                >
                  {r.title} · {new Date(r.at).toLocaleDateString('pt-BR')}
                </button>
              ))}
          </div>
          {vault && (
            <>
              <h3>Renovações cadastradas</h3>
              {assets
                .filter((a) => !a.archived && a.renewalAt)
                .sort((a, b) => a.renewalAt! - b.renewalAt!)
                .map((a) => (
                  <button
                    key={a.id}
                    onClick={() =>
                      edit({
                        ...blank(),
                        title: a.name,
                        deadline: new Date(a.renewalAt!).toISOString().slice(0, 10),
                      })
                    }
                  >
                    {a.name} · {new Date(a.renewalAt!).toLocaleDateString('pt-BR')}
                  </button>
                ))}
              <Link to="/business?tab=ativos">Revisar ativos →</Link>
            </>
          )}
          {blueprint && (
            <>
              <h3>Hub Labs</h3>
              <Link to="/business?tab=testes">Testar estoque e vendas fictícias →</Link>
            </>
          )}
        </div>
        <div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
            className="space-y-4"
          >
            <label>
              Nome do {names[page]}
              <input
                maxLength={100}
                required
                value={entry.title}
                onChange={(e) => set({ title: e.target.value })}
              />
            </label>
            {(blueprint || spaces) && (
              <label>
                {blueprint ? 'Usar estrutura de' : 'Produto em foco'}
                <HubSelect
                  value={entry.product}
                  onChange={(e) => {
                    const product = e.target.value;
                    set({
                      product,
                      ...(blueprint ? { parts: structure(offers.find((o) => o.id === product)) } : {}),
                    });
                  }}
                >
                  <option value="">Sem produto</option>
                  {offers.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </HubSelect>
              </label>
            )}
            <div className="li-row">
              {options.map((k) => (
                <button
                  type="button"
                  key={k}
                  aria-pressed={entry.parts.includes(k)}
                  onClick={() =>
                    set({
                      parts: entry.parts.includes(k) ? entry.parts.filter((t) => t !== k) : [...entry.parts, k],
                    })
                  }
                >
                  {k}
                </button>
              ))}
            </div>
            {vault && <p>Cobertura declarada · {entry.parts.length * 20}% dos controles</p>}
            {(market || blueprint) && (
              <label>
                Preço (R$)
                <input
                  type="number"
                  step=".01"
                  min="0"
                  value={entry.price}
                  onChange={(e) => set({ price: +e.target.value })}
                />
              </label>
            )}
            {(vault || market) && (
              <label>
                {vault ? 'Próxima revisão' : 'Data da pesquisa'}
                <input type="date" value={entry.deadline} onChange={(e) => set({ deadline: e.target.value })} />
              </label>
            )}
            <label>
              {market ? 'Fonte e evidências' : vault ? 'Plano de recuperação' : 'Instruções'}
              <textarea
                maxLength={3000}
                rows={4}
                value={entry.notes}
                onChange={(e) => set({ notes: e.target.value })}
              />
            </label>
            <button disabled={!entry.title.trim() || !entry.parts.length} aria-pressed>
              Salvar {names[page]}
            </button>
          </form>
          <p role="status">{note}</p>
          {spaces ? (
            <div className="li-row">
              {entry.layout && <button onClick={restore}>Restaurar layout executivo</button>}
              {entry.parts
                .filter((k) => Object.hasOwn(destinations, k))
                .map((k) => (
                  <Link
                    key={k}
                    to={
                      k === 'Jornadas'
                        ? '/growth?view=journeys&product=' + encodeURIComponent(entry.product)
                        : destinations[k]
                    }
                  >
                    {k} →
                  </Link>
                ))}
            </div>
          ) : blueprint ? (
            <div className="li-row">
              <input
                aria-label="Nome da nova oferta"
                maxLength={100}
                value={name}
                onChange={(e) => title(e.target.value)}
                placeholder="Nome da nova oferta"
              />
              <button disabled={busy || !name.trim() || !entry.parts.length} onClick={() => void launch()}>
                Criar rascunho em Ofertas
              </button>
            </div>
          ) : market ? (
            <div className="li-row">
              <button
                disabled={busy || !!published || !entry.title.trim() || !entry.notes.trim()}
                onClick={() => void toIdeas()}
              >
                Criar ideia com estas evidências
              </button>
              <Link target="_blank" rel="noopener noreferrer" to="/ideas-studio">
                Abrir Estúdio de Ideias ↗
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
