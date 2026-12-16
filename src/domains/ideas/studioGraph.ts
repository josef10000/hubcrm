import {expired,memoryId,type Memory} from '@/shared/memory/library';
import type { StudioSourceRecord } from './studioSources';
import type { IdeaRecord, IdeaRelation } from './ideasService';

export type StudioNodeKind = 'idea' | 'product' | 'icp' | 'offer-blueprint' | 'funnel' | 'creative' | 'canvas' | 'checkout' | 'memory';
export interface StudioGraphNode extends IdeaRecord {
  nodeKind: StudioNodeKind;
  sourceId: string;
  targetPath?: string;
  system: boolean;
  subtitle?: string;
}
export interface StudioGraphSources {
  memories?: Memory[];
  ideas: IdeaRecord[];
  products: StudioSourceRecord[];
  icps: StudioSourceRecord[];
  blueprints: StudioSourceRecord[];
  funnels: StudioSourceRecord[];
  creatives: StudioSourceRecord[];
  canvases: Array<{ id: string; title: string }>;
  orgId: string;
  standalone: boolean;
}

const key = (kind: StudioNodeKind, id: string) => `${kind}:${id}`;
const systemId = (kind: StudioNodeKind, id: string) => `studio:${key(kind, id)}`;
const node = (kind: StudioNodeKind, id: string, title: string, body: string, targetPath?: string, subtitle?: string): StudioGraphNode => ({
  id: systemId(kind, id), sourceId: id, nodeKind: kind, system: true, targetPath, subtitle,
  title: title || 'Sem título', body: body || '', url: '', imageUrl: '', tags: [], collection: '', status: 'inbox', relations: [], canvasIds: [], createdBy: ''
});

