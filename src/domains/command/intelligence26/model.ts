import { brDay, currency } from '@/shared/intelligence';
import type { GrowthOverview } from '@/shared/growth/contracts';
import type { Transaction } from '@/types';
import { effectivePlan, project, type Plan } from '../laboratory';

export const levels = ['Crítica', 'Alta', 'Atenção', 'Aprovação', 'Oportunidade'] as const;
export type Signal = {
  rank: 0 | 1 | 2 | 3 | 4;
  title: string;
  evidence: string;
  href: string;
  offer?: string;
  client?: string;
  physical?: string;
};
export type Stock = {
  productId: string;
  variantId: string;
  onHand: number;
  reserved: number;
  updatedAt: number;
  lots?: { expires?: string; quantity: number }[];
};
export type Physical = {
  id: string;
  name: string;
  status: string;
  productType?: string;
  trackInventory?: boolean;
  salesModel?: string;
  variants?: { id: string; sku: string; reorderPoint: number; costCents: number }[];
};
export function inventorySignals(products: Physical[], inventory: Stock[], at: number) {
  const items: Signal[] = [];
  const byId = new Map(products.map((p) => [p.id, p]));
  for (const row of inventory) {
    const p = byId.get(row.productId);
    if (
      !p ||
      p.status !== 'active' ||
      p.productType === 'bundle' ||
      p.salesModel === 'affiliate' ||
      p.trackInventory === false
    )
      continue;
    const v = p.variants?.find((i) => i.id === row.variantId);
    if (!v || !Number.isFinite(row.onHand - row.reserved)) continue;
    const expired = (row.lots ?? []).reduce(
      (s, l) => s + (l.expires && l.expires < brDay(at) ? l.quantity : 0),
      0,
    );
    const qty = Math.max(0, row.onHand - row.reserved - expired);
    const name = p.name + ' · ' + v.sku;
    const href = '/ecommerce?tab=inventory&productId=' + encodeURIComponent(p.id);
    if (qty <= v.reorderPoint)
      items.push({
        rank: qty ? 1 : 0,
        title: name,
        physical: p.id,
        evidence: qty + ' disponíveis · reposição em ' + v.reorderPoint + ' unidades',
        href,
      });
    else if (row.updatedAt > 0 && at - row.updatedAt >= 60 * 86400000 && v.costCents > 0)
      items.push({
        rank: 2,
        title: name,
        physical: p.id,
        evidence:
          'Saldo sem atualização há pelo menos 60 dias · ' +
          currency(qty * v.costCents) +
          ' a custo. Confira a movimentação.',
        href,
      });
  }
  return items;
}

