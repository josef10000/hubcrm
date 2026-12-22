import type { Offer } from '@/types';
import type { GrowthOverview } from '@/shared/growth/contracts';

export type RelationKind = 'funnels' | 'ideas' | 'icps' | 'hubads_creatives' | 'offer_blueprints' | 'operation_approvals' | 'launch_plans';
export interface Relation {
  id: string;
  kind: RelationKind;
  name: string;
  href: string;
  at?: number;
  stages?: string[];
}

const destinations = {
  funnels: '/funnels/', ideas: '/ideas-studio?ideaId=', icps: '/icp?icpId=',
  hubads_creatives: '/hub-ads?creativeId=', offer_blueprints: '/offers/',
  operation_approvals: '/operation-desk?review=', launch_plans: '/operation-desk',
};
export function productRelation(offer: Offer, kind: RelationKind, id: string, data: Record<string, unknown>): Relation | null {
  if (data.trashedAt) return null;
  const linked = kind === 'funnels'
    ? id === offer.productConfig?.linkedFunnelId || (Array.isArray(data.nodes) && data.nodes.some(n => n?.offerId === offer.id))
    : kind === 'icps'
      ? id === offer.icpId || (Array.isArray(data.linkedOfferIds) && data.linkedOfferIds.includes(offer.id))
      : kind === 'ideas'
        ? Array.isArray(data.relations) && data.relations.some(r => r?.id === 'studio:product:' + offer.id)
        : data.productId === offer.id && (kind !== 'hubads_creatives' || data.origin === 'own');
  if (!linked) return null;
  const stages = kind==='funnels' && Array.isArray(data.nodes) ? data.nodes
    .filter(n=>n?.offerId===offer.id && n.production)
    .map(n=>[n.label,n.production.owner,n.production.agentId && 'Agente vinculado',n.production.due].filter(v=>typeof v==='string'&&v.trim()).join(' · ')).filter(Boolean) : [];
  const label = [data.title, data.name, data.catchyName].find(v => typeof v === 'string' && v.trim());
  const at = data.decidedAt ?? data.updatedAt ?? data.createdAt;
  const status = kind === 'operation_approvals' ?
    ({ approved: 'Aprovada', rejected: 'Rejeitada', pending: 'Pendente' } as Record<string,string>)[String(data.status)] : '';
  return { id, kind, ...(stages.length ? {stages} : {}), name: [label || 'Sem título', status].filter(Boolean).join(' · '),
    href: destinations[kind] + (kind === 'launch_plans' ? '' : encodeURIComponent(id)),
    at: typeof at === 'number' && Number.isFinite(at) ? at : undefined };
}

export function productPerformance(productId: string, data: GrowthOverview) {
  const daily = data.daily.filter(d => d.productId === productId);
  const visits = daily.reduce((sum,d) => sum + (d.steps.session_started || 0),0);
  const checkouts = daily.reduce((sum,d) => sum + (d.steps.checkout_started || 0),0);
  const sales = data.orders.filter(o => o.offerId === productId && o.status === 'paid');
  const revenue = sales.reduce((sum,o) => sum + (o.kind === 'affiliate' ? (o.commissionCents ?? 0) / 100 : o.amount),0);
  const ads = data.observations?.filter(o => o.productId === productId && o.mode === 'paid') ?? [];
  const spend = ads.length ? ads.reduce((sum,o) => sum + o.spendCents,0) / 100 : null;
  const campaigns = data.queue.filter(item => item.productId === productId);
  const insights: string[] = [];
  if (!data.partial) {
    if (checkouts >= 10 && sales.length === 0) insights.push('Confira o pagamento. Há pelo menos 10 inícios de checkout e nenhuma venda paga.');
    else if (visits >= 100 && sales.length / visits < 0.01) insights.push('Revise a página de vendas. Há menos de um pedido pago por 100 visitas.');
    if (visits >= 200 && sales.length >= 20 && sales.length / visits >= 0.05) insights.push('Considere um teste de preço. Há pelo menos 20 vendas e cinco pedidos pagos por 100 visitas. Confira a atribuição antes de testar.');
    if (visits >= 100 && !ads.length && !campaigns.some(c => c.mode === 'paid') && data.queue.length < 100) insights.push('Confira a divulgação. Não há mídia paga observada no período nem campanha paga na fila consultada.');
    if (spend !== null && spend > revenue) insights.push('Revise a verba de anúncios. O gasto registrado superou a receita observada.');
  }
  if (campaigns.some(item => item.status === 'failed')) insights.push('Revise as publicações com falha na fila.');
  return { sales, revenue, spend, campaigns, insights, visits, checkouts };
}

// Compare the last two complete weeks. Today is intentionally excluded.
export function weeklySignals(data: GrowthOverview) {
  const signals = new Map<string,string[]>();
  const add = (key:string, message:string) => signals.set(key,[...(signals.get(key) ?? []),message]);
  const niches = new Map<string, [number, number]>();
  if (data.partial) return { signals, niches };
  const end = Date.parse(data.to);
  function week(day: string) {
    const age = (end-Date.parse(day))/86400000;
    return age >= 1 && age <= 7 ? 1 : age > 7 && age <= 14 ? 0 : -1;
  }
  const products = new Map(data.products.map(p => [p.id,p.niche.trim()]));
  for (const row of data.daily) {
    const key = products.get(row.productId);
    const index = week(row.day);
    if (!key || index === -1) continue;
    const counts: [number,number] = niches.get(key) ?? [0,0];
    counts[index] += row.steps.session_started || 0;
    niches.set(key, counts);
  }
  for (const [key,[previous,current]] of niches) {
    if (previous < 50 || current < previous * 1.3) niches.delete(key);
  }
  const publications = new Map<string,{ product:string; impressions:number[]; clicks:number[] }>();
  for (const row of data.observations ?? []) {
    const index = week(row.day);
    if (!row.publicationId || index === -1) continue;
    const key = JSON.stringify([row.productId,row.publicationId,row.channel,row.profile]);
    const stats = publications.get(key) ?? {product:row.productId,impressions:[0,0],clicks:[0,0]};
    stats.impressions[index] += row.impressions;
    stats.clicks[index] += row.clicks;
    publications.set(key,stats);
  }
  for (const {product,impressions:[a,b],clicks:[before,after]} of publications.values()) {
    if (a >= 500 && b >= 500 && before >= 10 && after/b <= (before/a)*0.7 && !signals.has(product)) {
      add(product,'Revise os criativos. A taxa de cliques de uma publicação caiu pelo menos 30% entre os últimos dois períodos completos de sete dias.');
    }
  }
  return { signals, niches };
}