export function buildStudioGraph({ memories=[], ideas, products, icps, blueprints, funnels, creatives, canvases, orgId, standalone }: StudioGraphSources): StudioGraphNode[] {
  
  const nodes: StudioGraphNode[] = ideas.map(idea => {
    const projected = { ...idea };
    delete projected.research;
    delete projected.rating;
    return { ...projected, nodeKind: 'idea', sourceId: idea.id, system: false };
  });
  const lookup = new Map<string, StudioGraphNode>();
  const add = (entry: StudioGraphNode) => { nodes.push(entry); lookup.set(key(entry.nodeKind, entry.sourceId), entry); };

  products.forEach(product => add(node('product', product.id, product.name, product.description || product.details || '', `/products?offerId=${encodeURIComponent(product.id)}`, 'Produto')));
  icps.forEach(icp => add(node('icp', icp.id, icp.name, [icp.niche, icp.pitchNotes].filter(Boolean).join(' · '), `/icp?icpId=${encodeURIComponent(icp.id)}`, 'Perfil de cliente ideal')));
  blueprints.forEach(blueprint => add(node('offer-blueprint', blueprint.id, blueprint.title || blueprint.catchyName, blueprint.promise || blueprint.mechanism || '', `/offers/${encodeURIComponent(blueprint.id)}`, 'Laboratório de ofertas')));
  funnels.forEach(funnel => add(node('funnel', funnel.id, funnel.title, funnel.description || '', `/funnels/${encodeURIComponent(funnel.id)}`, 'Funil')));
  creatives.filter(creative => creative.origin === 'own').forEach(creative => add(node('creative', creative.id, creative.title, [creative.headline, creative.copyText].filter(Boolean).join('\n'), `/hub-ads?creativeId=${encodeURIComponent(creative.id)}`, 'Criativo próprio')));
  canvases.forEach(canvas => add(node('canvas', canvas.id, canvas.title, 'Prancheta do Canvas', `${standalone ? "/ideas-studio/canvas" : "/canvas"}/${encodeURIComponent(canvas.id)}`, 'Prancheta')));

  const connect = (a: StudioGraphNode | undefined, b: StudioGraphNode | undefined, label = 'Relacionada a') => {
    if (!a || !b || a.id === b.id) return;
    if (!a.relations.some(relation => relation.id === b.id)) a.relations = [...a.relations, { id: b.id, label } satisfies IdeaRelation];
    if (!b.relations.some(relation => relation.id === a.id)) b.relations = [...b.relations, { id: a.id, label } satisfies IdeaRelation];
  };
  const productById = new Map<string | undefined, StudioGraphNode>(products.map(item => [item.id, lookup.get(key('product', item.id))!]));
  const icpById = new Map<string | undefined, StudioGraphNode>(icps.map(item => [item.id, lookup.get(key('icp', item.id))!]));
  products.forEach(product => {
    connect(productById.get(product.id), icpById.get(product.icpId));
    connect(productById.get(product.id), lookup.get(key('funnel', product.productConfig?.linkedFunnelId || '')));
  });
  icps.forEach(icp => (icp.linkedOfferIds || []).forEach((id: string) => connect(icpById.get(icp.id), productById.get(id))));
  blueprints.forEach(blueprint => {
    const current = lookup.get(key('offer-blueprint', blueprint.id));
    connect(current, productById.get(blueprint.productId));
    connect(current, icpById.get(blueprint.icpId));
  });
  funnels.forEach(funnel => {
    const current = lookup.get(key('funnel', funnel.id));
    for (const funnelNode of funnel.nodes || []) {
      connect(current, productById.get(funnelNode.offerId));
      connect(current, icpById.get(funnelNode.icpId));
      if (funnelNode.subType === 'checkout' && funnelNode.offerId) {
        connect(current, lookup.get(key('checkout', funnelNode.offerId || '')));
      }
    }
  });
  creatives.filter(creative => creative.origin === 'own').forEach(creative => connect(lookup.get(key('creative', creative.id)), productById.get(creative.productId)));
  ideas.forEach(idea => {
    const current = nodes.find(entry => entry.nodeKind === 'idea' && entry.sourceId === idea.id)!;
    (idea.canvasIds || []).forEach(id => connect(current, lookup.get(key('canvas', id))));
    idea.relations.forEach(relation => {
      const target = ideas.find(entry => entry.id === relation.id);
      if (target) connect(current, nodes.find(entry => entry.nodeKind === 'idea' && entry.sourceId === target.id));
      else {
        const prefixed = relation.id.startsWith('studio:') ? relation.id.slice('studio:'.length) : '';
        const [kind, ...rest] = prefixed.split(':');
        if (kind && rest.length) connect(current, lookup.get(key(kind as StudioNodeKind, rest.join(':'))));
      }
    });
  });

  // A checkout is a configuration view derived from a product; it carries no order, payment, or revenue data.
  products.filter(product => product.active !== false && (!product.displayContext || ['CHECKOUT', 'BOTH'].includes(product.displayContext))).forEach(product => {
    const checkout = node('checkout', product.id, `Checkout · ${product.name}`, 'Página de checkout configurada para este produto.', `/checkout/${encodeURIComponent(orgId)}?offerId=${encodeURIComponent(product.id)}`, 'Checkout próprio');
    add(checkout);
    connect(checkout, productById.get(product.id));
  });
  funnels.forEach(funnel => (funnel.nodes || []).filter((funnelNode) => funnelNode.subType === 'checkout' && funnelNode.offerId).forEach((funnelNode) => connect(lookup.get(key('funnel', funnel.id)), lookup.get(key('checkout', funnelNode.offerId || '')))));

  const active = memories.filter(m=>m.state==='Aprovada' && !expired(m));
  for (const m of active) {
    const entry=node('memory',m.id,m.title,m.body,'/wiki?view=memory&id='+m.id,[m.category,m.type,m.subject,m.source,m.agents.join(', '),new Date(m.updatedAt).toISOString().slice(0,10)].filter(Boolean).join(' · '));
    add(entry);
  }
  const byId = new Map(nodes.map(n=>[n.id,n]));
  for(const m of active)for(const id of m.links)connect(byId.get(memoryId(m.id)),byId.get(id),'Memória local');
  const visible = new Set(nodes.map(entry=>entry.id));
  for(const entry of nodes) entry.relations=entry.relations.filter(relation=>visible.has(relation.id));
  return nodes;
}

export const studioKindLabel: Record<StudioNodeKind, string> = {
  memory:'Memória local', idea: 'Ideia', product: 'Produto', icp: 'ICP', 'offer-blueprint': 'Oferta', funnel: 'Funil', creative: 'Criativo', canvas: 'Prancheta', checkout: 'Checkout'
};
