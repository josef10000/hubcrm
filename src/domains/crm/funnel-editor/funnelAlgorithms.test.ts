import { describe, expect, it } from 'vitest';
import type { FunnelConnection, FunnelNode } from '@/types';
import { calculateConnectionPath } from './geometry';
import { arrangeFunnelNodes } from './layout';
import { simulateFunnelTraffic } from './simulation';

function node(id: string, type: FunnelNode['type'], subType: FunnelNode['subType'], data: Partial<FunnelNode> = {}): FunnelNode {
  return { id, type, subType, label: id, x: 0, y: 0, ...data };
}

function connection(fromNodeId: string, toNodeId: string): FunnelConnection {
  return { id: `${fromNodeId}-${toNodeId}`, fromNodeId, toNodeId };
}

describe('funnel layout and connections', () => {
  it('positions stages from traffic through conversion and keeps source coordinates intact', () => {
    const checkout = node('checkout', 'page', 'checkout');
    const traffic = node('traffic', 'traffic', 'meta_ads');
    const persona = node('persona', 'icp', 'icp_persona');
    const note = node('note', 'note', 'sticky_note');
    const layouts = arrangeFunnelNodes([checkout, traffic, persona, note]);

    expect(layouts).toMatchObject([
      { id: 'checkout', x: 440, y: 280 },
      { id: 'traffic', x: 100, y: 280 },
      { id: 'persona', x: 100, y: -40 },
      { id: 'note', x: 100, y: 610 },
    ]);
    expect(checkout).toMatchObject({ x: 0, y: 0 });
  });

  it('anchors connections to the actual side centers for nonstandard card sizes', () => {
    const note = node('note', 'note', 'sticky_note', { x: 50, y: 40 });
    const persona = node('persona', 'icp', 'icp_persona', { x: 506, y: 240 });

    expect(calculateConnectionPath(note, persona, 'orthogonal')).toBe('M 306 150 L 406 150 L 406 338 L 506 338');
    expect(calculateConnectionPath(note, persona, 'bezier')).toBe('M 306 150 C 406 150, 406 338, 506 338');
    expect(calculateConnectionPath(persona, note, 'orthogonal')).toMatch(/^M 754 338 .* L 50 150$/);
  });
});

describe('funnel traffic simulation', () => {
  it('allocates traffic, records ad costs, and calculates revenue from affiliate commissions', () => {
    const source = node('ad', 'traffic', 'meta_ads', { conversionRate: 100, costPerClick: 1 });
    const page = node('page', 'page', 'sales_page', { conversionRate: 2 });
    const offer = node('offer', 'offer', 'affiliate_product', { price: 200, commissionRate: 20, conversionRate: 25 });
    const funnel = { nodes: [source, page, offer], connections: [connection('ad', 'page'), connection('page', 'offer')] };

    expect(simulateFunnelTraffic(funnel, 100)).toMatchObject({
      totalRevenue: 20,
      estimatedCost: 100,
      netProfit: -80,
      roas: 0.2,
      bottleneckIds: ['page'],
      trafficMap: { ad: 100, page: 100, offer: 2 },
    });
    expect(simulateFunnelTraffic({
      ...funnel,
      nodes: [{ ...source, conversionRate: undefined }, page, offer],
    }, 100)).toMatchObject({ totalRevenue: 0, estimatedCost: 0 });
  });
});
