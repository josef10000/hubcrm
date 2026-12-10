import type { FunnelNode } from '@/types';
import { safeProductUrl } from '@/shared/products/productConfiguration';
import type { FunnelDataRecord, FunnelDataSource } from './catalogTypes';

export type FunnelBindingState = 'unbound' | 'linked' | 'missing' | 'loading';
export interface ResolvedFunnelNode {
  node: FunnelNode;
  record?: FunnelDataRecord;
  bindingState: FunnelBindingState;
}

function inferredBinding(node: FunnelNode) {
  if (node.dataBinding) return node.dataBinding;
  if (node.offerId) return { source: 'offers' as const, id: node.offerId };
  if (node.icpId) return { source: 'icps' as const, id: node.icpId };
  if (node.creativeId) return { source: 'creatives' as const, id: node.creativeId };
  if (node.linkedFunnelId) return { source: 'funnels' as const, id: node.linkedFunnelId };
  return undefined;
}

function normalizedLabel(label: string) {
  return label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function recordUrl(node: FunnelNode, record: FunnelDataRecord) {
  const links = record.links || [];
  const preferredLabel: Partial<Record<FunnelNode['subType'], string>> = {
    sales_page: 'venda', upsell_page: 'venda', bridge_page: 'venda',
    checkout: 'checkout', thank_you_page: 'obrigado', member_area: 'aplicativo', digital_delivery: 'aplicativo',
    support_ticket: 'suporte', live_chat: 'suporte', presale_support: 'suporte',
  };
  const desired = preferredLabel[node.subType];
  const preferred = desired && links.find(link => normalizedLabel(link.label).includes(desired));
  if (desired && record.kind === 'product' && record.category !== 'affiliate') return safeProductUrl(preferred ? preferred.url : undefined);
  return safeProductUrl(preferred ? preferred.url : record.url);
}

function price(value: number | undefined) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}

/** Resolve a view and simulation projection. The saved funnel stays a set of references. */
export function resolveFunnelNode(
  node: FunnelNode,
  records: readonly FunnelDataRecord[],
  loadedSources?: ReadonlySet<FunnelDataSource>,
): ResolvedFunnelNode {
  const binding = inferredBinding(node);
  if (!binding) return { node, bindingState: 'unbound' };
  const matches = records.filter(record => record.source === binding.source && record.id === binding.id &&
    (!binding.variantId || record.variantId === binding.variantId));
  const record = matches.length === 1 ? matches[0] : undefined;
  const incompatibleCategory = record?.kind === 'product' && node.productCategory && record.category !== node.productCategory;
  if (!record || incompatibleCategory) {
    const loading = loadedSources !== undefined && !loadedSources.has(binding.source);
    return {
      bindingState: loading ? 'loading' : 'missing',
      node: {
        ...node,
        label: loading ? 'Carregando cadastro…' : 'Cadastro indisponível',
        subtitle: loading ? 'Consultando os dados vinculados' : 'Selecione outro cadastro ou remova o vínculo',
        price: undefined,
        commissionRate: undefined,
        affiliateLink: undefined,
        url: undefined,
      },
    };
  }
  const commissionRate = typeof record.commissionRate === 'number' && Number.isFinite(record.commissionRate)
    ? Math.min(100, Math.max(0, record.commissionRate)) : undefined;
  return {
    bindingState: 'linked',
    record,
    node: {
      ...node,
      label: record.title || 'Sem título',
      subtitle: record.planLabel || record.description || '',
      price: record.kind === 'product' ? price(record.price) : undefined,
      commissionRate: record.category === 'affiliate' ? commissionRate : undefined,
      affiliateLink: record.category === 'affiliate' ? safeProductUrl(record.url) || undefined : undefined,
      url: recordUrl(node, record) || undefined,
      ...(record.kind === 'funnel' ? { linkedFunnelTitle: record.title } : {}),
    },
  };
}
