import type { Sale } from '../BusinessView';
import type { Offer } from '../../../../shared/types';

export type Deal = Sale & { niche?: string; contribution?: number };
export function portfolio(offers: Offer[], sales: Deal[], cut: number) {
  const rows = new Map<
    string,
    {
      key: string;
      offer?: Offer;
      name: string;
      niche: string;
      current: number;
      prior: number;
      orders: number;
      channels: Map<string, number>;
    }
  >();
  function register(key: string, name: string, niche: string, offer?: Offer) {
    const row = rows.get(key) ?? {
      key,
      name,
      niche,
      offer,
      current: 0,
      prior: 0,
      orders: 0,
      channels: new Map<string, number>(),
    };
    rows.set(key, row);
    return row;
  }
  for (const o of offers) register('Digital:' + o.id, o.name, o.productConfig?.businessNiche || 'Sem nicho', o);
  for (const s of sales) {
    const basket = s.origin === 'Físico';
    const row = basket
      ? register('store:' + s.channel, 'Loja · ' + s.channel, 'Físico por canal')
      : register(s.origin + ':' + (s.productId || 'unlinked:' + s.product), s.product, s.niche || 'Sem nicho');
    if (s.at < cut) {
      row.prior += s.cents;
      continue;
    }
    row.current += s.cents;
    if (s.cents > 0) row.orders++;
    row.channels.set(s.channel, (row.channels.get(s.channel) || 0) + s.cents);
  }
  const niches = new Map<string, { top: number; gain: number }>();
  for (const r of rows.values()) {
    const n = niches.get(r.niche) ?? { top: 0, gain: 0 };
    n.top = Math.max(n.top, r.current);
    n.gain += Math.max(0, r.current - r.prior);
    niches.set(r.niche, n);
  }
  return [...rows.values()]
    .map((r) => {
      const n = niches.get(r.niche)!;
      const strong = r.current >= n.top * 0.5;
      const growing = r.current > r.prior;
      const quadrant = !r.current
        ? r.prior
          ? 'Em queda'
          : 'Sem vendas'
        : !r.prior
          ? 'Sem base anterior'
          : growing
            ? strong
              ? 'Estrela'
              : 'Aposta'
            : strong
              ? 'Sustentação'
              : 'Revisar';
      return { ...r, quadrant, overlap: r.current < r.prior && n.gain > 0 };
    })
    .sort((a, b) => b.current - a.current);
}
