import { monthly38 } from '../../src/shared/channel38.js';
import { db } from '../_utils/firebase.js';
export async function passport(org: string, id: string) {
  const root = db.collection('organizations').doc(org);
  const brands = await db.collection('mail28Brands').where('org', '==', org).limit(101).get();
  const [offer, orders, pieces, launch, costs, ...campaigns] = await Promise.all([
    root.collection('offers').doc(id).get(),
    root
      .collection('orders')
      .where('offerId', '==', id)
      .select(
        'amount',
        'currency',
        'status',
        'paidAt',
        'attribution.utmSource',
        'paymentId',
        'refundCents',
        'journey.identityConflict',
        'journey.lastTouch',
      )
      .limit(201)
      .get(),
    root
      .collection('hubads_creatives')
      .where('productId', '==', id)
      .select('title', 'createdAt')
      .limit(201)
      .get(),
    root.collection('launch32').doc(id).get(),
    root.collection('channelCosts38').doc(id).get(),
    ...brands.docs
      .slice(0, 100)
      .map((b) =>
        b.ref
          .collection('items')
          .where('productId', '==', id)
          .select('name', 'kind', 'updatedAt')
          .limit(201)
          .get(),
      ),
  ] as const);
  if (!offer.exists) throw Error();
  const paid = orders.docs
    .slice(0, 200)
    .map((o) => o.data())
    .filter((o) => o.status === 'paid' && (!o.currency || o.currency === 'BRL') && Number.isFinite(o.amount));
  const ads = pieces.docs.slice(0, 200).map((d) => d.data());
  const mails = campaigns.flatMap((q) =>
    q.docs
      .slice(0, 200)
      .map((d) => d.data())
      .filter((d) => d.kind === 'campaign'),
  );
  const events = [
    { at: offer.get('createdAt'), label: 'Produto cadastrado' },
    ...paid.map((o) => ({ at: o.paidAt, label: 'Pagamento confirmado' })),
    ...ads.map((a) => ({ at: a.createdAt, label: 'Criativo · ' + a.title })),
    ...mails.map((m) => ({ at: m.updatedAt, label: 'Campanha · ' + m.name })),
  ]
    .filter((e) => Number.isFinite(e.at))
    .sort((a, b) => b.at - a.at)
    .slice(0, 12);
  const config = offer.get('productConfig') || {};
  const link = (value: unknown) => typeof value === 'string' && /^https:\/\/[^/\s]+/i.test(value);
  const steps: Record<string, boolean> = {
    'Marca vinculada': brands.docs.some((b) => !b.get('archivedAt') && b.get('productIds')?.includes(id)),
    Nicho: !!config.businessNiche?.trim(),
    Preço: offer.get('price') > 0,
    'Página de vendas': link(config.salesPageUrl),
    'Checkout externo ou pagamento registrado': link(config.externalCheckoutUrl) || paid.length > 0,
    'Funil vinculado': !!config.linkedFunnelId,
    Criativos: ads.length > 0,
    'Campanha de e-mail': mails.length > 0,
    'Entrega ou instruções': link(config.deliveryUrl) || link(config.appUrl) || !!config.instructions?.trim(),
    'Canal de suporte': link(config.supportUrl),
  };
  const now = Date.now(),
    week = 7 * 86400000;
  const totals = [0, 1].map(
    (i) =>
      paid
        .filter((o) => o.paidAt > now - (i + 1) * week && o.paidAt <= now - i * week)
        .reduce((sum, o) => sum + (Math.round(o.amount * 100) - (o.refundCents ?? 0)), 0) / 100,
  );
  return {
    economics: {
      ...monthly38(orders.docs.slice(0, 200).map((d) => d.data())),
      costs: Object.values(costs.data() || {}),
      partial: orders.size > 200,
    },
    launch: { checks: launch.get('checks') || [], version: launch.get('version') || 0 },
    channels: [
      ...paid.reduce<Map<string, number>>((map, o) => {
        const source = String(o.attribution?.utmSource || 'Sem origem')
          .trim()
          .toLowerCase()
          .slice(0, 64);
        map.set(source, (map.get(source) || 0) + (Math.round(o.amount * 100) - (o.refundCents ?? 0)));
        return map;
      }, new Map<string, number>()),
    ],
    steps,
    totals,
    events,
    paid: paid.length,
    gross: paid.reduce((n, o) => n + (Math.round(o.amount * 100) - (o.refundCents ?? 0)), 0) / 100,
    creativeCount: ads.length,
    campaignCount: mails.length,
    partial: brands.size > 100 || [orders, pieces, ...campaigns].some((q) => q.size > 200),
  };
}
