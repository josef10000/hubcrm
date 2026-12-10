import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db } from '../_utils/firebase.js';

const PUBLIC_CONTEXTS = new Set(['CHECKOUT', 'BOTH']);

function asText(value: unknown, maxLength: number): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function asMoney(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;
}

function asImageUrl(value: unknown): string {
  const candidate = asText(value, 2048);
  return /^https:\/\//i.test(candidate) ? candidate : '';
}

function asAccentColor(value: unknown): string {
  const candidate = asText(value, 20);
  return /^#[0-9a-f]{6}$/i.test(candidate) ? candidate : '#f97316';
}

function publicOffer(id: string, data: FirebaseFirestore.DocumentData) {
  const testimonials = Array.isArray(data.testimonials)
    ? data.testimonials.slice(0, 5).flatMap((item: unknown) => {
      if (!item || typeof item !== 'object') return [];
      const testimonial = item as Record<string, unknown>;
      const name = asText(testimonial.name, 100);
      const comment = asText(testimonial.comment, 1000);
      if (!name || !comment) return [];
      return [{
        id: asText(testimonial.id, 80),
        name,
        roleCompany: asText(testimonial.roleCompany, 120),
        avatarUrl: asImageUrl(testimonial.avatarUrl),
        comment,
      }];
    })
    : [];

  const orderBumps = Array.isArray(data.orderBumps)
    ? data.orderBumps.flatMap((item: unknown) => {
      if (!item || typeof item !== 'object') return [];
      const bump = item as Record<string, unknown>;
      if (bump.active === false) return [];
      const bumpId = asText(bump.id, 100);
      const title = asText(bump.title, 140);
      if (!bumpId || !title) return [];
      return [{
        id: bumpId,
        title,
        description: asText(bump.description, 1000),
        price: asMoney(bump.price),
        highlightTag: asText(bump.highlightTag, 60),
        active: true,
      }];
    })
    : [];

  return {
    id,
    name: asText(data.name, 160),
    type: data.type === 'SUBSCRIPTION' ? 'SUBSCRIPTION' : 'SINGLE',
    price: asMoney(data.price),
    ...(data.productConfig && typeof data.productConfig === 'object' && {
      productConfig: {
        billingInterval: data.productConfig.billingInterval === 'yearly' ? 'yearly' : 'monthly',
        planName: asText(data.productConfig.planName, 160),
      },
    }),
    setupPrice: asMoney(data.setupPrice),
    maxInstallments: Number.isInteger(data.maxInstallments) && data.maxInstallments > 0
      ? Math.min(data.maxInstallments, 24)
      : undefined,
    description: asText(data.description, 2000),
    order: typeof data.order === 'number' && Number.isFinite(data.order) ? data.order : 0,
    displayContext: data.displayContext,
    active: true,
    logoUrl: asImageUrl(data.logoUrl),
    accentColor: asAccentColor(data.accentColor),
    benefits: Array.isArray(data.benefits)
      ? data.benefits.slice(0, 30).map((benefit: unknown) => asText(benefit, 300)).filter(Boolean)
      : [],
    guaranteeText: asText(data.guaranteeText, 1000),
    testimonials,
    orderBumps,
    createdAt: typeof data.createdAt === 'number' && Number.isFinite(data.createdAt) ? data.createdAt : 0,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method Not Allowed' });

  const orgId = typeof req.query.orgId === 'string' ? req.query.orgId : '';
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(orgId)) {
    return res.status(400).json({ error: 'ID da organização inválido' });
  }

  try {
    const organization = db.collection('organizations').doc(orgId);
    const [settingsSnapshot, offersSnapshot] = await Promise.all([
      organization.collection('settings').doc('preferences').get(),
      organization.collection('offers').where('active', '==', true).get(),
    ]);

    const rawSettings = settingsSnapshot.exists ? settingsSnapshot.data() || {} : {};
    const offers = offersSnapshot.docs.flatMap((offerDoc) => {
      const data = offerDoc.data();
      if (!PUBLIC_CONTEXTS.has(data.displayContext) || !asText(data.name, 160)) return [];
      return [publicOffer(offerDoc.id, data)];
    }).sort((left, right) => left.order - right.order || left.price - right.price);

    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    return res.status(200).json({
      settings: {
        companyName: asText(rawSettings.companyName, 160),
        logoUrl: asImageUrl(rawSettings.logoUrl),
        checkoutTitle: asText(rawSettings.checkoutTitle, 160),
        checkoutDescription: asText(rawSettings.checkoutDescription, 1000),
      },
      offers,
    });
  } catch (error) {
    console.error('[PublicCheckoutMetadata] Erro ao carregar checkout público:', error);
    return res.status(500).json({ error: 'Não foi possível carregar o checkout' });
  }
}
