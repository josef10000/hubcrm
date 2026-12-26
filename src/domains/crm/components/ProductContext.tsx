import { useCRM } from '@crm';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, MousePointerClick, ShoppingCart, CircleDollarSign, BadgeCheck } from 'lucide-react';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { PrivateMoney, PrivateNumber } from '@/shared/components/PrivateValues';
import type { GrowthOverview } from '@/shared/growth/contracts';
import { growthRequest } from '@/shared/growth/growthApi';
import type { Offer } from '@/types';
import { ProductLinks } from './ProductLinks';
import { ProductRelations } from '@/shared/products/ProductRelations';
import { productPerformance, weeklySignals } from '@/shared/products/productContextModel';

const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });
const action = 'inline-flex items-center gap-2 text-sm font-medium text-primary-400 hover:underline';
export default function ProductContext({
  offers,
  selected,
  delivery,
}: {
  delivery?: React.ReactNode;
  offers: Offer[];
  selected: string | null;
}) {
  const [params] = useSearchParams();
  const { clients } = useCRM();
  const sections = {
    overview: 'Visão geral',
    sales: 'Comercial',
    marketing: 'Marketing',
    delivery: 'Entrega',
    history: 'Histórico',
  };
  const value = params.get('section');
  const section = selected && value && Object.hasOwn(sections, value) ? value : 'overview';
  const { orgId, uid, can, isOwner } = useOrgQueryScope();
  const offer = offers.find((o) => o.id === selected);
  const allowed = can('MANAGE_SETTINGS');
  const today = Date.now();
  const from = date.format(today - 29 * 86400000);
  const to = date.format(today);
  const report = useQuery({
    queryKey: ['product-context', orgId, uid, allowed, from, to],
    enabled: !!orgId && !!uid && allowed && section !== 'delivery',
    staleTime: 120000,
    retry: false,
    queryFn: ({ signal }) => growthRequest<GrowthOverview>(orgId!, 'overview', undefined, { from, to }, signal),
  });
  const data = allowed ? report.data : undefined;
  const trends = data && weeklySignals(data);
  const results = (offer ? [offer] : offers.filter((o) => o.active)).map((o) => {
    const performance = data && productPerformance(o.id, data);
    const insights = [...(performance?.insights ?? []), ...(trends?.signals.get(o.id) ?? [])];
    if (o.active && can('MANAGE_CLIENTS')) {
      if (o.productConfig?.deliveryMethod === 'link' && !o.productConfig.deliveryUrl)
        insights.push('Complete o link de entrega.');
      if (['BOTH', 'CHECKOUT'].includes(o.displayContext || '') && !o.productConfig?.salesPageUrl)
        insights.push('Confira se há uma página de vendas para vincular.');
    }
    return { product: o, performance, insights };
  });
  const stats = offer && results[0]?.performance;
  const alerts = results.filter((r) => r.insights.length > 0);
  const growth = '/growth?product=' + encodeURIComponent(offer?.id ?? '');
  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-7">
      <main className="mx-auto max-w-4xl space-y-5 pb-24">
        <nav className="flex flex-wrap justify-between gap-3">
          <Link className={action} to="/products">
            <ArrowLeft size={16} />
            Produtos
          </Link>
          {offer && (
            <Link className={action} to="/products?opportunities=1">
              Todas as oportunidades →
            </Link>
          )}
        </nav>
        <header>
          <p className="text-xs font-semibold uppercase tracking-widest text-text-muted">
            {offer ? 'Central do produto' : 'Produtos ativos'}
          </p>
          <h2 className="mt-1 break-words text-2xl font-bold">
            {offer?.name ?? (selected ? 'Produto indisponível' : 'Central de oportunidades')}
          </h2>
          {allowed && section !== 'delivery' && (
            <p className="mt-2 text-xs text-text-muted">
              Últimos 30 dias em Brasília · {from} a {to}
            </p>
          )}
        </header>
        {offer && (
          <nav className="flex flex-wrap gap-2">
            {Object.entries(sections).map(([key, label]) => (
              <Link
                key={key}
                aria-current={key === section ? 'page' : undefined}
                className="rounded-xl px-3 py-2 text-sm hover:bg-white/5 aria-[current=page]:bg-primary-500/15 aria-[current=page]:text-primary-400"
                to={'/products?context=' + encodeURIComponent(offer.id) + '&section=' + key}
              >
                {label}
              </Link>
            ))}
          </nav>
        )}
        {section !== 'delivery' && allowed && report.isPending && <p role="status">Consultando desempenho…</p>}
        {section !== 'delivery' && allowed && report.isError && (
          <p role="alert">
            Falha na consulta de desempenho.{' '}
            <button className={action} onClick={() => void report.refetch()}>
              Tentar novamente
            </button>
          </p>
        )}
        {section !== 'delivery' && data?.partial && (
          <p role="status" className="text-sm text-amber-500">
            Amostra parcial. As recomendações de conversão e gasto foram suspensas.
          </p>
        )}
        {offer && (
          <section className="hub-panel space-y-3 p-5">
            <div className="flex flex-wrap gap-4">
              {isOwner && (
                <Link className={action} to={'/business?tab=dna&offerId=' + encodeURIComponent(offer.id)}>
                  DNA e caixa →
                </Link>
              )}
              {allowed && (
                <Link className={action} to={growth}>
                  Analisar jornada →
                </Link>
              )}
              {can('MANAGE_CLIENTS') && (
                <Link className={action} to={'/products?offerId=' + encodeURIComponent(offer.id)}>
                  Editar cadastro →
                </Link>
              )}
              {section === 'sales' &&
                orgId &&
                offer.active &&
                ['CHECKOUT', 'BOTH'].includes(offer.displayContext || '') && (
                  <Link
                    className={action}
                    target="_blank"
                    rel="noopener noreferrer"
                    to={'/checkout/' + encodeURIComponent(orgId) + '?offerId=' + encodeURIComponent(offer.id)}
                  >
                    Abrir checkout ↗
                  </Link>
                )}
            </div>
            {section === 'sales' && (
              <>
                <p className="font-medium">
                  <PrivateMoney value={offer.price} /> ·{' '}
                  {offer.type === 'SUBSCRIPTION'
                    ? offer.productConfig?.billingInterval === 'yearly'
                      ? 'Assinatura anual'
                      : 'Assinatura mensal'
                    : 'Pagamento único'}
                </p>
                {!!offer.setupPrice && (
                  <p>
                    Implantação · <PrivateMoney value={offer.setupPrice} />
                  </p>
                )}
                {!!offer.maxInstallments && <p>Até {offer.maxInstallments} parcelas</p>}
                {can('MANAGE_CLIENTS') && !!offer.commissionValue && (
                  <p>
                    Comissão do vendedor · <PrivateMoney value={offer.commissionValue} />
                  </p>
                )}
                {offer.type === 'SUBSCRIPTION' && can('MANAGE_CLIENTS') && (
                  <p>
                    Clientes ativos vinculados ·{' '}
                    <PrivateNumber
                      value={clients.filter((c) => c.offerId === offer.id && c.status === 'Ativo').length}
                    />
                  </p>
                )}
                {stats && (
                  <p>
                    Comissões de afiliado registradas ·{' '}
                    <PrivateMoney
                      value={stats.sales.reduce(
                        (sum, o) => sum + (o.kind === 'affiliate' ? (o.commissionCents ?? 0) / 100 : 0),
                        0,
                      )}
                    />
                  </p>
                )}
                <p className="text-sm text-text-muted">
                  Exibição ·{' '}
                  {offer.displayContext === 'CHECKOUT'
                    ? 'Checkout'
                    : offer.displayContext === 'BOTH'
                      ? 'CRM e checkout'
                      : 'CRM'}{' '}
                  · Ordem {offer.order ?? '—'} · {offer.orderBumps?.length ?? 0} ofertas adicionais
                </p>
              </>
            )}
            {section === 'delivery' && (
              <p className="text-sm whitespace-pre-wrap break-words">
                {offer.productConfig?.instructions || 'Sem instruções de entrega cadastradas.'}
              </p>
            )}
            {['delivery', 'sales'].includes(section) && <ProductLinks offer={offer} />}
            {section === 'history' && (
              <p>
                Cadastro ·{' '}
                {offer.createdAt
                  ? new Date(offer.createdAt).toLocaleDateString('pt-BR')
                  : 'Sem data registrada'}
              </p>
            )}
          </section>
        )}
        {offer && section === 'delivery' && delivery}
        {stats && ['sales', 'overview'].includes(section) && (
          <section className="hub-metric-grid grid-cols-2 sm:grid-cols-4">
            {(
              [
                ['Visitas', MousePointerClick, stats.visits, false],
                ['Checkouts iniciados', ShoppingCart, stats.checkouts, false],
                ['Pedidos pagos', BadgeCheck, stats.sales.length, false],
                ['Receita registrada', CircleDollarSign, stats.revenue, true],
              ] as const
            ).map(([label, Icon, value, money]) => (
              <div key={label} className="hub-metric-tile">
                <span data-hub-metric-icon>
                  <Icon size={16} />
                </span>
                <p data-hub-metric-label>{label}</p>
                <div data-hub-metric-value>
                  {money ? <PrivateMoney value={value} /> : <PrivateNumber value={value} />}
                </div>
              </div>
            ))}
          </section>
        )}
        {stats && ['sales', 'overview'].includes(section) && (
          <p className="text-sm text-text-muted">
            {!data?.partial && stats.visits > 0 && (
              <>
                Pedidos por 100 visitas ·{' '}
                <PrivateNumber value={Number(((100 * stats.sales.length) / stats.visits).toFixed(2))} />.{' '}
              </>
            )}
            Vendas próprias e comissões antes de taxas e impostos.{' '}
            {stats.spend === null ? (
              'Sem gasto de mídia informado.'
            ) : (
              <>
                Após descontar apenas a mídia registrada de <PrivateMoney value={stats.spend} />, restam{' '}
                <PrivateMoney value={stats.revenue - stats.spend} />.
              </>
            )}
          </p>
        )}
        {section === 'overview' && (!selected || offer) && (
          <section className="hub-panel space-y-3 p-5">
            <h3 className="font-semibold">O que revisar</h3>
            {!alerts.length && (!allowed || data) && (
              <p className="text-sm text-text-muted">Nenhuma pendência identificada nos dados disponíveis.</p>
            )}
            {alerts.map(({ product, insights }) => (
              <div key={product.id} className="border-t border-current/10 pt-3">
                {!offer && (
                  <Link className={action} to={'/products?context=' + encodeURIComponent(product.id)}>
                    {product.name} →
                  </Link>
                )}
                {insights.map((value) => (
                  <p key={value} className="mt-1 text-sm">
                    {value}
                  </p>
                ))}
              </div>
            ))}
          </section>
        )}
        {!selected && trends && trends.niches.size > 0 && (
          <section className="hub-panel space-y-2 p-5">
            <h3 className="font-semibold">Nichos em crescimento</h3>
            <p className="text-sm text-text-muted">
              Visitas nos dois últimos períodos completos de sete dias, com alta de pelo menos 30% e base de 50
              visitas.
            </p>
            {Array.from(trends.niches, ([name, [previous, current]]) => (
              <div key={name}>
                <Link className={action} to={'/growth?niche=' + encodeURIComponent(name)}>
                  {name} · <PrivateNumber value={previous} /> → <PrivateNumber value={current} />
                </Link>
              </div>
            ))}
          </section>
        )}
        {offer && ['history', 'marketing'].includes(section) && <ProductRelations offer={offer} withStages />}
        {section === 'marketing' && stats && stats.campaigns.length > 0 && (
          <section className="hub-panel space-y-2 p-5">
            <h3 className="font-semibold">Fila de publicações</h3>
            {stats.campaigns.map((item) => (
              <p key={item.id} className="text-sm">
                {item.title} ·{' '}
                {
                  {
                    queued: 'Na fila',
                    published: 'Publicada',
                    running: 'Em execução',
                    failed: 'Falhou',
                    cancelled: 'Cancelada',
                  }[item.status]
                }
              </p>
            ))}
            <Link to={growth} className={action}>
              Abrir Crescimento →
            </Link>
          </section>
        )}
      </main>
    </div>
  );
}
