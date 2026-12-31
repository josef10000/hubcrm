import { metricMotion } from '@shared/motion/hubMotion';
import FiscalBridge188 from '@/shared/components/FiscalBridge188';
import {useProductContext} from '@/shared/context26';
import { usePermissions } from '@auth';
import { Drawer } from '@/shared/experience/Drawer';
import '@/shared/experience/experience.css';
import { company, inSegment, type Segment } from './context19';
import { lazy, Suspense, useState } from 'react';
import { BusinessNavigation } from './BusinessNavigation';
import { businessSections as sections, businessTabs as tabs, selectedBusinessTab } from './businessCatalog';
import { Link, useSearchParams, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { useOffers } from '@/hooks/queries/useCRMQueries';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { growthRequest } from '@/shared/growth/growthApi';
import { HubSelect } from '@/shared/components/HubSelect';
const ProductHealth = lazy(() => import('./dna15/ProductHealth'));
const Studio = lazy(() => import('./living17/Studio'));
const Sandbox = lazy(() => import('./lab15/Sandbox'));
const Briefing = lazy(() => import('./lab15/Briefing'));
const Strategy = lazy(() => import('./strategy14/Strategy'));
const Scenario = lazy(() => import('./Scenario').then((m) => ({ default: m.Scenario })));
const Experiments = lazy(() => import('./Experiments'));
const Automations = lazy(() => import('./Automations'));
const Distribution = lazy(() => import('./Distribution'));
const HubLinks = lazy(() => import('./HubLinks'));
const DigitalAssets = lazy(() => import('./DigitalAssets'));
const DependencyMap = lazy(() => import('./DependencyMap'));
const DecisionCenter = lazy(() => import('./DecisionCenter'));
const Vault = lazy(() => import('./Vault'));
const Insights = lazy(() => import('./Insights'));

import InvestmentRadar from './InvestmentRadar';

export type Sale = {
  productId?: string;
  campaign?: string;
  niche?: string;
  id: string;
  at: number;
  origin: string;
  channel: string;
  product: string;
  cents: number;
  status: string;
  estimated: boolean;
};
type Report = {
  sales: Sale[];
  partial: boolean;
  invalid: number;
  duplicates: number;
  tracking: { backend: string; dailyLimit: number };
  readAt: number;
};
const day = (ms: number) => new Date(ms - 10800000).toISOString().slice(0, 10);
const sources = ['Digital', 'Físico', 'Afiliado'];
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const target = (origin: string) =>
  origin === 'Físico' ? '/ecommerce' : origin === 'Digital' ? '/finance' : '/growth';
// Keep attribution filters only for the current signed-in page lifetime.
const PriorityDrawer=lazy(()=>import('./intelligence26/PriorityDrawer'));
const segments = new Map<string, Segment>();
export default function BusinessView() {
  const { orgId, uid } = useOrgQueryScope();
  const scope = JSON.stringify([orgId, uid]);
  return <BusinessWorkspace key={scope} scope={scope} />;
}
function BusinessWorkspace({ scope }: { scope: string }) {
  const { orgId, uid, isOwner } = useOrgQueryScope();
  const { hasPermission } = usePermissions();
  const privateMode = useHubPrivacy();
  const { data: offers, isPending, isError } = useOffers();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const active = selectedBusinessTab(params.get('tab'));
  const section = sections[active];
  const [detail, showDetail] = useState<string>();
  const [days, setDays] = useState(1);
  const [filter, setFilter] = useState('');
  const [shown, setShown] = useState(30);
  const [priority,setPriority]=useState(false);
  const {productId,setProductId}=useProductContext();
  const [local,setLocal]=useState('');
  const [savedSegment, setSegment] = useState<Segment>(() => segments.get(scope) || company);
  const [expanded, expand] = useState(false);
  const segment={...savedSegment,productId:productId||local};
  const product = segment.productId;
  const update = (next: Segment) => {
    const shared=offers?.some(o=>o.id===next.productId);
    setProductId(shared?next.productId:'');
    setLocal(shared?'':next.productId);
    segments.set(scope, next);
    setSegment(next);
    setFilter('');
    setShown(30);
  };
  const setProduct = (productId: string) => update({ ...segment, productId });
  const scoped = Object.values(segment).some(Boolean);
  const now = Date.now();
  const from = day(now - (days - 1) * 86400000),
    to = day(now);
  const report = useQuery({
    queryKey: ['business', orgId, uid, from, to],
    queryFn: ({ signal }) => growthRequest<Report>(orgId!, 'business', undefined, { from, to }, signal),
    enabled: !!orgId && isOwner && [0, 2, 3, 15].includes(active),
    staleTime: 90000,
    refetchInterval: 180000,
    retry: 1,
  });
  if (!isOwner || !orgId)
    return <p className="p-6">Consolidação disponível para o proprietário da organização.</p>;
  const data = report.data;
  const all = data?.sales || [];
  const names = new Map(offers.map((o) => [o.id, o.name]));
  const niches = new Map(offers.map((o) => [o.id, o.productConfig?.businessNiche || '']));
  for (const sale of all)
    if (sale.productId) {
      if (!names.has(sale.productId)) names.set(sale.productId, sale.product);
      if (sale.niche && !niches.get(sale.productId)) niches.set(sale.productId, sale.niche);
    }
  const rows = all.filter((item) => inSegment(item, segment, niches));
  const contextFields = [
    ['niche', 'Nicho', [...niches.values(), ...all.map((s) => s.niche)]],
    ['productId', 'Produto', [...names.keys()]],
    ['campaign', 'Campanha', all.map((s) => s.campaign)],
    ['channel', 'Canal', all.map((s) => s.channel)],
  ] as const;
  const matchingOffers = offers.filter(
    (o) => (!segment.niche || niches.get(o.id) === segment.niche) && (!product || product === o.id),
  );

  const filtered = rows.filter((s) => !filter || s.origin === filter);
  const amount = (items: Sale[]) =>
    privateMode ? '****' : money.format(items.reduce((sum, s) => sum + s.cents, 0) / 100);
  const sale = active === 0 && !privateMode && detail ? filtered.find((row) => row.id === detail) : undefined;
  const selected = matchingOffers[0];
  const checks = matchingOffers.map((o) => {
    const c = o.productConfig;
    return {
      id: o.id,
      name: o.name,
      tasks: [
        ['Oferta ativa', o.active],
        ['Preço', o.price > 0],
        ['Nicho', c?.businessNiche],
        ['ICP', o.icpId],
        ['Página de vendas', c?.salesPageUrl],
        [
          'Checkout',
          c?.externalCheckoutUrl ||
            (o.active && o.displayContext !== 'INTERNAL' && o.displayContext !== 'PORTAL'),
        ],
        ['Entrega', c?.deliveryUrl || c?.appUrl || c?.instructions],
        ['Funil', c?.linkedFunnelId],
        ['Suporte', c?.supportUrl],
      ] as const,
    };
  });
  const pending = checks.filter((c) => c.tasks.some((t) => !t[1]));
  const missing = rows.filter((s) => s.channel === 'Sem origem').length;
  const refunds = rows.filter((s) => ['returned', 'chargeback', 'refunded'].includes(s.status)).length;
  const recommendations = [
    [missing, 'pedidos sem origem', 'Revise as UTMs e os vínculos das campanhas.', '/growth'],
    [refunds, 'devoluções ou estornos', 'Confira os estornos antes de aumentar o investimento.', '/finance'],
    [pending.length, 'ofertas com dados incompletos', 'Revise o checklist antes de publicar.', '/products'],
    [
      rows.filter((s) => s.estimated).length,
      'datas de pagamento estimadas',
      'Confira a data de criação dos pedidos antigos.',
      '/ecommerce',
    ],
    [
      data?.invalid,
      'registros inválidos',
      'Confira os valores de origem antes de fechar o período.',
      '/finance',
    ],
    [data?.duplicates, 'pagamentos repetidos', 'Confira os identificadores antes de conciliar.', '/finance'],
  ] as const;
  const selectTool = (index: number) => {
    showDetail(undefined);
    expand(false);
    if (index === active) return;
    const next: Record<string, string> = { tab: tabs[index] };
    if (index === 19 && product)
      next[offers.some((o) => o.id === product) ? 'offerId' : 'physicalId'] = product;
    setParams(next, { state: { previousBusinessTab: tabs[active] } });
  };
  const previous = location.state?.previousBusinessTab;
  const back = typeof previous === 'string' && tabs.includes(previous as (typeof tabs)[number]);
  const priorities = data
    ? [5, 4, 1, 0, 3, 2]
        .map((i) => recommendations[i])
        .filter(([count]) => count)
        .slice(0, 3)
    : [];
  return (
    <main className="mx-auto w-full max-w-6xl p-4 pb-28 text-text-main md:p-8 md:pb-28">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {back ? (
            <button type="button" className="text-xs text-primary-400" onClick={() => navigate(-1)}>
              ← Voltar para {sections[selectedBusinessTab(previous)]}
            </button>
          ) : active === 15 ? (
            <Link to="/" className="text-xs text-primary-400">
              ← Visão Geral
            </Link>
          ) : (
            <Link to="/business" className="text-xs text-primary-400">
              ← Visão geral da Central
            </Link>
          )}
          <h1 className="text-2xl font-bold">Negócios</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          {hasPermission('VIEW_REPORTS') && <Link to="/analytics" className="text-primary-400">Resultados →</Link>}
          {hasPermission('MANAGE_SETTINGS') && [8,11,15].includes(active) && <details className="text-xs">
            <summary className="cursor-pointer">Configurar operação</summary>
            <div className="flex flex-wrap gap-3 py-2">
              <Link to="/admin?tab=sales">Canais de venda</Link>
              <Link to="/admin?tab=operations">Fluxos e rotinas</Link>
            </div>
          </details>}
        <Link to="/operations" className="text-sm">
          Operações e agentes →
        </Link>
        </div>
      </header>
      <BusinessNavigation
        key={uid + ':' + orgId}
        scope={`${uid}:${orgId}`}
        active={active}
        onChange={selectTool}
      />
      {[0, 1, 2, 3, 11, 12, 15].includes(active) && (
        <div className="my-4 border-t border-current/10 pt-3">
          {!privateMode && (
            <>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <button
                  type="button"
                  className="rounded-xl border border-current/15 px-3 py-2 text-primary-400 [overflow-wrap:anywhere]"
                  aria-expanded={expanded}
                  onClick={() => expand(!expanded)}
                >
                  {scoped
                    ? [segment.niche, names.get(product) || product, segment.campaign, segment.channel]
                        .filter(Boolean)
                        .join(' · ')
                    : 'Empresa inteira'}{' '}
                  ⌄
                </button>
                {product && (
                  <>
                    <Link className="text-primary-400" to={'/funnels?productId=' + encodeURIComponent(product)}>
                      Funis do produto ↗
                    </Link>
                    {offers.some((o) => o.id === product) && (
                      <Link
                        className="text-primary-400"
                        to={'/products?context=' + encodeURIComponent(product)}
                      >
                        Oportunidades ↗
                      </Link>
                    )}
                  </>
                )}
                {scoped && (
                  <>
                    <button type="button" onClick={() => update(company)}>
                      Limpar filtros
                    </button>
                    <small className="text-text-muted">
                      {[0, 2, 3, 15].includes(active)
                        ? 'Vendas filtradas · auditoria global'
                        : active === 12
                          ? 'Links filtrados'
                          : active === 11
                            ? 'Filtro em conteúdos e publicações, conforme a atribuição disponível'
                            : active === 1
                              ? 'Filtro por produto e nicho'
                              : 'Visão geral da empresa · filtros preservados'}
                    </small>
                  </>
                )}
              </div>
              {expanded && (
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {contextFields
                    .filter(([key]) => active !== 1 || key === 'productId' || key === 'niche')
                    .map(([key, label, options]) => (
                      <label key={key} className="min-w-0 text-xs text-text-muted">
                        {label}
                        <HubSelect
                          className="mt-1 w-full"
                          value={segment[key]}
                          onChange={(e) => update({ ...segment, [key]: e.target.value })}
                        >
                          <option value="">Todos</option>
                          {[...new Set([...options, segment[key]])].filter(Boolean).map((v) => (
                            <option key={v} value={v}>
                              {key === 'productId' ? names.get(v!) || v : v}
                            </option>
                          ))}
                        </HubSelect>
                      </label>
                    ))}
                  {active !== 1 && (
                    <p className="col-span-full text-xs text-text-muted">
                      Campanhas e canais vêm das vendas identificadas no período. Para ampliar a lista, abra
                      Vendas.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
      {!privateMode && [0, 15, 1, 2].includes(active) && (
        <FiscalBridge188 ids={product ? [product] : segment.niche ? matchingOffers.map(o => o.id) : undefined} />
      )}
      <div className="mt-4 min-w-0">
        {active === 15 ? (
          <section className="space-y-6" aria-label="Visão geral da Central">
            {priority&&!privateMode&&<Suspense fallback={<span role="status">Abrindo pendências…</span>}><PriorityDrawer selected={product} onClose={()=>setPriority(false)}/></Suspense>}
            <h2 className="text-xl font-semibold">O que merece atenção</h2>
            <div className="grid gap-3 md:grid-cols-3">
              <button
                type="button"
                onClick={() => privateMode ? selectTool(selectedBusinessTab('decisoes')) : setPriority(true)}
                className="hub-panel min-w-0 p-4 text-left [overflow-wrap:anywhere] hover:border-primary-400/40"
              >
                <span className="text-xs text-text-muted">DECISÕES</span>
                <strong className="mt-3 block text-lg">Revisar pendências →</strong>
                <span className="mt-2 block text-sm text-text-muted">Aprovações, riscos e oportunidades.</span>
              </button>
              <button
                type="button"
                onClick={() => selectTool(selectedBusinessTab('saude'))}
                className="hub-panel min-w-0 p-4 text-left [overflow-wrap:anywhere] hover:border-primary-400/40"
              >
                <span className="text-xs text-text-muted">SAÚDE DOS DADOS</span>
                <strong className="mt-3 block text-lg">
                  {report.isPending
                    ? 'Consultando…'
                    : report.isError
                      ? 'Consulta indisponível'
                      : data?.partial || priorities.length || isError || isPending
                        ? 'Verificar registros'
                        : 'Verificações em dia'}{' '}
                  →
                </strong>
                <span className="mt-2 block text-sm text-text-muted">
                  {data
                    ? `Consulta às ${new Date(data.readAt).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`
                    : 'Cobertura do período atual'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => selectTool(selectedBusinessTab('vendas'))}
                className="hub-panel min-w-0 p-4 text-left [overflow-wrap:anywhere] hover:border-primary-400/40"
              >
                <span className="text-xs text-text-muted">VENDAS</span>
                <strong className="mt-3 block text-lg">
                  {report.isPending ? 'Consultando…' : report.isError ? 'Consulta indisponível' : amount(rows)}{' '}
                  →
                </strong>
                <span className="mt-2 block text-sm text-text-muted">
                  {data && !privateMode
                    ? `${rows.length} registros · ${days === 1 ? 'Hoje' : days + ' dias'}`
                    : 'Abrir resultados comerciais'}
                </span>
              </button>
            </div>
            {priorities.length > 0 && (
              <section aria-label="Prioridades" className="divide-y divide-current/10">
                <h3 className="pb-2 font-semibold">Por onde começar</h3>
                {priorities.map(([count, title, advice, url]) => (
                  <Link
                    key={title}
                    to={url}
                    className="flex items-center justify-between gap-3 py-3 text-sm hover:text-primary-400"
                  >
                    <span>
                      <strong>
                        {privateMode ? '****' : count} {title}
                      </strong>
                      <span className="block text-text-muted">{advice}</span>
                    </span>
                    <span aria-hidden="true">→</span>
                  </Link>
                ))}
              </section>
            )}
            {!privateMode && (
              <InvestmentRadar
                rows={rows}
                days={days}
                setDays={(value) => {
                  setDays(value);
                  setShown(30);
                }}
                loading={report.isPending}
                unavailable={report.isError}
                partial={Boolean(data?.partial || data?.invalid || data?.duplicates)}
              />
            )}
          </section>
        ) : active === 3 ? (
          <Suspense fallback={<p role="status">Abrindo decisões…</p>}>
            <DecisionCenter
              orgId={orgId}
              products={checks.map((c) => ({
                id: c.id,
                name: c.name,
                missing: c.tasks.filter((t) => !t[1]).map((t) => t[0]),
              }))}
              sales={rows}
              quality={
                data ? { invalid: data.invalid, duplicates: data.duplicates, partial: data.partial } : undefined
              }
              masked={privateMode}
            />
          </Suspense>
        ) : active >= 19 ? (
          <Suspense fallback={<p role="status">Abrindo {section}…</p>}>
            {privateMode ? (
              <p>**** · Modo privacidade</p>
            ) : active === 23 ? (
              <Studio key={orgId + uid} orgId={orgId} uid={uid || ''} offers={offers} />
            ) : active === 21 ? (
              <Sandbox />
            ) : active === 22 ? (
              <Briefing key={orgId + uid + params.toString()} orgId={orgId} uid={uid || ''} />
            ) : (
              <ProductHealth
                key={orgId + uid}
                orgId={orgId}
                uid={uid || ''}
                mode={active === 19 ? 'dna' : 'qualidade'}
              />
            )}
          </Suspense>
        ) : active >= 16 ? (
          <Suspense fallback={<p role="status">Abrindo {section}…</p>}>
            {privateMode ? (
              <p>**** · Modo privacidade</p>
            ) : (
              <Strategy key={orgId + uid} orgId={orgId} uid={uid || ''} mode={tabs[active]} offers={offers} />
            )}
          </Suspense>
        ) : active >= 4 ? (
          <Suspense fallback={<p role="status">Abrindo {section}…</p>}>
            {active === 11 ? (
              <Distribution orgId={orgId} segment={segment} niches={niches} />
            ) : active === 12 ? (
              <HubLinks orgId={orgId} segment={segment} niches={niches} />
            ) : active === 13 ? (
              <DigitalAssets orgId={orgId} />
            ) : active === 14 ? (
              <DependencyMap orgId={orgId} />
            ) : active === 4 ? (
              <Scenario masked={privateMode} />
            ) : active === 8 ? (
              <Automations orgId={orgId} />
            ) : active === 9 ? (
              <Vault orgId={orgId} />
            ) : active === 10 ? (
              <Experiments orgId={orgId} />
            ) : (
              <Insights key={orgId + uid + section} orgId={orgId} mode={tabs[active]} masked={privateMode} />
            )}
          </Suspense>
        ) : section === sections[1] ? (
          <section className="hub-panel space-y-4 p-5">
            <h2 className="font-semibold">Preparação do lançamento</h2>
            <div className="flex flex-wrap gap-4 text-sm text-primary-400">
              <Link to={'/funnels?idea=' + encodeURIComponent(selected?.name || '')}>
                Iniciar pipeline no Arquiteto →
              </Link>
              <a href="/ideas-studio?view=radar" target="_blank" rel="noopener noreferrer">
                Radar de oportunidades ↗
              </a>
              <a href="/ideas-studio?view=memory" target="_blank" rel="noopener noreferrer">
                Memória empresarial ↗
              </a>
            </div>
            {isError ? (
              'Catálogo indisponível'
            ) : isPending ? (
              'Carregando ofertas…'
            ) : !selected ? (
              scoped ? (
                <button onClick={() => update(company)}>Nenhuma oferta neste recorte · Limpar filtros</button>
              ) : (
                <Link to="/offers">Cadastrar primeira oferta →</Link>
              )
            ) : (
              <>
                <HubSelect aria-label="Oferta" value={selected.id} onChange={(e) => setProduct(e.target.value)}>
                  {offers.map((o) => (
                    <option value={o.id} key={o.id}>
                      {o.name}
                    </option>
                  ))}
                </HubSelect>
                <p className="text-sm text-text-muted">
                  Checklist de cadastro. Confirme os links e a entrega antes da publicação.
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {checks
                    .find((c) => c.id === selected.id)
                    ?.tasks.map(([name, ready]) => (
                      <Link
                        key={name}
                        to={'/offers/' + encodeURIComponent(selected.id)}
                        className="border-b border-text-muted/20 py-2"
                      >
                        {name}{' '}
                        <span className={ready ? 'text-accent-success' : 'text-accent-warning'}>
                          {ready ? '✓' : '· Revisar'}
                        </span>
                      </Link>
                    ))}
                </div>
                <div className="flex flex-wrap gap-5 text-primary-400">
                  <Link to="/hub-ads">Criativos</Link>
                  <Link to="/funnels">Funis</Link>
                  <Link to="/growth">Campanhas e rastreamento</Link>
                </div>
              </>
            )}
          </section>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
              {[1, 7, 30, 90].map((n) => (
                <button
                  key={n}
                  aria-pressed={days === n}
                  className="rounded-lg p-2 aria-pressed:bg-primary-500/15"
                  onClick={() => {
                    setDays(n);
                    setShown(30);
                  }}
                >
                  {n === 1 ? 'Hoje' : n + ' dias'}
                </button>
              ))}
              <span className="text-text-muted">
                Brasília{' '}
                {data &&
                  '· Consulta às ' +
                    new Date(data.readAt).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
              </span>
            </div>
            {report.isError ? (
              <button onClick={() => void report.refetch()}>Dados indisponíveis · Tentar novamente</button>
            ) : !data ? (
              <p role="status">Consolidando pedidos…</p>
            ) : (
              <>
                {(data.partial || data.invalid > 0 || data.duplicates > 0) && (
                  <p role="alert" className="mb-4 text-accent-warning">
                    Resultado parcial. Limite de 3.000 registros por fonte. Inválidos e pagamentos repetidos
                    ficam fora da soma. Consulte Saúde dos dados.
                  </p>
                )}
                {section === sections[0] ? (
                  <>
                    <div ref={metricMotion} className="hub-metric-grid sm:grid-cols-2 lg:grid-cols-4">
                      {['', ...sources].map((source) => (
                        <button
                          key={source}
                          className="hub-metric-tile text-left aria-pressed:ring-1 aria-pressed:ring-primary-400"
                          aria-pressed={source === filter}
                          onClick={() => {
                            setFilter(source);
                            setShown(30);
                          }}
                        >
                          <span data-hub-metric-label>
                            {source === 'Afiliado' ? 'Comissões de afiliados' : source || 'Total comercial'}
                          </span>
                          <span data-hub-metric-value className="break-all">
                            {amount(rows.filter((s) => !source || s.origin === source))}
                          </span>
                        </button>
                      ))}
                    </div>
                    <p className="my-4 text-xs text-text-muted">
                      Pedidos pelo dia do pagamento, descontando devoluções registradas. Afiliados entram pela
                      comissão. Sem dedução de custos e impostos. Não inclui lançamentos manuais.
                    </p>
                    <h2 className="font-semibold">Linha do tempo comercial</h2>
                    {!filtered.length && <p className="py-4">Nenhum pedido encontrado neste recorte.</p>}
                    {filtered.slice(0, shown).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        disabled={privateMode}
                        aria-haspopup="dialog"
                        onClick={() => showDetail(s.id)}
                        className="flex w-full flex-wrap items-center justify-between gap-2 border-b border-text-muted/15 py-3 text-left text-sm enabled:hover:text-primary-400 [overflow-wrap:anywhere]"
                      >
                        <div>
                          {privateMode ? '****' : s.product}
                          <p className="text-xs text-text-muted">
                            {new Date(s.at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
                            {s.estimated ? ' (criação)' : ''} · {s.origin} · {privateMode ? '****' : s.channel}
                          </p>
                        </div>
                        <strong className="tabular-nums">
                          {['returned', 'chargeback', 'refunded'].includes(s.status)
                            ? 'Estorno / devolução · '
                            : ''}
                          {amount([s])} {!privateMode && ' ›'}
                        </strong>
                      </button>
                    ))}
                    {filtered.length > shown && (
                      <button onClick={() => setShown(shown + 30)} className="p-3 text-primary-400">
                        Ver mais
                      </button>
                    )}
                  </>
                ) : (
                  <section className="space-y-5">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-widest text-primary-400">
                          Confiabilidade
                        </p>
                        <h2 className="mt-1 text-xl font-semibold">Saúde dos dados</h2>
                        <p className="mt-1 text-sm text-text-muted">
                          Confira os registros que precisam de revisão neste período.
                        </p>
                      </div>
                      <span className="text-xs text-text-muted">
                        Última consulta{' '}
                        {new Date(data.readAt).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
                      </span>
                    </div>
                    {isError || isPending ? (
                      <p role="status">Catálogo ainda não disponível.</p>
                    ) : (
                      <>
                        {recommendations.some(([n]) => !!n) ? (
                          <div className="hub-panel p-5">
                            <h3 className="mb-4 font-semibold text-accent-warning">Precisa de atenção</h3>
                            <div className="divide-y divide-current/10">
                              {recommendations
                                .filter(([n]) => !!n)
                                .map(([count, title, advice, url]) => (
                                  <Link
                                    key={title}
                                    to={url}
                                    className="flex flex-wrap items-center justify-between gap-2 py-3 hover:text-primary-400"
                                  >
                                    <span>
                                      <strong>
                                        {privateMode ? '****' : count} {title}
                                      </strong>
                                      <small className="mt-1 block text-text-muted">{advice}</small>
                                    </span>
                                    <span aria-hidden="true">→</span>
                                  </Link>
                                ))}
                            </div>
                          </div>
                        ) : (
                          <div className="hub-panel p-5">
                            <h3 className="font-semibold text-accent-success">
                              Nenhuma pendência detectada neste recorte
                            </h3>
                            <p className="mt-1 text-sm text-text-muted">
                              As verificações abaixo mostram o que foi consultado.
                            </p>
                          </div>
                        )}
                        <details className="hub-panel p-5">
                          <summary className="cursor-pointer font-medium">
                            Ver verificações sem problemas
                          </summary>
                          <div className="mt-4 divide-y divide-current/10">
                            {recommendations
                              .filter(([n]) => !n)
                              .map(([, title, , url]) => (
                                <Link key={title} to={url} className="flex justify-between gap-3 py-2 text-sm">
                                  <span>{title}</span>
                                  <span className="text-accent-success">0 encontrado</span>
                                </Link>
                              ))}
                          </div>
                        </details>
                      </>
                    )}
                    {data.partial && (
                      <p role="alert" className="text-sm text-accent-warning">
                        Consulta parcial. O limite é de 3.000 registros por fonte.
                      </p>
                    )}
                    <p className="text-xs text-text-muted">
                      Rastreamento configurado em {data.tracking.backend} · limite interno de{' '}
                      {data.tracking.dailyLimit} eventos por dia
                    </p>
                  </section>
                )}
              </>
            )}
          </>
        )}
      </div>
      {sale && (
        <Drawer title="Detalhes da venda" onClose={() => showDetail(undefined)}>
          <p className="break-words text-lg font-semibold">{sale.product}</p>
          <strong className="my-3 block text-2xl tabular-nums text-primary-400">{amount([sale])}</strong>
          <dl className="mb-5 divide-y divide-current/10 text-sm">
            {[
              [
                sale.estimated ? 'Data estimada' : 'Data do pagamento',
                new Date(sale.at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
              ],
              ['Origem', sale.origin],
              ['Canal', sale.channel],
              ['Nicho', sale.niche || niches.get(sale.productId || '')],
              ['Campanha', sale.campaign],
              [
                'Movimento',
                ['returned', 'chargeback', 'refunded'].includes(sale.status)
                  ? 'Estorno ou devolução'
                  : sale.origin === 'Afiliado'
                    ? 'Comissão'
                    : 'Venda',
              ],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-wrap justify-between gap-2 py-3">
                <dt className="text-text-muted">{label}</dt>
                <dd className="[overflow-wrap:anywhere]">{value || 'Sem informação'}</dd>
              </div>
            ))}
          </dl>
          <Link to={target(sale.origin)} className="text-primary-400">
            Abrir{' '}
            {sale.origin === 'Físico'
              ? 'E Commerce'
              : sale.origin === 'Digital'
                ? 'Financeiro'
                : 'Crescimento'}{' '}
            →
          </Link>
        </Drawer>
      )}
    </main>
  );
}
