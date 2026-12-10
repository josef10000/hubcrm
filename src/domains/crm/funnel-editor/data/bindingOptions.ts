import type { FunnelDataSource, FunnelNode } from '@/types';
import type { FunnelDataRecord } from './catalogTypes';

export function sourcesForNode(node: FunnelNode): FunnelDataSource[] {
  if (['sticky_note', 'delay_timer', 'condition_branch', 'customer_emotion', 'pain_point', 'hesitation_doubt', 'aha_moment', 'friction_risk', 'delight_touch'].includes(node.subType)) return [];
  if (node.type === 'offer') return ['offers', 'commerce', 'affiliate'];
  if (node.subType === 'icp_persona' || node.type === 'icp') return ['icps'];
  if (node.subType === 'linked_funnel') return ['funnels'];
  if (node.type === 'page') return ['pages', 'offers', 'commerce', 'affiliate'];
  if (node.subType === 'support_ticket') return ['tickets'];
  if (node.subType === 'digital_delivery' || node.subType === 'physical_fulfillment') return ['offers', 'commerce', 'affiliate'];
  if (node.type === 'traffic') return ['channels', 'creatives', 'publications'];
  if (node.type === 'automation') return ['channels', 'publications', 'creatives'];
  return ['offers', 'commerce', 'affiliate', 'icps', 'funnels', 'tickets', 'publications', 'channels'];
}

export function recordsForNode(node: FunnelNode, records: readonly FunnelDataRecord[]) {
  const sources = sourcesForNode(node);
  return records.filter(record => sources.includes(record.source) &&
    (node.type !== 'offer' || record.category === (node.productCategory || (node.subType.startsWith('affiliate_') ? 'affiliate' : 'digital'))));
}
