import type { Offer } from '../../../../shared/types';
import type { Sale } from '../BusinessView';
import { dependenciesFor, type DependencySite, type DependencyAsset } from '../dependencyModel';
export const assumptions = {
  orders: 100,
  price: 20,
  volume: 0,
  priceChange: 0,
  variable: 5,
  fixed: 100,
  ads: 200,
  adChange: 0,
  lost: 0,
  launches: 0,
  perLaunch: 0,
  spread: 20,
};
export type Scenario = typeof assumptions;
export function forecast(s: Scenario) {
  const run = (orders: number, price: number, ads: number) => {
    const revenue = orders * price,
      cost = s.fixed + orders * s.variable + ads;
    return { orders, revenue, cost, net: revenue - cost };
  };
  const base = run(s.orders, s.price, s.ads);
  const orders = s.orders * (1 + s.volume / 100) * (1 - s.lost / 100) + s.launches * s.perLaunch;
  const price = s.price * (1 + s.priceChange / 100),
    ads = s.ads * (1 + s.adChange / 100);
  const projection = run(orders, price, ads);
  let seed = 17;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const outcomes = Array.from(
    { length: 1000 },
    () => run(orders * (1 + ((rnd() - rnd()) * s.spread) / 100), price, ads).net,
  ).sort((a, b) => a - b);
  const bins = Array.from({ length: 24 }, () => 0);
  const width = (outcomes.at(-1)! - outcomes[0]) / bins.length;
  for (const n of outcomes)
    bins[width === 0 ? 12 : Math.min(bins.length - 1, Math.floor((n - outcomes[0]) / width))]++;
  return {
    distribution: bins.map((count, i) => ({ count, value: outcomes[0] + i * width })),
    base,
    projection,
    low: outcomes[99],
    high: outcomes[899],
    risk: outcomes.filter((o) => o < 0).length / 1000,
  };
}
export function graph(offers: Offer[], sites: DependencySite[], assets: DependencyAsset[], sales: Sale[]) {
  const result = new Map<string, Set<string>>();
  const add = (name: string, id: string) => {
    if (!result.has(name)) result.set(name, new Set());
    result.get(name)!.add(id);
  };
  const revenue = new Map<string, number>();
  for (const s of sales)
    if (s.productId && s.origin === 'Digital') {
      add('Canal · ' + s.channel, s.productId);
      revenue.set(s.productId, (revenue.get(s.productId) || 0) + s.cents / 100);
    }
  for (const o of offers) {
    if (o.productConfig?.businessNiche) add('Nicho · ' + o.productConfig.businessNiche, o.id);
    for (const d of dependenciesFor(o, sites, assets)) {
      if (d.href?.startsWith('https://') || d.href?.startsWith('http://'))
        try {
          add('Domínio · ' + new URL(d.href).hostname, o.id);
        } catch {
          continue;
        }
      if (!d.id.startsWith('url:'))
        add(d.kind + ' · ' + (d.kind === 'Funil' ? o.productConfig?.linkedFunnelId : d.label), o.id);
    }
  }
  return Array.from(result, ([name, ids]) => ({
    name,
    ids: [...ids],
    value: [...ids].reduce((sum, id) => sum + (revenue.get(id) || 0), 0),
  })).sort((a, b) => b.value - a.value || b.ids.length - a.ids.length);
}
export const checklist = [
  'Produto',
  'Página de vendas',
  'Checkout',
  'Domínio',
  'Funil',
  'E-mails',
  'Campanhas',
  'Conteúdo',
  'Atendimento',
  'Entrega',
  'Analytics',
  'Automações',
];
export function structure(o?: Offer) {
  const c = o?.productConfig;
  const active = new Set(['Produto', 'Analytics', 'Conteúdo', 'Campanhas']);
  if (!o) return checklist;
  if (c?.salesPageUrl) {
    active.add('Página de vendas');
    active.add('Domínio');
  }
  if (c?.externalCheckoutUrl) active.add('Checkout');
  if (c?.linkedFunnelId) active.add('Funil');
  if (c?.supportUrl) active.add('Atendimento');
  if (c?.deliveryUrl || c?.appUrl) active.add('Entrega');
  return checklist.filter((t) => active.has(t));
}
export function exposure(prior: number, current: number, monthly: number, recover: number) {
  return {
    drop: Math.max(0, prior - current),
    recoverable: (Math.max(0, monthly) * Math.min(100, Math.max(0, recover))) / 100,
  };
}

export function lossSignals(sales: (Sale & { contribution?: number })[], cut: number) {
  const byChannel = new Map<
    string,
    {
      refunds: number;
      negative: number;
      margin: number;
      current: number;
      prior: number;
      pastRevenue: number;
      revenue: number;
    }
  >();
  for (const s of sales) {
    const name = s.origin + ' · ' + s.channel;
    const row = byChannel.get(name) ?? {
      refunds: 0,
      negative: 0,
      margin: 0,
      current: 0,
      prior: 0,
      pastRevenue: 0,
      revenue: 0,
    };
    const now = s.at >= cut;
    if (now && ['refunded', 'returned', 'chargeback'].includes(s.status)) row.refunds++;
    if (typeof s.contribution === 'number' && Number.isFinite(s.contribution)) {
      if (now) {
        row.margin += s.contribution;
        row.revenue += s.cents;
        if (s.contribution < 0) row.negative -= s.contribution;
        row.current++;
      } else {
        row.prior += s.contribution;
        row.pastRevenue += s.cents;
      }
    }
    byChannel.set(name, row);
  }
  return [...byChannel]
    .map(([name, row]) => ({
      name,
      refunds: row.refunds,
      negative: row.negative / 100,
      delta: row.revenue && row.pastRevenue ? row.margin / row.revenue - row.prior / row.pastRevenue : null,
    }))
    .filter((r) => r.refunds || r.negative || (r.delta !== null && r.delta < 0));
}
