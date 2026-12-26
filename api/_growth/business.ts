import { buyersInWindow } from './cohorts14.js';
import { Filter } from 'firebase-admin/firestore';
import { orgRef } from '../_operations/store.js';
import { expiringCache } from '../_utils/expiringCache.js';
import { period } from './report.js';
import { trackingBudget } from './ingestion.js';
import { contributionCents, netOrderRevenue } from '../../src/shared/commercialRevenue.js';

const cache = expiringCache<Awaited<ReturnType<typeof collect>>>(90000, 12);
export function business(orgId: string, from: unknown, to: unknown) {
  const range = period(from, to);
  return cache.get(JSON.stringify([orgId, range.start, range.end]), () => collect(orgId, range));
}

async function collect(orgId: string, range: ReturnType<typeof period>) {
  const root = orgRef(orgId);
  const within = (field: string) =>
    Filter.and(Filter.where(field, '>=', range.start), Filter.where(field, '<=', range.end));
  const max = 3000;
  const [digital, paid, created, affiliate] = await Promise.all([
    root
      .collection('orders')
      .where(within('paidAt'))
      .limit(max + 1)
      .get(),
    root
      .collection('ecommerce_orders')
      .where(within('paidAt'))
      .limit(max + 1)
      .get(),
    root
      .collection('ecommerce_orders')
      .where(within('createdAt'))
      .limit(max + 1)
      .get(),
    root
      .collection('growth_affiliate_orders')
      .where(within('paidAt'))
      .limit(max + 1)
      .get(),
  ]);
  // Inequality filters on both fields would exclude historical records without paidAt.
  const physical = [...paid.docs, ...created.docs.filter((doc) => doc.data().paidAt == null)];
  const settings = physical.length ? await root.collection('ecommerce_channel_settings').limit(50).get() : null;
  const byChannel = new Map(settings?.docs.map((d) => [d.id, d.data()]));
  const sales: {
    contribution?: number;
    campaign?: string;
    niche: string;
    id: string;
    at: number;
    origin: string;
    channel: string;
    product: string;
    productId?: string;
    cents: number;
    status: string;
    estimated: boolean;
  }[] = [];
  let invalid = 0;
  const customers = buyersInWindow();
  const payments = new Set<string>();
  let duplicates = 0;
  for (const [origin, docs] of [
    ['Digital', digital.docs],
    ['Físico', physical],
    ['Afiliado', affiliate.docs],
  ] as const) {
    for (const doc of docs.slice(0, max)) {
      const row = doc.data();
      const at = Number(row.paidAt ?? row.createdAt);
      if (!Number.isFinite(at) || at < range.start || at > range.end) continue;
      const commerce = origin === 'Físico';
      const refund = ['refunded', 'chargeback', 'returned'].includes(row.status);
      if (!refund && !(commerce ? ['paid', 'shipped', 'delivered', 'picking'] : ['paid']).includes(row.status))
        continue;
      if (commerce && !Array.isArray(row.lines)) {
        invalid++;
        continue;
      }
      const cents = commerce
        ? netOrderRevenue(row as Parameters<typeof netOrderRevenue>[0])
        : refund
          ? 0
          : origin === 'Digital'
            ? Math.round(Number(row.amount) * 100) - (row.refundCents ?? 0)
            : Number(row.commissionCents);
      if (!Number.isSafeInteger(cents) || cents < 0) {
        invalid++;
        continue;
      }
      if (origin === 'Digital' && row.paymentId) {
        if (payments.has(row.paymentId)) {
          duplicates++;
          continue;
        }
        payments.add(row.paymentId);
      }
      const channelId = String(row.channel || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9_-]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 80);
      const config = byChannel.get(channelId);
      const contribution =
        commerce && config
          ? contributionCents(
              row as Parameters<typeof contributionCents>[0],
              config as Parameters<typeof contributionCents>[1],
            )
          : NaN;
      if (!refund) customers.add(origin, commerce ? row.customerId : row.clientId, at, cents);
      sales.push({
        ...(row.attribution?.utmCampaign || row.attribution?.campaign || row.utmCampaign || row.campaign ?
          {campaign:String(row.attribution?.utmCampaign || row.attribution?.campaign || row.utmCampaign || row.campaign).slice(0,160)}:{}),
        niche: String(row.niche || row.productConfig?.businessNiche || '').slice(0, 80),
        ...(Number.isSafeInteger(contribution) ? { contribution } : {}),
        id: origin + ':' + doc.id,
        at,
        origin,
        estimated: !row.paidAt,
        productId: String(row.offerId || row.productId || '').slice(0,160),
        product: String(row.productName || row.lines?.[0]?.productName || 'Sem nome').slice(0, 120),
        channel: String(
          row.attribution?.utmSource ||
            row.attribution?.source ||
            row.source ||
            row.channel ||
            row.platform ||
            'Sem origem',
        ).slice(0, 80),
        cents,
        status: String(row.status),
      });
    }
  }
  return {
    cohorts: customers.summary(),
    sales: sales.sort((a, b) => b.at - a.at),
    partial: physical.length > max || [digital, created, paid, affiliate].some((s) => s.size > max),
    invalid,
    duplicates,
    tracking: trackingBudget(),
    readAt: Date.now(),
  };
}
