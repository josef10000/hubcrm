import {inSegment, type Segment} from './context19'
import { useEffect, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Globe, Film, Layers, Plus, RefreshCw, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HubSelect } from '@/shared/components/HubSelect';
import { growthRequest } from '@/shared/growth/growthApi';
import { useOffers } from '@/hooks/queries/useCRMQueries';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { schemas, platforms, type Kind } from '@/shared/distribution';

const labels = {
  account: 'Contas',
  site: 'Sites',
  content: 'Conteúdos e DNA',
  publication: 'Publicações',
};
const names: Record<string, string> = {
  youtube: 'YouTube / Shorts',
  tiktok: 'TikTok',
  instagram: 'Instagram',
  facebook: 'Facebook',
  pinterest: 'Pinterest',
  kwai: 'Kwai',
  google: 'Google',
  linkedin: 'LinkedIn',
  x: 'X',
  threads: 'Threads',
  bluesky: 'Bluesky',
  mastodon: 'Mastodon',
  reddit: 'Reddit',
  snapchat: 'Snapchat',
  twitch: 'Twitch',
  telegram: 'Telegram',
  whatsapp: 'WhatsApp',
  discord: 'Discord',
  medium: 'Medium',
  tumblr: 'Tumblr',
  vk: 'VK',
  dailymotion: 'Dailymotion',
  vimeo: 'Vimeo',
  rumble: 'Rumble',
  spotify: 'Spotify',
  apple_podcasts: 'Apple Podcasts',
  google_business: 'Google Business',
  other: 'Outra plataforma',
};
const field = 'mt-1 block w-full rounded-xl border border-text-muted/20 bg-transparent px-3 py-2';
const button =
  'rounded-xl border border-current/15 px-3 py-2 text-sm hover:text-primary-400 disabled:opacity-40';
type Value = string | number | boolean | string[];
type Row = {
  id: string;
  name: string;
  revision: number;
  archived: boolean;
  platform?: string;
  accountId?: string;
  contentId?: string;
  verification?: string;
  latestMetrics?: Record<string, number | null>;
  observedAt?: number;
  nextSyncAt?: number;
  lastError?: string;
  [key: string]: unknown;
};
type List = {
  products?: { id: string; name: string }[];
  accounts: Row[];
  sites: Row[];
  contents: Row[];
  publications: Row[];
  partial: boolean;
};
const groups: Record<Kind, keyof List> = {
  account: 'accounts',
  site: 'sites',
  content: 'contents',
  publication: 'publications',
};
const blank = (kind: Kind): Record<string, Value> => ({
  id: crypto.randomUUID(),
  name: '',
  revision: 0,
  archived: false,
  ...(kind === 'account'
    ? {
        platform: 'youtube',
        enabled: false,
        permissions: [],
        credentialRef: '',
        handle: '',
        niche: '',
        productId: '',
        agentId: '',
      }
    : kind === 'site'
      ? {
          url: '',
          kind: 'blog',
          niche: '',
          productId: '',
          agentId: '',
          trackingEnabled: false,
        }
      : kind === 'content'
        ? {
            productId: '',
            niche: '',
            hook: '',
            durationSeconds: 0,
            narration: '',
            music: '',
            style: '',
            avatar: false,
            cta: '',
            costCents: 0,
          }
        : {
            contentId: '',
            accountId: '',
            remoteId: '',
            url: '',
            publishedAt: Date.now(),
            linkId: '',
          }),
});
export function PlatformLogo({ platform, size = 28 }: { platform: string; size?: number }) {
  return platforms.includes(platform as (typeof platforms)[number]) && platform !== 'other' ? (
    <img
      src={'/logos/platforms/' + platform + '.svg'}
      width={size}
      height={size}
      alt={names[platform] || platform}
      className="shrink-0 object-contain"
    />
  ) : (
    <Globe size={size} aria-label="Outra plataforma" />
  );
}
const date = (n: unknown) =>
  typeof n === 'number' && n > 0 ? new Date(n).toLocaleString('pt-BR') : 'Ainda não recebido';
