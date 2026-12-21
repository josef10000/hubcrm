import type { FunnelBlueprint } from '@/types';
import { simulateFunnelTraffic } from './simulation';

export function compareVariants(a: number, x: number, b: number, y: number) {
  if (![a, x, b, y].every(Number.isSafeInteger) || a < 1 || b < 1 || x < 0 || y < 0 || x > a || y > b)
    return null;
  const delta = y / b - x / a;
  if (Math.min(x, y, a - x, b - y) < 10) return { delta, significant: null };
  const p = (x + y) / (a + b);
  return { delta, significant: Math.abs(delta) > 1.96 * Math.sqrt(p * (1 - p) * (1 / a + 1 / b)) };
}

export function modelPaths(funnel: Pick<FunnelBlueprint, 'nodes' | 'connections'>, reach: number) {
  const result = simulateFunnelTraffic(funnel, reach);
  const starts = funnel.nodes.filter((n) => n.type === 'traffic');
  const nodes = new Map(funnel.nodes.map((n) => [n.id, n]));
  const out = new Map<string, string[]>();
  for (const edge of funnel.connections) {
    if (!(result.edgeTraffic[edge.id] > 0)) continue;
    const ids = out.get(edge.fromNodeId) ?? [];
    ids.push(edge.toNodeId);
    out.set(edge.fromNodeId, ids);
  }
  // Apportion upstream investment and earned commissions equally at each split,
  // preserving distinct journeys even when branches merge again.
  const stack = starts.map((n) => ({
    id: n.id,
    visits: reach / starts.length,
    value: 0,
    labels: [] as string[],
  }));
  const paths: { name: string; profit: number }[] = [];
  let remaining = 2000;
  while (stack.length && remaining-- > 0) {
    const { id, visits, value, labels } = stack.pop()!;
    const node = nodes.get(id)!;
    const names = [...labels, node.label];
    const converted = (visits * (node.conversionRate ?? 0)) / 100;
    let profit = value;
    if (node.type === 'traffic') profit -= converted * Math.max(0, node.costPerClick ?? 0);
    if (node.type === 'offer') {
      const share =
        node.subType.startsWith('affiliate_') || node.productCategory === 'affiliate'
          ? (node.commissionRate ?? (node.dataBinding ? 0 : 10)) / 100
          : 1;
      profit += converted * (node.price ?? 0) * share;
    }
    const next = out.get(id) ?? [];
    if (!next.length) paths.push({ name: names.join(' → '), profit });
    else
      for (const child of next)
        stack.push({ id: child, visits: converted / next.length, value: profit / next.length, labels: names });
  }
  return { result, partial: stack.length > 0, paths: paths.sort((a, b) => b.profit - a.profit) };
}
