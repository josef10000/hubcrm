import { db } from '../_utils/firebase.js';
import { expiringCache } from '../_utils/expiringCache.js';

type Doc = FirebaseFirestore.DocumentData;
type Entry = {
  id: string;
  name: string;
  reason: string;
  gross: number;
  refunds: number;
  paid: number;
  pending: number;
  pendingCents: number;
  utm: string;
  undatedNet: number;
  undated: number;
};
const day = 86_400_000;
const code = (x: unknown) => (typeof x === 'string' ? x.trim().toLowerCase() : '');
const validChannel = (medium: unknown, source: unknown) =>
  code(medium) === 'email' && code(source) === 'newsletter';

// The checkout stores acquisition touches, not verified provider clicks. Keep UTM-only
// evidence outside the seven-day revenue column. Never match on the buyer's identity.
export function summarize(brandId: string, catalog: Doc[], orders: Doc[], now: number) {
  const counts = new Map<string, number>();
  for (const c of catalog) {
    const key = code(c.content?.utm);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const index = new Map<string, { entry: Entry; campaign: Doc }>();
  const rows: Entry[] = [];
  for (const c of catalog) {
    if (c.brandId !== brandId) continue;
    const key = code(c.content?.utm);
    const reason = !key
      ? 'UTM ausente'
      : key.length > 180
        ? 'UTM longa demais'
        : counts.get(key) !== 1
          ? 'UTM repetida'
          : !Number.isFinite(c.approvedAt)
            ? 'Sem data de aprovação'
            : '';
    const entry = {
      id: c.id,
      name: c.name,
      reason,
      gross: 0,
      refunds: 0,
      paid: 0,
      pending: 0,
      pendingCents: 0,
      utm: String(c.content?.utm || '')
        .trim()
        .slice(0, 180),
      undatedNet: 0,
      undated: 0,
    };
    rows.push(entry);
    if (!reason) index.set(key, { entry, campaign: c });
  }
  const seen = new Set<string>();
  for (const o of orders) {
    const pending = o.status === 'pending';
    if (!pending && !['paid', 'refunded', 'chargeback', 'returned'].includes(o.status)) continue;
    const at = pending ? o.createdAt : o.paidAt;
    if (!Number.isFinite(at) || at < now - day * 30 || at > now || o.journey?.identityConflict) continue;
    if (o.currency && o.currency !== 'BRL') continue;
    const gross = Math.round(o.amount * 100);
    if (typeof o.amount !== 'number' || !Number.isSafeInteger(gross) || gross < 0) continue;
    const a = o.attribution;
    const raw = validChannel(a?.utmMedium, a?.utmSource) ? code(a?.utmCampaign) : '';
    const hit = [o.journey?.firstTouch, o.journey?.lastTouch]
      .filter(
        (t) =>
          t &&
          validChannel(t.medium, t.source) &&
          Number.isFinite(t.at) &&
          t.at <= at &&
          t.at >= at - 7 * day &&
          code(t.campaign),
      )
      .sort((x, y) => y.at - x.at)[0];
    const match = index.get(hit ? code(hit.campaign) : raw);
    if (!match) continue;
    const { entry, campaign } = match;
    if ((hit?.at ?? at) < campaign.approvedAt || (campaign.productId && campaign.productId !== o.offerId))
      continue;
    const identity = o.paymentId || o.id;
    if (!identity || seen.has(identity)) continue;
    seen.add(identity);
    const refund = o.status === 'paid' ? (o.refundCents ?? 0) : gross;
    if (!Number.isSafeInteger(refund) || refund < 0 || refund > gross) continue;
    if (!hit) {
      entry.undatedNet += gross - refund;
      entry.undated++;
      continue;
    }
    if (pending) {
      entry.pending++;
      entry.pendingCents += gross;
      continue;
    }
    entry.paid++;
    entry.gross += gross;
    entry.refunds += refund;
  }
  return rows.sort((a, b) => b.gross - b.refunds - (a.gross - a.refunds));
}

const cache = expiringCache<Awaited<ReturnType<typeof collect>>>(60_000, 20);
export function revenue(org: string, brandId: string) {
  return cache.get(JSON.stringify([org, brandId]), () => collect(org, brandId));
}

async function collect(org: string, brandId: string) {
  const now = Date.now();
  const brands = await db.collection('mail28Brands').where('org', '==', org).limit(101).get();
  if (!brands.docs.some((d) => d.id === brandId) || brands.size > 100) throw Error('Marca não disponível');
  const groups = await Promise.all(
    brands.docs.map(async (b) => {
      const result = await b.ref
        .collection('items')
        .where('kind', '==', 'campaign')
        .select('name', 'content.utm', 'approvedAt', 'productId', 'status')
        .limit(301)
        .get();
      if (result.size > 300) throw Error('Catálogo incompleto');
      return result.docs
        .filter((d) => d.get('status') === 'approved')
        .map((d) => ({ ...d.data(), id: d.id, brandId: b.id }));
    }),
  );
  const catalog = groups.flat();
  const origin = summarize(brandId, catalog, [], now);
  if (!origin.some((c) => !c.reason)) return { now, rows: origin, partial: false };
  const checkout = db.collection('organizations').doc(org).collection('orders');
  const limit = 1500;
  const query = (field: string) =>
    checkout
      .where(field, '>=', now - day * 30)
      .where(field, '<=', now)
      .orderBy(field, 'desc')
      .select(
        'paymentId',
        'status',
        'createdAt',
        'paidAt',
        'attribution.utmMedium',
        'attribution.utmSource',
        'attribution.utmCampaign',
        'journey.firstTouch',
        'journey.lastTouch',
        'journey.identityConflict',
        'offerId',
        'amount',
        'currency',
        'refundCents',
      )
      .limit(limit + 1)
      .get();
  const [paid, created] = await Promise.all([query('paidAt'), query('createdAt')]);
  const orders = [
    ...paid.docs.slice(0, limit).filter((d) => d.get('status') !== 'pending'),
    ...created.docs.slice(0, limit).filter((d) => d.get('status') === 'pending'),
  ].map((d) => ({ ...d.data(), id: d.id }));
  return {
    now,
    rows: summarize(brandId, catalog, orders, now),
    partial: paid.size > limit || created.size > limit,
  };
}
