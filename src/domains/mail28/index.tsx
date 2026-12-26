import BrandActions from '@/shared/components/BrandActions';
import {useProductContext} from '@/shared/context26';
import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Users, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { authFetch } from '@/lib/authFetch';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { HubSelect } from '@/shared/components/HubSelect';
import type { Item, Ctx } from './contract';
import Audience from './audience';
import Editor from './editor';
import Journey from './journey';
import './style.css';
import BrandAccess from './BrandAccess';
import Revenue from './Revenue';
import Preferences from './Preferences';
const audience = ['Contatos', 'Listas', 'Segmentos', 'Captação', 'Privacidade', 'Inteligência'];
const editor = ['Campanhas', 'Editor', 'Newsletters', 'Modelos', 'Calendário', 'Experimentos'];
const groups: Record<string, string[]> = {
  Campanhas: editor.slice(0, 5),
  Jornadas: ['Jornadas'],
  Relacionamento: ['Respostas', 'Contatos', 'Captação'],
  Desempenho: ['Simulador', 'Receita', 'Experimentos', 'Entregabilidade'],
};
async function api(body: object) {
  const r = await authFetch('/api/system_handler?action=mail28', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw Error('Não foi possível concluir. Verifique os dados, a conexão e as permissões.');
  return r.json();
}
export default function Mail28() {
  const { orgId, uid } = useOrgQueryScope(),
    hidden = useHubPrivacy();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  if (!uid || hidden)
    return (
      <p className="p-6">
        {hidden ? 'Dados protegidos pelo modo privacidade.' : 'Entre com a conta da sua equipe.'}
      </p>
    );
  return (
    <Workspace
      key={orgId + ':' + uid}
      mail={pathname === '/mail'}
      params={new URLSearchParams(search)}
      nav={navigate}
    />
  );
}
function Workspace({
  mail,
  params,
  nav,
}: {
  mail: boolean;
  params: URLSearchParams;
  nav: (s: string) => void;
}) {
  const { isOwner } = useOrgQueryScope();
  const [brands, set] = useState<Item[]>(),
    [error, warn] = useState(''),
    [adding, add] = useState(false);
  const {brandId,selectBrand,refreshBrands}=useProductContext()
  const brand = brands?.find((b) => b.id === (params.get('brand')||brandId)) || brands?.[0];
  const role = brand?.role || (isOwner ? 'owner' : 'none');
  const restricted = role === 'analyst' || role === 'editor';
  const canSee = (t: string) =>
    t === 'Visão geral' ||
    isOwner ||
    (!['Permissões', 'Preferências', 'Receita', 'Entregabilidade', 'Conexões', 'Respostas'].includes(t) &&
      (role === 'manager' || (role === 'editor' && editor.slice(0, 5).includes(t))));
  const request = params.get('tab') || 'Visão geral';
  const tab = canSee(request) ? request : 'Visão geral';
  const scope =
    tab === 'Visão geral'
      ? 'summary'
      : tab === 'Preferências'
        ? 'preferences'
        : tab === 'Jornadas'
          ? 'journeys'
          : tab === 'Captação'
            ? 'capture'
            : audience.includes(tab)
              ? 'audience'
              : tab === 'Calendário'
                ? 'library'
                : editor.includes(tab) || tab === 'Simulador'
                  ? 'editor'
                  : 'none';
  const path = (id: string, t: string, m = mail) =>
    (m ? '/mail?' : '/audience?') + new URLSearchParams({ brand: id, tab: t });
  const go = (t: string) => nav(path(brand?.id || '', t));
  useEffect(() => {
    const reload=()=>api({ op: 'brands' })
      .then((r) => set(r.items))
      .catch((e) => warn(e.message));
    void reload();
    window.addEventListener('brandsChanged',reload);
    return ()=>window.removeEventListener('brandsChanged',reload)
  }, []);
  const Icon = mail ? Mail : Users;
  return (
    <div className="mail28 mx-auto max-w-7xl space-y-5 p-4 md:p-8">
      <header className="flex flex-wrap items-center gap-3">
        <Icon className="text-primary-400" />
        <h1 className="text-2xl font-bold">{mail ? 'E-mail' : 'Audiência'}</h1>
        <Link className="mr-auto" to={path(brand?.id || '', 'Visão geral', !mail)}>
          {mail ? 'Audiência' : 'E-mail'} <ArrowUpRight size={15} className="inline" />
        </Link>
        {brand && (
          <HubSelect
            aria-label="Marca"
            value={brand.id}
            onChange={(e) => {if(isOwner)selectBrand(e.target.value);nav(path(e.target.value, 'Visão geral'))}}
          >
            {brands?.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </HubSelect>
        )}
        {isOwner && brand && <button onClick={() => add(!adding)}>{adding ? 'Fechar' : '+ Marca'}</button>}
      </header>
      {isOwner && brands && <BrandActions key={brand?.id} brand={brand}/>}
      {error && <p role="alert">{error}</p>}
      {!brands && !error && <p role="status">Carregando marcas…</p>}
      {!isOwner && brands?.length === 0 && <p>Nenhuma marca liberada. Peça acesso ao proprietário.</p>}
      {isOwner && (adding || brands?.length === 0) && (
        <form
          className="hub-panel grid gap-4 p-5 sm:grid-cols-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(e.currentTarget));
            try {
              const b = await api({ ...data, op: 'brand' });
              set([...(brands || []), b]);void refreshBrands();
              add(false);
              warn('');
              nav(path(b.id, 'Visão geral'));
            } catch {
              warn('Confira a marca e o e-mail do remetente.');
            }
          }}
        >
          <h2 className="sm:col-span-2">Cadastrar marca</h2>
          {Object.entries({
            name: 'Marca',
            domain: 'Domínio',
            niche: 'Nicho',
            sender: 'E-mail do remetente',
            color: 'Cor principal',
          }).map(([k, label]) => (
            <label key={k}>
              {label}
              <input
                required
                type={k === 'color' ? 'color' : k === 'sender' ? 'email' : 'text'}
                defaultValue={k === 'color' ? '#00bba1' : ''}
                name={k}
              />
            </label>
          ))}
          <button>Salvar marca</button>
        </form>
      )}
      {brand && (
        <Area
          key={brand.id + scope}
          {...{ brand, mail, tab, go, role, canSee, scope, restricted }}
          change={async (data) => {
            const updated = await api({ ...data, brandId: brand.id });
            void refreshBrands();set((prev) => prev?.map((x) => (x.id === updated.id ? updated : x)));
          }}
        />
      )}
    </div>
  );
}
function Area({
  role,
  canSee,
  scope,
  restricted,
  change,
  brand,
  mail,
  tab,
  go,
}: {
  role: string;
  canSee: (t: string) => boolean;
  scope: string;
  restricted: boolean;
  change: (data: object) => Promise<void>;
  brand: Item;
  mail: boolean;
  tab: string;
  go: (s: string) => void;
}) {
  const [items, set] = useState<Item[]>(),
    [error, warn] = useState('');
  const [metrics, count] = useState<Record<string, number>>();
  const seq = useRef(0);
  async function reload() {
    const n = ++seq.current;
    if (scope === 'none') {
      set([]);
      return;
    }
    if (scope === 'summary') {
      const r = await api({ op: 'summary', brandId: brand.id });
      if (n !== seq.current) return;
      count(r.summary);
      set(r.items);
      warn('');
      return;
    }
    let cursor = null;
    const rows: Item[] = [];
    do {
      const r = await api({ op: 'list', scope, brandId: brand.id, cursor });
      if (n !== seq.current) return;
      rows.push(...r.items);
      cursor = r.cursor;
    } while (cursor);
    set(rows);
    warn('');
  }
  useEffect(() => {
    reload().catch((e) => warn(e.message));
    return () => {
      seq.current++;
    };
  }, []);
  async function mutate(data: object) {
    try {
      const r = await api({ ...data, brandId: brand.id });
      set((previous) => [...(previous || []).filter((x) => x.id !== r.id), ...(r.saved ? [r.saved] : [])]);
      warn('');
      return r.id;
    } catch (e) {
      warn('Operação incompleta. Atualize e confira os registros antes de repetir.');
      throw e;
    }
  }
  const ctx: Ctx = {
    brand,
    items: items || [],
    role,
    go,
    reload,
    save: (row) => mutate({ op: 'save', rows: [row] }),
    remove: (id) => mutate({ op: 'remove', id }),
    batch: async (rows) => {
      try {
        for (let i = 0; i < rows.length; i += 100)
          await api({ op: 'save', brandId: brand.id, rows: rows.slice(i, i + 100) });
      } finally {
        await reload();
      }
    },
  };
  const group = Object.keys(groups).find((k) => groups[k].includes(tab));
  const buttons = (tabs: string[], primary = false) => (
    <nav className="flex flex-wrap gap-1">
      {tabs.filter(canSee).map((t) => (
        <button
          key={t}
          aria-pressed={primary && mail && group ? group === t : tab === t}
          onClick={() => go(primary && mail ? groups[t]?.find(canSee) || t : t)}
        >
          {t}
        </button>
      ))}
    </nav>
  );
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 text-sm text-text-muted">
        <span style={{ color: brand.color }}>●</span>
        {brand.niche} · {brand.sender}
        <span className="ml-auto">
          <ShieldCheck size={15} className="inline" /> Envios bloqueados
        </span>
      </div>
      {buttons(
        ['Visão geral', ...(mail ? Object.keys(groups) : audience), 'Conexões', 'Preferências', 'Permissões'],
        true,
      )}
      {mail && group && groups[group].length > 1 && buttons(groups[group])}
      {error && (
        <p role="alert">
          {error} <button onClick={() => reload().catch((e) => warn(e.message))}>Atualizar</button>
        </p>
      )}
      {!items ? (
        !error && <p role="status">Consultando registros…</p>
      ) : (
        <div key={tab} className="space-y-4">
          {tab === 'Permissões' ? (
            <BrandAccess {...{ brand, change }} />
          ) : tab === 'Receita' ? (
            <Revenue brandId={brand.id} />
          ) : tab === 'Preferências' ? (
            <Preferences ctx={ctx} />
          ) : audience.includes(tab) ? (
            <Audience ctx={ctx} tab={tab} />
          ) : editor.includes(tab) ? (
            <Editor ctx={ctx} tab={tab} />
          ) : tab === 'Jornadas' ? (
            <Journey ctx={ctx} />
          ) : (
            <Report {...{ ctx, mail, tab, metrics, restricted }} />
          )}
        </div>
      )}
    </>
  );
}
function Report({
  ctx,
  mail,
  tab,
  metrics,
  restricted,
}: {
  ctx: Ctx;
  mail: boolean;
  tab: string;
  metrics?: Record<string, number>;
  restricted: boolean;
}) {
  const { items, go } = ctx;
  const contacts = items.filter((x) => x.kind === 'contact'),
    confirmed = contacts.filter((x) => x.status === 'confirmed').length;
  const campaigns = items.filter((x) => x.kind === 'campaign');
  const [v, set] = useState([confirmed, 98, 4, 5, 49.9, 0, 0]);
  const orders = (v[0] * v[1] * v[2] * v[3]) / 1e6;
  const money = (x: number) => x.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  if (tab === 'Simulador')
    return (
      <section className="hub-panel p-5 space-y-5">
        <h2>Projeção de campanha</h2>
        <p>Cenário hipotético · sem envio</p>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            'Destinatários',
            'Entrega (%)',
            'Cliques por entrega (%)',
            'Conversão por clique (%)',
            'Preço (R$)',
            'Custo por venda (R$)',
            'Custos fixos (R$)',
          ].map((l, i) => (
            <label key={l}>
              {l}
              <input
                type="number"
                min="0"
                step="any"
                value={v[i]}
                onChange={(e) =>
                  set(
                    v.map((x, j) =>
                      i !== j ? x : Math.min(i > 0 && i < 4 ? 100 : 1e9, Math.max(0, +e.target.value)),
                    ),
                  )
                }
              />
            </label>
          ))}
        </div>
        <h2>
          {orders.toFixed(1)} pedidos · Receita {money(orders * v[4])}
        </h2>
        <p>Resultado estimado após custos informados {money(orders * (v[4] - v[5]) - v[6])}</p>
      </section>
    );
  if (['Conexões', 'Respostas', 'Entregabilidade'].includes(tab))
    return (
      <section className="hub-panel space-y-3 p-5">
        <h2>{tab}</h2>
        {tab === 'Entregabilidade' && <DomainCheck brand={ctx.brand} />}
        <p>Ativação pendente · nenhum envio ou recebimento habilitado.</p>
        {(tab === 'Respostas'
          ? ['Chatwoot · mensagens recebidas']
          : tab === 'Entregabilidade'
            ? ['Confirmação dupla', 'Descadastro e supressões', 'Retornos de entrega e denúncias']
            : [
                'Listmonk · campanhas',
                'Amazon SES · entrega',
                'Reacher · verificação',
                'n8n · jornadas',
                'Chatwoot · respostas',
                'DaVinci e JEV · sugestões',
                'CMS · artigos',
              ]
        ).map((x) => (
          <p className="flex flex-wrap justify-between gap-2" key={x}>
            {x}
            <span className="text-text-muted">Não verificado</span>
          </p>
        ))}
        <Link to="/operations?tab=connections">Central de IA e conexões →</Link>
      </section>
    );
  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Object.entries(
          metrics || {
            Contatos: contacts.length,
            Confirmados: confirmed,
            Campanhas: campaigns.length,
            'Em revisão': campaigns.filter((x) => x.status === 'review').length,
          },
        ).map(([label, n]) => (
          <div className="hub-panel p-4" key={label}>
            {label}
            <strong className="block text-3xl">{n}</strong>
          </div>
        ))}
      </div>
      {restricted ? (
        <p>
          Seu perfil permite consultar os indicadores da marca.
          {ctx.role === 'editor' && ' Edite o conteúdo em E-mail → Campanhas.'}
        </p>
      ) : (
        <>
          <section className="hub-panel space-y-4 p-5">
            <h2>{mail ? 'Planejar comunicação' : 'Organizar audiência'}</h2>
            {buttonsFor(mail).map((t) => (
              <button key={t} onClick={() => go(t)}>
                {t} ↗
              </button>
            ))}{' '}
            <Link to={mail ? '/funnels' : '/icp'}>{mail ? 'Funis' : 'Perfis de cliente ideal'} →</Link>
          </section>
          <h2>Atividade recente</h2>
          {!items.length && <p>Nenhum registro nesta marca.</p>}
          {items
            .slice()
            .sort((a, b) => b.updatedAt - a.updatedAt)
            .slice(0, 8)
            .map((i) => (
              <div key={i.id} className="flex flex-wrap justify-between gap-2">
                <span>{i.name}</span>
                <small>{new Date(i.updatedAt).toLocaleString('pt-BR')}</small>
              </div>
            ))}
        </>
      )}
    </>
  );
}
function buttonsFor(mail: boolean) {
  return mail ? ['Editor', 'Calendário', 'Simulador'] : ['Captação', 'Contatos', 'Segmentos'];
}
function DomainCheck({ brand }: { brand: Item }) {
  const [result, set] = useState<Record<string, string>>({});
  const [busy, wait] = useState(false);
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const selector = new FormData(e.currentTarget).get('selector');
        wait(true);
        try {
          const r = await api({ brandId: brand.id, op: 'dns', selector });
          set(r.records);
        } catch {
          set({ DNS: 'Consulta indisponível' });
        } finally {
          wait(false);
        }
      }}
    >
      <strong>Domínio do remetente · {brand.sender.split('@').pop()}</strong>
      <label className="block">
        Seletor DKIM (opcional)
        <input name="selector" maxLength={63} />
      </label>
      <button disabled={busy}>{busy ? 'Consultando…' : 'Consultar DNS'}</button>
      <div role="status">
        {Object.entries(result).map(([k, v]) => (
          <p key={k}>
            {k} · {v}
          </p>
        ))}
      </div>
      <small>A presença dos registros não confirma o alinhamento do domínio nem autoriza disparos.</small>
    </form>
  );
}
