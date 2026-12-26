import { db } from '../_utils/firebase.js';
export async function passport(org: string, id: string) {
  const root = db.collection('organizations').doc(org);
  const brands = await db.collection('mail28Brands').where('org', '==', org).limit(101).get();
  const [offer, orders, pieces, ...campaigns] = await Promise.all([
    root.collection('offers').doc(id).get(),
    root
      .collection('orders')
      .where('offerId', '==', id)
      .select('amount', 'currency', 'status', 'paidAt')
      .limit(201)
      .get(),
    root
      .collection('hubads_creatives')
      .where('productId', '==', id)
      .select('title', 'createdAt')
      .limit(201)
      .get(),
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
  return {
    events,
    paid: paid.length,
    gross: paid.reduce((n, o) => n + Math.round(o.amount * 100), 0) / 100,
    creativeCount: ads.length,
    campaignCount: mails.length,
    partial: brands.size > 100 || [orders, pieces, ...campaigns].some((q) => q.size > 200),
  };
}
