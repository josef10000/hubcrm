import { expect, it } from 'vitest';
import { compareVariants, modelPaths } from './scenario';
import type { FunnelNode } from '@/types';
it('does not duplicate budget or commissions when paths merge', () => {
  const nodes: FunnelNode[] = [
    {
      id: 'a',
      label: 'Ad',
      x: 0,
      y: 0,
      type: 'traffic',
      subType: 'meta_ads',
      costPerClick: 1,
      conversionRate: 100,
    },
    ...['b', 'c'].map((id) => ({
      id,
      label: id,
      x: 0,
      y: 0,
      type: 'page' as const,
      subType: 'checkout' as const,
      conversionRate: 50,
    })),
    {
      id: 'd',
      label: 'Offer',
      x: 0,
      y: 0,
      type: 'offer',
      subType: 'affiliate_product',
      price: 100,
      conversionRate: 10,
      commissionRate: 30,
    },
  ];
  const connections = ['ab', 'ac', 'bd', 'cd', 'db'].map((id) => ({ id, fromNodeId: id[0], toNodeId: id[1] }));
  const model = modelPaths({ nodes, connections }, 100);
  expect(model.paths.map((p) => p.profit)).toEqual([25, 25]);
  expect(model.result.netProfit).toBe(50);
});
it('rejects impossible samples and marks small samples as inconclusive', () => {
  expect(compareVariants(10, 11, 100, 10)).toBeNull();
  expect(compareVariants(100, 0, 100, 20)?.significant).toBeNull();
  expect(compareVariants(100, 10, 100, 30)?.significant).toBe(true);
  expect(compareVariants(100, 10, 100, 11)?.significant).toBe(false);
});
