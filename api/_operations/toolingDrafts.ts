import { Timestamp } from 'firebase-admin/firestore';
import {
  funnelDraftSchema, icpDraftSchema, ideaDraftSchema, noteSchema, pageDraftSchema, productDraftSchema,
  type DomainToolName,
} from './toolingSchemas.js';

type RecordData = Record<string, unknown>;
export interface PreparedMutation {
  collection: 'offers' | 'icps' | 'funnels' | 'ideas' | 'operationEvents';
  data: RecordData;
  artifact?: { id: string; kind: string; label: string; url: string };
  references: Array<{ collection: 'offers' | 'icps'; id: string }>;
  note?: string;
}
interface Metadata { id: string; orgId: string; executionId: string; agentId: string; createdBy: string; now: number }

/** Maps the external operation DTO to the existing domain's persisted shape. */
export function prepareToolMutation(name: DomainToolName, args: unknown, meta: Metadata): PreparedMutation {
  const { id, orgId, executionId, agentId, createdBy, now } = meta;
  const provenance = { operationExecutionId: executionId, operationAgentId: agentId, orgId, createdBy };
  const references: PreparedMutation['references'] = [];
  if (name === 'product.create_draft') {
    const input = productDraftSchema.parse(args);
    if (input.icpId) references.push({ collection: 'icps', id: input.icpId });
    return { collection: 'offers', references, artifact: { id, kind: 'product', label: input.name, url: `/products?offerId=${id}` }, data: {
      ...provenance, id, name: input.name, description: input.description, type: input.type,
      price: input.priceCents / 100, active: false, displayContext: 'INTERNAL', order: 0, isMostHired: false,
      details: input.details, logoUrl: '', accentColor: '#f97316', benefits: input.benefits,
      customContractText: '', guaranteeText: '', testimonials: [], createdAt: now, updatedAt: now,
      ...(input.icpId ? { icpId: input.icpId } : {}),
    } };
  }
  if (name === 'icp.create_draft') {
    const input = icpDraftSchema.parse(args);
    const { avgTicketCents, ...fields } = input;
    references.push(...input.linkedOfferIds.map(offerId => ({ collection: 'offers' as const, id: offerId })));
    return { collection: 'icps', references, artifact: { id, kind: 'icp', label: input.name, url: `/icp?icpId=${id}` }, data: {
      ...provenance, ...fields, id, avgTicket: avgTicketCents / 100, active: false, createdAt: now, updatedAt: now,
    } };
  }
  if (name === 'funnel.create_draft' || name === 'page.create_draft') {
    const input = name === 'funnel.create_draft' ? funnelDraftSchema.parse(args) : pageDraftSchema.parse(args);
    if (input.productId) references.push({ collection: 'offers', id: input.productId });
    if (input.icpId) references.push({ collection: 'icps', id: input.icpId });
    const nodes: RecordData[] = [];
    const connections: RecordData[] = [];
    if ('steps' in input) {
      const channelSubtypes = { instagram: 'instagram', youtube: 'youtube', tiktok: 'tiktok', pinterest: 'pinterest', blog: 'google_seo', whatsapp: 'whatsapp', email: 'email_seq' };
      input.steps.forEach((step, index) => {
        const subType = step.kind === 'traffic' ? channelSubtypes[step.channel || 'instagram'] :
          step.kind === 'page' ? 'sales_page' : step.kind === 'offer' ? 'front_end' : step.kind === 'automation' ? 'email_seq' : 'sticky_note';
        nodes.push({ id: `step-${index + 1}`, type: step.kind, subType, label: step.label,
          subtitle: step.description, x: 150 + index * 350, y: 220, status: 'idea',
          ...(input.productId && (step.kind === 'offer' || step.kind === 'page') ? { offerId: input.productId } : {}),
        });
        if (index > 0) connections.push({ id: `connection-${index}`, fromNodeId: `step-${index}`, toNodeId: `step-${index + 1}`, style: 'solid' });
      });
    } else if (input.productId) {
      // The Studio projects automatic relations from nodes, including a page's product binding.
      nodes.push({ id: 'linked-offer', type: 'offer', subType: 'front_end', label: 'Produto vinculado', offerId: input.productId, x: 150, y: 220, status: 'idea' });
    }
    if (input.productId && !nodes.some(node => node.offerId === input.productId)) nodes.push({ id: 'linked-offer', type: 'offer', subType: 'front_end', label: 'Produto vinculado', offerId: input.productId, x: 150, y: 440, status: 'idea' });
    if (input.icpId) nodes.push({ id: 'linked-icp', type: 'icp', subType: 'icp_persona', label: 'Perfil de cliente ideal', icpId: input.icpId, x: 150, y: 0, status: 'idea' });
    const pageQuizData = 'sections' in input ? { mode: 'sales_page', ...(input.productId ? { targetOfferId: input.productId } : {}), sections: input.sections.map((section, index) => {
      const { pricing, faqItems, gridCards, ...fields } = section;
      return { ...fields, id: `section-${index + 1}`, layoutColumns: '1_col_center',
        gridCards: gridCards.map((card, cardIndex) => ({ ...card, id: `card-${index + 1}-${cardIndex + 1}` })),
        faqItems: faqItems.map((faq, faqIndex) => ({ ...faq, id: `faq-${index + 1}-${faqIndex + 1}` })),
        ...(pricing ? { pricingData: {
          offerPrice: pricing.offerPriceCents / 100,
          ...(pricing.regularPriceCents !== undefined ? { regularPrice: pricing.regularPriceCents / 100 } : {}),
          ...(pricing.installments ? { installments: pricing.installments } : {}),
          ...(pricing.checkoutUrl ? { checkoutUrl: pricing.checkoutUrl } : {}),
        } } : {}),
      };
    }) } : undefined;
    return { collection: 'funnels', references, artifact: { id, kind: pageQuizData ? 'page' : 'funnel', label: input.title,
      url: pageQuizData ? `/funnels/page-quiz/${id}` : `/funnels/${id}` }, data: {
      ...provenance, id, title: input.title, description: input.description, category: pageQuizData ? 'sales_page' : 'custom',
      status: 'building', nodes, connections, ...(pageQuizData ? { pageQuizData } : {}),
      createdAt: Timestamp.fromMillis(now), updatedAt: Timestamp.fromMillis(now),
    } };
  }
  if (name === 'idea.create') {
    const input = ideaDraftSchema.parse(args);
    return { collection: 'ideas', references, artifact: { id, kind: 'idea', label: input.title, url: `/ideas-studio?ideaId=${id}` }, data: {
      ...provenance, ...input, id, imageUrl: '', status: 'inbox', relations: [], canvasIds: [],
      createdAt: Timestamp.fromMillis(now), updatedAt: Timestamp.fromMillis(now),
    } };
  }
  const input = noteSchema.parse(args);
  return { collection: 'operationEvents', references, note: input.text, data: {
    ...provenance, id, type: 'execution_note', title: input.text.slice(0, 160), detail: input.text, createdAtMs: now,
  } };
}
