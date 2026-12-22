import { period } from './report.js';
import { orgRef } from '../_operations/store.js';
import { expiringCache } from '../_utils/expiringCache.js';
import { operationalCosts, type Insight } from '../../src/shared/financeInsight.js';
const cache = expiringCache<Insight>(180000, 12);
export function financeInsight(org: string, from: unknown, to: unknown) {
  const range = period(from, to);
  return cache.get(JSON.stringify([org, range.start, range.end]), async () => {
    const root = orgRef(org),
      limit = 500;
    const rows = (collection: string, field: string, ...fields: string[]) =>
      root
        .collection(collection)
        .where(field, '>=', range.start)
        .where(field, '<=', range.end)
        .select(...fields)
        .limit(limit + 1)
        .get();
    const [orders, results, history, agents] = await Promise.all([
      rows('ecommerce_purchases', 'createdAt', 'supplierId', 'supplierName', 'status', 'lines'),
      rows('operationExecutions', 'createdAtMs', 'agentId', 'status', 'actualCostCents', 'costEstimated'),
      rows('enterpriseAutomationRuns', 'createdAt', 'flow.id', 'flow.name', 'status'),
      root.collection('operationAgents').select('name').limit(81).get(),
    ]);
    return operationalCosts(
      orders.docs.slice(0, limit).map((d) => d.data()),
      results.docs.slice(0, limit).map((d) => d.data()),
      history.docs
        .slice(0, limit)
        .map((d) => ({
          'flow.id': d.get('flow.id'),
          'flow.name': d.get('flow.name'),
          status: d.get('status'),
        })),
      new Map(agents.docs.map((d) => [d.id, String(d.get('name') || 'Agente')])),
      [orders, results, history].some((q) => q.size > limit) || agents.size > 80,
    );
  });
}