export function growthSignals(
  g: GrowthOverview,
  product: string,
  ledger: Pick<Transaction, 'offerId' | 'status' | 'paymentDate' | 'type' | 'netAmount' | 'amount'>[] = [],
  portfolio?: ReadonlySet<string>,
) {
  const list: Signal[] = [];
  for (const item of g.queue ?? [])
    if (
      (!portfolio || portfolio.has(item.productId || '')) &&
      item.status === 'failed' &&
      (!product || product === item.productId)
    )
      list.push({
        rank: 1,
        title: item.title,
        evidence: 'Falha de publicação registrada',
        href: '/business?tab=distribuicao',
      });
  if (g.partial) return list;
  const half = brDay(Date.parse(g.to + 'T12:00:00-03:00') - 13 * 86400000);
  const channels = new Map<string, number[]>();
  const campaigns = new Map<string, number[]>();
  const visitors = new Map<string, number>();
  for (const row of g.daily ?? []) {
    if (portfolio && !portfolio.has(row.productId)) continue;
    if (product && row.productId !== product) continue;
    const count = row.steps.session_started || 0;
    visitors.set(row.productId, (visitors.get(row.productId) || 0) + count);
    const i = row.day < half ? 0 : 1;
    if (row.source) {
      const counts = channels.get(row.source) || [0, 0];
      counts[i] += count;
      channels.set(row.source, counts);
    }
    if (row.publicationId) {
      const data = campaigns.get(row.publicationId) || [0, 0, 0, 0];
      data[i] += count;
      data[2 + i] += row.steps.checkout_started || 0;
      campaigns.set(row.publicationId, data);
    }
  }
  for (const [label, [a, b]] of channels)
    if (a >= 30 && b >= 1.25 * a)
      list.push({
        rank: 4,
        title: 'Tráfego em alta · ' + label,
        evidence: a + ' → ' + b + ' sessões em duas janelas de 14 dias.',
        href: '/growth',
      });
  for (const [id, [a, b, x, y]] of campaigns)
    if (a >= 50 && b >= 50 && x >= 5 && y / b < (0.75 * x) / a) {
      const label = g.publications?.find((p) => p.id === id)?.creative || id;
      list.push({
        rank: 2,
        title: 'Queda na chegada ao checkout · ' + label,
        evidence:
          'Inícios por sessão caíram de ' +
          ((x / a) * 100).toFixed(1) +
          '% para ' +
          ((y / b) * 100).toFixed(1) +
          '% entre dois períodos de 14 dias.',
        href: '/growth?view=funnel',
      });
    }
  const n = new Map<string, { income: number; cost: number }>();
  const paid = new Map<string, number>();
  const latest = new Map<string, number>();
  const repeat = new Map<string, Set<string>>();
  const buyerKey = (item: string, visitor: string) => JSON.stringify([item, visitor]);
  for (const o of g.orders ?? []) {
    if (o.status !== 'paid' || !o.paidAt) continue;
    paid.set(o.offerId, (paid.get(o.offerId) ?? 0) + 1);
    if (o.visitorKey) {
      const key = buyerKey(o.offerId, o.visitorKey);
      latest.set(key, Math.max(o.paidAt, latest.get(key) ?? 0));
    }
  }
  for (const session of g.sessions ?? []) {
    const at = latest.get(buyerKey(session.productId, session.visitorKey));
    if (!at || session.firstAt <= at + 86400000) continue;
    const keys = repeat.get(session.productId) ?? new Set<string>();
    keys.add(session.visitorKey);
    repeat.set(session.productId, keys);
  }
  for (const p of g.products ?? []) {
    if (portfolio && (!portfolio.has(p.id) || p.kind !== 'own')) continue;
    if (product && product !== p.id) continue;
    const orders = paid.get(p.id) ?? 0;
    const visits = visitors.get(p.id) ?? 0;
    const href = '/growth?product=' + encodeURIComponent(p.id);
    if (visits >= 100 && orders / visits < 0.01)
      list.push({
        rank: 2,
        title: p.name,
        evidence: visits + ' sessões e ' + orders + ' pagamentos. Revise a atribuição e a página de vendas.',
        href,
        offer: p.kind === 'own' ? p.id : undefined,
      });
    const returning = repeat.get(p.id);
    if (returning?.size)
      list.push({
        rank: 4,
        title: 'Recompra · ' + p.name,
        evidence:
          returning.size +
          ' visitantes identificados voltaram após a compra sem novo pagamento registrado. Verifique consentimento antes do contato.',
        href,
      });
    if (p.kind !== 'own') continue;
    const money = ledger.filter(
      (t) =>
        t.offerId === p.id &&
        t.status === 'PAID' &&
        t.paymentDate &&
        brDay(t.paymentDate) >= g.from &&
        brDay(t.paymentDate) <= g.to,
    );
    const income = money
      .filter((t) => t.type === 'INCOME')
      .reduce((a, t) => a + (t.netAmount ?? t.amount), 0);
    const cost = money.filter((t) => t.type === 'EXPENSE').reduce((a, t) => a + t.amount, 0);
    if (income <= 0 || cost <= 0) continue;
    const observations = (g.observations ?? []).filter((o) => o.productId === p.id && o.mode === 'paid');
    const spend = observations.reduce((a, o) => a + o.spendCents, 0);
    if (observations.length && orders >= 5 && cost / income <= 0.65 && spend < income * 10)
      list.push({
        rank: 4,
        title: 'Revisar investimento · ' + p.name,
        evidence:
          Math.round((1 - cost / income) * 100) +
          '% de saldo sobre entradas vinculadas e ' +
          currency(spend) +
          ' de mídia observada. Confirme se todos os custos foram lançados.',
        href: '/business?tab=simulador',
        offer: p.id,
      });
    if (p.niche) {
      const prev = n.get(p.niche) ?? { income: 0, cost: 0 };
      prev.income += income;
      prev.cost += cost;
      n.set(p.niche, prev);
    }
  }
  if (!product)
    for (const [label, { income, cost }] of n)
      if (cost / income <= 0.65)
        list.push({
          rank: 4,
          title: 'Saldo positivo · ' + label,
          evidence:
            currency(Math.round((income - cost) * 100)) +
            ' nas ofertas com entradas e despesas pagas vinculadas. Custos compartilhados podem faltar.',
          href: '/analytics',
        });
  return list;
}

export function expansion(plan: Plan, extra: number, ads: number, hosting: number,lost=0,priceChange=0) {
  const p = effectivePlan(plan);
  const base = project(plan);
  if (
    !p ||
    !base ||
    !Number.isInteger(extra) ||
    extra < 0 ||
    extra > 100 ||
    !Number.isFinite(ads) ||
    ads < 0 ||
    ads > 200 ||
    !Number.isFinite(hosting) ||
    !Number.isFinite(lost)||lost<0||lost>100||!Number.isFinite(priceChange)||priceChange<=-100||hosting < 0
  )
    return null;
  const count = plan.mix?.length || p.products;
  // Traffic for each new product uses the current average, then the media increase scales all traffic.
  const changed = project({
    ...p,
    products: count + extra,
    daily: ((p.daily * p.products) / count) * (1 + ads / 100)*(1-lost/100),
    price:p.price*(1+priceChange/100),
    hosting: p.hosting + hosting,
  });
  if (!changed) return null;
  const sales = changed.results[1];
  const contribution =
    p.price*(1+priceChange/100)*((1 - p.returns / 100) * (1 - p.tax / 100) - p.fee/100) -
    p.unit -
    (p.cpc * 100) / p.conversion;
  return {
    base: base.results[1],
    changed,contribution,
    sales,
    even: contribution > 0 ? Math.ceil(changed.fixedCosts / contribution) : null,
  };
}

export function reprice(plan: Plan, price: number, conversion: number) {
  const p = effectivePlan(plan);
  if (
    !p ||
    !project(p) ||
    !Number.isFinite(price) ||
    !Number.isFinite(conversion) ||
    price <= 0 ||
    conversion <= 0 ||
    conversion > 100
  )
    return null;
  const projection = project({ ...p, price, conversion, daily: (p.daily * conversion) / p.conversion });
  const original = project(p);
  if (!projection || !original) return null;
  // The same traffic budget applies in both cases. Avoid a cent of rounding drift.
  const delta = projection.advertising - original.advertising;
  return {
    base: original.results[1],
    traffic: original.visits,
    scenarios: projection.results.map((row) => ({
      ...row,
      profit: Math.round((row.profit + delta) * 100) / 100,
    })),
  };
}
