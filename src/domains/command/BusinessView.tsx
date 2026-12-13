import { lazy, Suspense, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { useOffers } from '@/hooks/queries/useCRMQueries';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { growthRequest } from '@/shared/growth/growthApi';
import { HubSelect } from '@/shared/components/HubSelect';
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

type Sale = {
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
const sections = [
  'Vendas',
  'Lançamentos',
  'Saúde dos dados',
  'Decisões',
  'Simulador',
  'Inteligência',
  'Linha do tempo',
  'Pulse',
  'Automações',
  'Biblioteca',
  'Experimentos',
  'Canais e sites',
  'Links',
  'Ativos digitais',
  'Dependências',
];
const tabs = [
  'vendas',
  'lancamentos',
  'saude',
  'decisoes',
  'simulador',
  'inteligencia',
  'historico',
  'pulse',
  'automacoes',
  'biblioteca',
  'experimentos',
  'distribuicao',
  'links',
  'ativos',
  'dependencias',
];
const groups = [
  ['Acompanhar', 0, 5, 6, 7],
  ['Planejar', 1, 4, 10],
  ['Gerenciar', 11, 12, 13, 14, 8, 9, 2, 3],
] as const;
const day = (ms: number) => new Date(ms - 10800000).toISOString().slice(0, 10);
const sources = ['Digital', 'Físico', 'Afiliado'];
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const target = (origin: string) =>
  origin === 'Físico' ? '/ecommerce' : origin === 'Digital' ? '/finance' : '/growth';
export default function BusinessView() {
  const { orgId, uid, isOwner } = useOrgQueryScope();
  const privateMode = useHubPrivacy();
  const { data: offers, isPending, isError } = useOffers();
  const [params, setParams] = useSearchParams();
  const active = Math.max(0, tabs.indexOf(params.get('tab') || ''));
  const section = sections[active];
  const [days, setDays] = useState(1);
  const [filter, setFilter] = useState('');
  const [shown, setShown] = useState(30);
  const [product, setProduct] = useState('');
  const now = Date.now();
  const from = day(now - (days - 1) * 86400000),
    to = day(now);
  const report = useQuery({
    queryKey: ['business', orgId, uid, from, to],
    queryFn: ({ signal }) => growthRequest<Report>(orgId!, 'business', undefined, { from, to }, signal),
    enabled: !!orgId && isOwner && [0, 2, 3].includes(active),
    staleTime: 90000,
    refetchInterval: 180000,
    retry: 1,
  });
  if (!isOwner || !orgId)
    return <p className="p-6">Consolidação disponível para o proprietário da organização.</p>;
  const data = report.data;
  const rows = data?.sales || [];
  const filtered = rows.filter((s) => !filter || s.origin === filter);
  const amount = (items: Sale[]) =>
    privateMode ? '****' : money.format(items.reduce((sum, s) => sum + s.cents, 0) / 100);
  const selected = offers.find((o) => o.id === product) || offers[0];
  const checks = offers.map((o) => {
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
          c?.externalCheckoutUrl || (o.active && o.displayContext !== 'INTERNAL' && o.displayContext !== 'PORTAL'),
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
    [data?.invalid, 'registros inválidos', 'Confira os valores de origem antes de fechar o período.', '/finance'],
    [data?.duplicates, 'pagamentos repetidos', 'Confira os identificadores antes de conciliar.', '/finance'],
  ] as const;
  return (
    <main className="mx-auto w-full max-w-6xl p-4 pb-28 text-text-main md:p-8 md:pb-28">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/" className="text-xs text-primary-400">
            ← Visão Executiva
          </Link>
          <h1 className="text-2xl font-bold">Central de negócios</h1>
        </div>
        <Link to="/operations" className="text-sm">
          Operações e agentes →
        </Link>
      </header>
      <nav aria-label="Áreas da Central" className="my-5 flex flex-wrap gap-3 border-y border-current/10 py-3">
        {groups.map(([label, ...ids]) => (
          <div key={label} className="min-w-0">
            <div className="pl-2 text-[10px] font-semibold uppercase tracking-widest text-text-muted">{label}</div>
            <div className="mt-1 flex flex-wrap gap-1">
              {ids.map((i) => (
                <button
                  key={i}
                  aria-pressed={i === active}
                  onClick={() => setParams({ tab: tabs[i] })}
                  className="rounded-xl px-2 py-2 text-sm hover:bg-white/5 aria-pressed:bg-primary-500/15 aria-pressed:text-primary-400"
                >
                  {sections[i]}
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>
      {active === 3 ? (
        <Suspense fallback={<p role="status">Abrindo decisões…</p>}><DecisionCenter orgId={orgId} products={checks.map(c=>({id:c.id,name:c.name,missing:c.tasks.filter(t=>!t[1]).map(t=>t[0])}))} sales={rows} quality={data?{invalid:data.invalid,duplicates:data.duplicates,partial:data.partial}:undefined} masked={privateMode}/></Suspense>
      ) : active >= 4 ? (
        <Suspense fallback={<p role="status">Abrindo {section}…</p>}>
          {active === 11 ? <Distribution orgId={orgId}/> : active === 12 ? <HubLinks orgId={orgId}/> : active === 13 ? <DigitalAssets orgId={orgId}/> : active === 14 ? <DependencyMap orgId={orgId}/> : active === 4 ? (
            <Scenario masked={privateMode} />
          ) : active === 8 ? (
            <Automations orgId={orgId} />
          ) : active === 9 ? (
            <Vault orgId={orgId} />
          ) : active === 10 ? (
            <Experiments orgId={orgId} />
          ) : (
            <Insights key={orgId + uid} orgId={orgId} mode={tabs[active]} masked={privateMode} />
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
            <Link to="/offers">Cadastrar primeira oferta →</Link>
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
                  Resultado parcial. Limite de 3.000 registros por fonte. Inválidos e pagamentos repetidos ficam
                  fora da soma. Consulte Saúde dos dados.
                </p>
              )}
              {section === sections[0] ? (
                <>
                  <div className="hub-metric-grid sm:grid-cols-2 lg:grid-cols-4">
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
                    <Link
                      key={s.id}
                      to={target(s.origin)}
                      className="flex flex-wrap items-center justify-between gap-2 border-b border-text-muted/15 py-3 text-sm"
                    >
                      <div>
                        {s.product}
                        <p className="text-xs text-text-muted">
                          {new Date(s.at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
                          {s.estimated ? ' (criação)' : ''} · {s.origin} · {s.channel}
                        </p>
                      </div>
                      <strong className="tabular-nums">
                        {['returned', 'chargeback', 'refunded'].includes(s.status) ? 'Estorno / devolução · ' : ''}
                        {amount([s])}
                      </strong>
                    </Link>
                  ))}
                  {filtered.length > shown && (
                    <button onClick={() => setShown(shown + 30)} className="p-3 text-primary-400">
                      Ver mais
                    </button>
                  )}
                </>
              ) : (
                <section className="hub-panel space-y-4 p-5">
                  <h2>{section === sections[3] ? 'Sugestões com base nos registros' : 'Cobertura dos dados'}</h2>
                  {isError || isPending ? (
                    <p>Catálogo ainda não disponível</p>
                  ) : (
                    recommendations.map(([count, title, advice, url]) =>
                      section === sections[3] && !count ? null : (
                        <Link key={title} to={url} className="block border-b border-text-muted/20 pb-3">
                          <strong>
                            {privateMode ? '****' : count} {title}
                          </strong>
                          {!!count && <p className="text-sm text-text-muted">{advice} →</p>}
                        </Link>
                      ),
                    )
                  )}
                  {!isError && !isPending && !recommendations.some(([n]) => n) && (
                    <p>Nenhuma pendência detectada neste recorte.</p>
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
    </main>
  );
}