export default function Distribution({ orgId,segment,niches }: { orgId: string;segment:Segment;niches:Map<string,string> }) {
  return <Workspace key={orgId} orgId={orgId} segment={segment} niches={niches} />;
}
function Workspace({ orgId,segment,niches }: { orgId: string;segment:Segment;niches:Map<string,string> }) {
  const storageKey = 'hub-distribution-filters:' + orgId;
  const [preferences] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || '{}') as Record<string, string>;
    } catch {
      return {} as Record<string, string>;
    }
  });
  const [kind, setKind] = useState<Kind>(
    Object.hasOwn(labels, preferences.kind) ? (preferences.kind as Kind) : 'account',
  );
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [accountState, setAccountState] = useState('');
  const [draft, setDraft] = useState<Record<string, Value> | null>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState(preferences.search || '');
  const [platform, setPlatform] = useState(
    platforms.includes(preferences.platform as (typeof platforms)[number]) ? preferences.platform : '',
  );
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ kind, search, platform }));
    } catch {
      /* Storage may be unavailable. */
    }
  }, [kind, search, platform, storageKey]);
  const { data: offers } = useOffers();
  const masked = useHubPrivacy();
  const list = useQuery({
    queryKey: ['distribution', orgId],
    queryFn: ({ signal }) => growthRequest<List>(orgId, 'distribution-list', undefined, {}, signal),
    staleTime: 30000,
    retry: 1,
  });
  const data = list.data;
  const rows = (data?.[groups[kind]] || []) as Row[];
  const shown = rows.filter(
    (row) =>
      (kind==='account'||kind==='site'||inSegment({
        productId:String(row.productId||data?.contents.find(c=>c.id===row.contentId)?.productId||''),
        channel:String(row.platform||data?.accounts.find(a=>a.id===row.accountId)?.platform||''),
        campaign:String(row.campaign||row.utmCampaign||'')
      },kind==='content'?{...segment,channel:'',campaign:''}:segment,niches)) &&
      (!platform ||
        (row.platform || data?.accounts.find((a) => a.id === row.accountId)?.platform) === platform) &&
      row.name.toLowerCase().includes(search.toLowerCase()) &&
      (kind !== 'account' || !accountState || accountStatus(row) === accountState),
  );
  const edit = (row: Row) => {
    setDraft(schemas[kind].parse(rowWithoutServer(row)));
    setStatus('');
  };
  function rowWithoutServer(row: Row) {
    const defaults = blank(kind);
    return Object.fromEntries(Object.keys(defaults).map((k) => [k, row[k] ?? defaults[k]]));
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft || busy) return;
    const input = schemas[kind].safeParse(draft);
    if (!input.success) {
      setStatus(input.error.issues.map((i) => i.path.join('.') + ' · ' + i.message).join(' / '));
      return;
    }
    setBusy(true);
    setStatus('');
    try {
      await growthRequest(orgId, 'distribution-save', {
        kind,
        record: input.data,
      });
      await list.refetch();
      setDraft(null);
      setStatus('Cadastro salvo. A conexão só será confirmada após verificação do worker.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Não foi possível salvar.');
    } finally {
      setBusy(false);
    }
  }
  async function toggleAccount(row: Row) {
    if (busy) return;
    setBusy(true);
    setStatus('');
    try {
      const record = schemas.account.parse({
        ...rowWithoutServer(row),
        enabled: !row.enabled,
      });
      await growthRequest(orgId, 'distribution-save', {
        kind: 'account',
        record,
      });
      await list.refetch();
      setStatus(
        record.enabled ? 'Conta habilitada para o próximo worker.' : 'Sincronização da conta pausada.',
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Não foi possível atualizar a conta.');
    } finally {
      setBusy(false);
    }
  }
  function patch(key: string, value: Value) {
    setDraft((old) => (old ? { ...old, [key]: value } : old));
  }
  const input = (key: string, label: string, type = 'text') => (
    <label className="block text-sm" key={key}>
      {label}
      <input
        className={field}
        type={type}
        min={type === 'number' ? 0 : undefined}
        maxLength={type === 'url' ? 2000 : 500}
        value={String(draft?.[key] ?? '')}
        onChange={(e) => patch(key, type === 'number' ? e.target.valueAsNumber : e.target.value)}
      />
    </label>
  );
  const choose = (key: string, label: string, options: { id: string; name: string }[]) => (
    <label className="block text-sm" key={key}>
      {label}
      <HubSelect
        className={field}
        value={String(draft?.[key] ?? '')}
        onChange={(e) => patch(key, e.target.value)}
      >
        <option value="">Escolha…</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </HubSelect>
    </label>
  );
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Canais, sites e distribuição</h2>
          <p className="mt-1 max-w-3xl text-sm text-text-muted">
            Organize cada perfil, blog e publicação. Um conteúdo pode ter várias distribuições, cada uma com
            sua origem e métricas.
          </p>
        </div>
        <button className={button} disabled={list.isFetching} onClick={() => void list.refetch()}>
          <RefreshCw size={15} className="inline mr-2" />
          Atualizar
        </button>
      </header>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(labels) as Kind[]).map((k) => (
          <button
            key={k}
            className={button + ' aria-pressed:text-primary-400 aria-pressed:bg-primary-500/10'}
            aria-pressed={kind === k}
            onClick={() => {
              setKind(k);
              setDraft(null);
              setStatus('');
              setPlatform('');
              setAccountState('');
            }}
          >
            {labels[k]}
          </button>
        ))}
      </div>
      {kind === 'account' && (
        <section className="space-y-3" aria-label="Situação das plataformas">
          <div className="flex flex-wrap gap-2">
            {[
              ['', 'Todas as contas'],
              ['operational', 'Em operação'],
              ['attention', 'Precisam de atenção'],
              ['paused', 'Pausadas'],
              ['archived', 'Arquivadas'],
            ].map(([value, label]) => (
              <button
                key={value}
                className={button + ' aria-pressed:text-primary-400'}
                aria-pressed={accountState === value}
                onClick={() => setAccountState(value)}
              >
                {label}
                {value && data
                  ? ` · ${data.accounts.filter((row) => accountStatus(row) === value).length}`
                  : ''}
              </button>
            ))}
          </div>
          <button
            className={button}
            aria-expanded={catalogOpen}
            aria-controls="distribution-platform-catalog"
            onClick={() => setCatalogOpen(!catalogOpen)}
          >
            {catalogOpen ? 'Recolher catálogo de plataformas' : 'Explorar plataformas disponíveis'}
          </button>
          {catalogOpen && (
            <div
              id="distribution-platform-catalog"
              className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7"
              aria-label="Catálogo de plataformas"
            >
              {platforms
                .filter((p) => p !== 'other')
                .map((p) => {
                  const registered = data?.accounts.filter((a) => a.platform === p && !a.archived) || [];
                  return (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={platform === p}
                      onClick={() => {
                        setPlatform(platform === p ? '' : p);
                        setSearch('');
                        setAccountState('');
                      }}
                      className="hub-panel flex min-w-0 items-center gap-3 px-3 py-4 text-left transition motion-safe:hover:-translate-y-0.5 aria-pressed:ring-1 aria-pressed:ring-primary-400"
                    >
                      <PlatformLogo platform={p} size={23} />
                      <span className="min-w-0">
                        <b className="block truncate text-xs">{names[p]}</b>
                        <small className="text-text-muted">
                          {registered.length ? `${registered.length} contas` : 'Disponível para cadastro'}
                        </small>
                      </span>
                    </button>
                  );
                })}
            </div>
          )}
        </section>
      )}
      {data?.partial && (
        <p role="alert">
          Lista parcial. Refine o cadastro ou arquive registros antigos para manter as consultas úteis.
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          aria-label="Pesquisar cadastros"
          placeholder="Pesquisar…"
          className={field + ' !mt-0 max-w-md'}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {(kind === 'account' || kind === 'publication') && (
          <HubSelect
            aria-label="Plataforma"
            className={field + ' !mt-0 w-auto'}
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
          >
            <option value="">Todas as plataformas</option>
            {platforms.map((p) => (
              <option key={p} value={p}>
                {names[p]}
              </option>
            ))}
          </HubSelect>
        )}
        <button
          className={button}
          onClick={() => {
            setDraft({
              ...blank(kind),
              ...(kind === 'account' && platform ? { platform } : {}),
            });
            setStatus('');
          }}
        >
          <Plus size={15} className="inline mr-1" />
          Novo cadastro
        </button>
      </div>
      {status && (
        <p role="status" className="break-words text-sm">
          {status}
        </p>
      )}
      {draft && (
        <form onSubmit={save} className="hub-panel space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">
              {draft.revision ? 'Editar' : 'Cadastrar'} · {labels[kind]}
            </h3>
            <button type="button" className={button} disabled={busy} onClick={() => setDraft(null)}>
              Fechar
            </button>
          </div>
          <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {input('name', 'Nome')}
            {kind === 'account' && (
              <>
                {choose(
                  'platform',
                  'Plataforma',
                  platforms.map((id) => ({ id, name: names[id] })),
                )}
                {input('handle', 'Identificador público do perfil')}
                {input('credentialRef', 'Nome da credencial no servidor')}
                {input('agentId', 'ID do agente responsável')}
                <label className="text-sm">
                  Permissões esperadas
                  <input
                    className={field}
                    placeholder="analytics.read, content.publish"
                    value={(draft.permissions as string[]).join(', ')}
                    onChange={(e) =>
                      patch(
                        'permissions',
                        e.target.value
                          .split(',')
                          .map((v) => v.trim())
                          .filter(Boolean),
                      )
                    }
                  />
                </label>
                <label className="text-sm">
                  <input
                    type="checkbox"
                    checked={!!draft.enabled}
                    onChange={(e) => patch('enabled', e.target.checked)}
                  />{' '}
                  Habilitar sincronização quando conectado
                </label>
              </>
            )}
            {kind === 'site' && (
              <>
                {input('url', 'Endereço HTTPS', 'url')}
                <label className="text-sm">
                  <input
                    type="checkbox"
                    checked={!!draft.trackingEnabled}
                    onChange={(e) => patch('trackingEnabled', e.target.checked)}
                  />{' '}
                  Registrar domínio e habilitar Hub Journey
                </label>
                {choose('kind', 'Tipo', [
                  { id: 'blog', name: 'Blog' },
                  { id: 'store', name: 'Loja' },
                  { id: 'page', name: 'Página de vendas' },
                  { id: 'other', name: 'Outro' },
                ])}
                {input('agentId', 'ID do agente responsável')}
              </>
            )}
            {(kind === 'account' || kind === 'site' || kind === 'content') && (
              <>
                {choose(
                  'productId',
                  'Produto principal',
                  data?.products || offers.map((o) => ({ id: o.id, name: o.name })),
                )}
                {input('niche', 'Nicho')}
              </>
            )}
            {kind === 'content' && (
              <>
                {input('hook', 'Gancho inicial')}
                {input('durationSeconds', 'Duração em segundos', 'number')}
                {input('narration', 'Tipo de narração')}
                {input('music', 'Música ou referência')}
                {input('style', 'Estilo visual')}
                {input('cta', 'Chamada para ação')}
                {!masked && input('costCents', 'Custo de produção em centavos', 'number')}
                <label className="text-sm">
                  <input
                    type="checkbox"
                    checked={!!draft.avatar}
                    onChange={(e) => patch('avatar', e.target.checked)}
                  />{' '}
                  Usa avatar
                </label>
              </>
            )}
            {kind === 'publication' && (
              <>
                {choose('contentId', 'Conteúdo original', data?.contents || [])}
                {choose('accountId', 'Conta de publicação', data?.accounts.filter((a) => !a.archived) || [])}
                {input('remoteId', 'ID real na plataforma')}
                {input('url', 'Link público da publicação', 'url')}
                {input('linkId', 'ID do link rastreável')}
                <label className="text-sm">
                  Data e hora da publicação
                  <input
                    required
                    type="datetime-local"
                    className={field}
                    value={new Date(
                      Number(draft.publishedAt) -
                        new Date(Number(draft.publishedAt)).getTimezoneOffset() * 60000,
                    )
                      .toISOString()
                      .slice(0, 16)}
                    onChange={(e) => patch('publishedAt', new Date(e.target.value).getTime())}
                  />
                </label>
              </>
            )}
            <label className="text-sm">
              <input
                type="checkbox"
                checked={!!draft.archived}
                onChange={(e) => patch('archived', e.target.checked)}
              />{' '}
              Arquivado
            </label>
          </fieldset>
          {kind === 'account' && (
            <p className="text-xs text-text-muted">
              Informe apenas o nome de referência da credencial. A autorização OAuth e os segredos serão
              configurados no servidor. As permissões listadas não substituem o consentimento na plataforma.
            </p>
          )}
          <button type="submit" className={button} disabled={busy}>
            {busy ? 'Salvando…' : 'Salvar cadastro'}
          </button>
        </form>
      )}
      {list.isPending ? (
        <p role="status">Consultando cadastros…</p>
      ) : list.isError ? (
        <button className={button} onClick={() => void list.refetch()}>
          Consulta indisponível · Tentar novamente
        </button>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {shown.map((row) => {
            const account = data?.accounts.find((a) => a.id === row.accountId);
            const brand = String(row.platform || account?.platform || 'other');
            return (
              <article className="hub-panel min-w-0 space-y-4 p-5" key={row.id}>
                <header className="flex items-start gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-current/10 bg-white/5">
                    {kind === 'account' || kind === 'publication' ? (
                      <PlatformLogo platform={brand} />
                    ) : kind === 'site' ? (
                      <Globe size={25} />
                    ) : (
                      <Film size={25} />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="break-words font-semibold">{row.name}</h3>
                    <p className="text-xs text-text-muted">
                      {row.archived
                        ? 'Arquivado'
                        : kind === 'content'
                          ? 'Conteúdo original'
                          : row.verification === 'verified'
                            ? 'Verificado pelo worker'
                            : 'Aguardando conexão e verificação'}
                    </p>
                  </div>
                  <button className={button} onClick={() => edit(row)}>
                    Editar
                  </button>
                </header>
                {kind === 'account' && (
                  <>
                    <button
                      type="button"
                      className={button}
                      disabled={busy}
                      onClick={() => void toggleAccount(row)}
                    >
                      {row.enabled ? 'Pausar sincronização' : 'Ativar sincronização'}
                    </button>
                    <p className="text-sm">
                      {names[brand]} · {String(row.handle || 'Sem identificador público')}
                    </p>
                    <p className="text-xs text-text-muted">
                      {String(row.niche || 'Nicho não definido')} ·{' '}
                      {row.enabled ? 'Sincronização habilitada' : 'Sincronização pausada'}
                    </p>
                  </>
                )}
                {kind === 'content' && (
                  <div className="space-y-2 text-sm">
                    <p>{String(row.hook || 'Gancho ainda não definido')}</p>
                    <p className="text-text-muted">
                      {[
                        row.durationSeconds ? String(row.durationSeconds) + ' s' : '',
                        row.narration,
                        row.style,
                        row.avatar ? 'Com avatar' : '',
                        row.cta,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    <p className="text-xs">
                      {data?.publications.filter((p) => p.contentId === row.id).length || 0} distribuições
                      cadastradas
                    </p>
                  </div>
                )}
                {typeof row.url === 'string' && row.url && (
                  <a
                    className="flex items-center gap-1 break-all text-sm text-primary-400"
                    href={String(row.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {String(row.url)}
                    <ArrowUpRight size={14} />
                  </a>
                )}
                {kind === 'site' && (
                  <div className="text-xs text-text-muted">
                    {row.trackingEnabled && row.trackingSiteId ? (
                      <>
                        <p>
                          Domínio registrado. Instale o trecho no blog ou página e execute a função após o
                          consentimento de análise. Ao revogar, chame HubJourney.revoke().
                        </p>
                        <pre className="my-3 max-h-52 overflow-auto whitespace-pre-wrap break-all rounded-lg border border-current/10 p-3">
                          {siteSnippet(row)}
                        </pre>
                        <button
                          className={button}
                          onClick={() => {
                            void navigator.clipboard.writeText(siteSnippet(row)).then(
                              () => setStatus('Trecho copiado.'),
                              () => setStatus('Não foi possível copiar. Selecione o trecho manualmente.'),
                            );
                          }}
                        >
                          Copiar instalação
                        </button>
                      </>
                    ) : (
                      <p>
                        Ative o rastreamento no cadastro para registrar o domínio e obter a instalação do Hub
                        Journey.
                      </p>
                    )}
                    <Link className="text-primary-400" to="/growth">
                      Abrir Crescimento →
                    </Link>
                  </div>
                )}
                {kind === 'publication' && (
                  <>
                    <p className="text-xs text-text-muted">
                      {data?.contents.find((c) => c.id === row.contentId)?.name || 'Conteúdo'} ·{' '}
                      {account?.name || 'Conta'} · {date(row.publishedAt)}
                    </p>
                    <div className="hub-metric-grid grid-cols-3">
                      {(['views', 'likes', 'clicks'] as const).map((metric, i) => (
                        <div className="hub-metric-tile" key={metric}>
                          <span data-hub-metric-label>{['Visualizações', 'Curtidas', 'Cliques'][i]}</span>
                          <b data-hub-metric-value>
                            {masked
                              ? '****'
                              : row.latestMetrics?.[metric] === null ||
                                  row.latestMetrics?.[metric] === undefined
                                ? '—'
                                : row.latestMetrics[metric]!.toLocaleString('pt-BR')}
                          </b>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-text-muted">
                      Recebido em {date(row.observedAt)} · Próxima consulta {date(row.nextSyncAt)}
                    </p>
                    <code className="block break-all rounded-xl border border-current/10 p-3 text-xs">
                      utm_source={brand}&amp;utm_medium=organic&amp;utm_content=
                      {row.id}
                    </code>
                    <p className="text-xs text-text-muted">
                      Use a publicação como UTM de conteúdo para relacionar as visitas. Links compartilhados
                      na bio podem identificar somente o perfil.
                    </p>
                  </>
                )}
                {row.lastError && (
                  <p role="alert" className="text-xs text-amber-500">
                    {row.lastError}
                  </p>
                )}
              </article>
            );
          })}
          {!shown.length && (
            <div className="hub-panel space-y-2 p-8">
              <Layers className="text-primary-400" />
              <h3 className="font-semibold">
                {rows.length ? 'Nenhum resultado com estes filtros' : onboarding[kind].title}
              </h3>
              <p className="max-w-xl text-sm text-text-muted">
                {rows.length
                  ? 'Limpe os filtros para voltar a ver seus cadastros.'
                  : onboarding[kind].description}
              </p>
              <button
                className={button}
                onClick={() => {
                  if (rows.length) {
                    setSearch('');
                    setPlatform('');
                    setAccountState('');
                  } else {
                    setDraft(blank(kind));
                    setStatus('');
                  }
                }}
              >
                {rows.length ? 'Limpar filtros' : onboarding[kind].action}
              </button>
            </div>
          )}
        </div>
      )}
      <p className="text-xs text-text-muted">
        A coleta das redes depende da API e das permissões de cada conta. A VPS executará as consultas na
        frequência indicada. Métricas ausentes permanecem sem valor até recebermos dados reais.
      </p>
    </div>
  );
}

function accountStatus(row: Row) {
  if (row.archived) return 'archived';
  if (!row.enabled) return 'paused';
  return row.verification === 'verified' && !row.lastError ? 'operational' : 'attention';
}
const onboarding = {
  account: {
    title: 'Sua distribuição começa com uma conta',
    description:
      'Cadastre um perfil e seu nicho. Depois, configure a credencial no servidor e habilite a coleta. Uma conta só aparece em operação após a verificação real.',
    action: 'Cadastrar primeira conta',
  },
  site: {
    title: 'Acompanhe o caminho até seu produto',
    description:
      'Adicione o blog ou página, vincule o produto e ative o rastreamento. O cadastro fornece o código para instalar após o consentimento do visitante.',
    action: 'Cadastrar primeiro site',
  },
  content: {
    title: 'Uma ideia, várias distribuições',
    description:
      'Registre o conteúdo original, seu produto e a chamada principal. Cada publicação poderá apontar para essa mesma origem.',
    action: 'Criar primeiro conteúdo',
  },
  publication: {
    title: 'Conecte a publicação ao conteúdo original',
    description:
      'Cadastre antes uma conta e um conteúdo. Depois, informe o link ou identificador da publicação para receber métricas quando o conector estiver disponível.',
    action: 'Cadastrar publicação',
  },
};

function siteSnippet(row: Row) {
  const options = {
    siteId: row.trackingSiteId,
    productId: row.productId,
    endpoint: location.origin + '/api/public_checkout?action=track&siteId=' + row.trackingSiteId,
    consent: true,
  };
  return (
    '<script src="' +
    location.origin +
    '/assets/hub-journey.js"></script>\n<script>\nfunction iniciarJornadaAposConsentimento(){\n HubJourney.init(' +
    JSON.stringify(options, null, 2) +
    ');\n}\n</script>'
  );
}
