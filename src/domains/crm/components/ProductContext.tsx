import { Link } from 'react-router-dom';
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

const date = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo'});
const action = 'inline-flex items-center gap-2 text-sm font-medium text-primary-400 hover:underline';
export default function ProductContext({ offers, selected }: { offers: Offer[]; selected: string | null }) {
  const { orgId, uid, can } = useOrgQueryScope();
  const offer = offers.find(o => o.id === selected);
  const allowed = can('MANAGE_SETTINGS');
  const today = Date.now();
  const from = date.format(today - 29 * 86400000);
  const to = date.format(today);
  const report = useQuery({
    queryKey: ['product-context',orgId,uid,allowed,from,to],
    enabled: !!orgId && !!uid && allowed,
    staleTime: 120000,
    retry: false,
    queryFn: ({signal}) => growthRequest<GrowthOverview>(orgId!, 'overview', undefined, {from,to}, signal),
  });
  const data = allowed ? report.data : undefined;
  const trends = data && weeklySignals(data);
  const results = (offer ? [offer] : offers.filter(o => o.active)).map(o => {
    const performance = data && productPerformance(o.id,data);
    const insights = [...(performance?.insights ?? []), ...(trends?.signals.get(o.id) ?? [])];
    if (o.active && can('MANAGE_CLIENTS')) {
      if (o.productConfig?.deliveryMethod === 'link' && !o.productConfig.deliveryUrl) insights.push('Complete o link de entrega.');
      if (['BOTH','CHECKOUT'].includes(o.displayContext || '') && !o.productConfig?.salesPageUrl) insights.push('Confira se há uma página de vendas para vincular.');
    }
    return { product:o, performance, insights };
  });
  const stats = offer && results[0]?.performance;
  const alerts = results.filter(r => r.insights.length > 0);
  const growth = '/growth?product=' + encodeURIComponent(offer?.id ?? '');
  return <div className="flex-1 overflow-y-auto p-4 sm:p-7">
    <main className="mx-auto max-w-4xl space-y-5 pb-24">
      <nav className="flex flex-wrap justify-between gap-3">
        <Link className={action} to="/products"><ArrowLeft size={16}/>Produtos</Link>
        {offer && <Link className={action} to="/products?opportunities=1">Todas as oportunidades →</Link>}
      </nav>
      <header>
        <p className="text-xs font-semibold uppercase tracking-widest text-text-muted">{offer ? 'Contexto do produto' : 'Produtos ativos'}</p>
        <h2 className="mt-1 break-words text-2xl font-bold">{offer?.name ?? (selected ? 'Produto indisponível' : 'Central de oportunidades')}</h2>
        {allowed && <p className="mt-2 text-xs text-text-muted">Últimos 30 dias em Brasília · {from} a {to}</p>}
      </header>
      {allowed && report.isPending && <p role="status">Consultando desempenho…</p>}
      {allowed && report.isError && <p role="alert">Falha na consulta de desempenho. <button className={action} onClick={()=>void report.refetch()}>Tentar novamente</button></p>}
      {data?.partial && <p role="status" className="text-sm text-amber-500">Amostra parcial. As recomendações de conversão e gasto foram suspensas.</p>}
      {offer && <section className="hub-panel space-y-3 p-5">
        <div className="flex flex-wrap gap-4">
          {allowed && <Link className={action} to={growth}>Analisar jornada →</Link>}
          {can('MANAGE_CLIENTS') && <Link className={action} to={'/products?offerId='+encodeURIComponent(offer.id)}>Editar cadastro →</Link>}
          {orgId && offer.active && ['CHECKOUT','BOTH'].includes(offer.displayContext || '') &&
            <Link className={action} target="_blank" rel="noopener noreferrer" to={'/checkout/'+encodeURIComponent(orgId)+'?offerId='+encodeURIComponent(offer.id)}>Abrir checkout ↗</Link>}
        </div>
        <ProductLinks offer={offer}/>
      </section>}
      {stats && <section className="hub-metric-grid grid-cols-2 sm:grid-cols-4">
        {([
          ['Visitas',MousePointerClick,stats.visits,false],
          ['Checkouts iniciados',ShoppingCart,stats.checkouts,false],
          ['Pedidos pagos',BadgeCheck,stats.sales.length,false],
          ['Receita registrada',CircleDollarSign,stats.revenue,true],
        ] as const).map(([label,Icon,value,money]) => <div key={label} className="hub-metric-tile">
          <span data-hub-metric-icon><Icon size={16}/></span><p data-hub-metric-label>{label}</p>
          <div data-hub-metric-value>{money ? <PrivateMoney value={value}/> : <PrivateNumber value={value}/>}</div>
        </div>)}
      </section>}
      {stats && <p className="text-sm text-text-muted">Vendas próprias e comissões antes de taxas e impostos. {stats.spend === null ? 'Sem gasto de mídia informado.' : <>Após descontar apenas a mídia registrada de <PrivateMoney value={stats.spend}/>, restam <PrivateMoney value={stats.revenue-stats.spend}/>.</>}</p>}
      {(!selected || offer) && <section className="hub-panel space-y-3 p-5">
        <h3 className="font-semibold">O que revisar</h3>
        {!alerts.length && (!allowed || data) && <p className="text-sm text-text-muted">Nenhuma pendência identificada nos dados disponíveis.</p>}
        {alerts.map(({product, insights}) => <div key={product.id} className="border-t border-current/10 pt-3">
          {!offer && <Link className={action} to={'/products?context='+encodeURIComponent(product.id)}>{product.name} →</Link>}
          {insights.map(value => <p key={value} className="mt-1 text-sm">{value}</p>)}
        </div>)}
      </section>}
      {!selected && trends && trends.niches.size > 0 && <section className="hub-panel space-y-2 p-5">
        <h3 className="font-semibold">Nichos em crescimento</h3>
        <p className="text-sm text-text-muted">Visitas nos dois últimos períodos completos de sete dias, com alta de pelo menos 30% e base de 50 visitas.</p>
        {Array.from(trends.niches, ([name,[previous,current]]) => <div key={name}><Link className={action} to={'/growth?niche='+encodeURIComponent(name)}>{name} · <PrivateNumber value={previous}/> → <PrivateNumber value={current}/></Link></div>)}
      </section>}
      {offer && <ProductRelations offer={offer}/>}
      {stats && stats.campaigns.length > 0 && <section className="hub-panel space-y-2 p-5">
        <h3 className="font-semibold">Fila de publicações</h3>
        {stats.campaigns.map(item => <p key={item.id} className="text-sm">{item.title} · {({queued:'Na fila',published:'Publicada',running:'Em execução',failed:'Falhou',cancelled:'Cancelada'})[item.status]}</p>)}
        <Link to={growth} className={action}>Abrir Crescimento →</Link>
      </section>}
    </main>
  </div>;
}
