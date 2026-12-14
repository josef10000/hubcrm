import {
  brDay,
  summarize,
  currency,
  type TrafficPoint,
  type SalesPoint,
  type Signal,
} from './intelligence.js';

type Order = SalesPoint & { productId?: string; niche?: string };
type Traffic = TrafficPoint & { productId?: string };
export function trendDays(start: number, end: number, sales: Order[], traffic: Traffic[]) {
  const days = [];
  for (let time = start; time <= end; time += 86400000) {
    const day = brDay(time);
    const orders = sales.filter((s) => brDay(s.at) === day);
    const visits = traffic.filter((t) => t.day === day);
    days.push({
      day,
      ...summarize(orders, visits),
      products: [...new Set(orders.filter((s) => s.cents > 0).map((s) => s.product))].slice(0, 10),
      trafficRecorded: visits.length > 0,
    });
  }
  return days;
}
export function opportunities(from: string, sales: Order[], traffic: Traffic[], compare: boolean) {
  const signals: Signal[] = [];
  const products = new Map<string, { sessions: number; starts: number; orders: number; name: string }>();
  const niches = new Map<string, [number, number]>();
  const publications = new Map<string, [number, number]>();
  for (const point of traffic) {
    const current = point.day >= from;
    const count = Number(point.steps?.session_started) || 0;
    if (point.publicationId && compare) {
      const pair = publications.get(point.publicationId) ?? [0, 0];
      pair[current ? 1 : 0] += count;
      publications.set(point.publicationId, pair);
    }
    if (!current || !point.productId) continue;
    const group = products.get(point.productId) ?? {
      sessions: 0,
      starts: 0,
      orders: 0,
      name: point.productId,
    };
    group.sessions += count;
    group.starts += Number(point.steps?.checkout_started) || 0;
    products.set(point.productId, group);
  }
  for (const sale of sales) {
    if (sale.cents <= 0) continue;
    const current = brDay(sale.at) >= from;
    const group = sale.productId && products.get(sale.productId);
    if (group && current && sale.origin === 'Digital') {
      group.orders++;
      if (sale.product !== 'Sem nome') group.name = sale.product;
    }
    if (compare && sale.niche) {
      const pair = niches.get(sale.niche) ?? [0, 0];
      pair[current ? 1 : 0] += sale.cents;
      niches.set(sale.niche, pair);
    }
  }
  for (const [id, p] of [...products].sort((a, b) => b[1].sessions - a[1].sessions)) {
    if (p.sessions >= 50 && p.orders / p.sessions < 0.02 && p.starts > 0)
      signals.push({
        title: 'Revisar funil · ' + p.name,
        evidence:
          p.sessions +
          ' sessões, ' +
          p.starts +
          ' inícios de checkout e ' +
          p.orders +
          ' vendas digitais vinculadas ao produto. Totais do período, sem atribuição individual.',
        priority: 'attention',
        link: '/growth?product=' + encodeURIComponent(id),
        action: 'Examinar jornada',
      });
    else if (p.sessions >= 50 && p.starts === 0)
      signals.push({
        title: 'Sem início de checkout · ' + p.name,
        evidence:
          p.sessions + ' sessões. Confira se o evento está instrumentado e se o caminho de compra funciona.',
        priority: 'attention',
        link: '/growth?product=' + encodeURIComponent(id),
        action: 'Verificar rastreamento',
      });
  }
  for (const [name, [before, now]] of niches)
    if (before > 0 && now >= before * 1.25)
      signals.push({
        title: 'Receita em alta · ' + name,
        evidence:
          currency(before) +
          ' → ' +
          currency(now) +
          ' em vendas com nicho informado. Avalie a margem antes de ampliar a campanha.',
        priority: 'good',
        link: '/growth?niche=' + encodeURIComponent(name),
        action: 'Explorar nicho',
      });
  for (const [id, [before, now]] of publications)
    if (before >= 50 && now > 0 && now <= before * 0.7)
      signals.push({
        title: 'Menos sessões · ' + id,
        evidence:
          before + ' → ' + now + ' sessões vinculadas à publicação. Confira a distribuição e as UTMs.',
        priority: 'attention',
        link: '/growth',
        action: 'Revisar publicação',
      });
  return signals.slice(0, 8);
}
