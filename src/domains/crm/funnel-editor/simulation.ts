import type { FunnelBlueprint } from '@/types';

interface FunnelSimulation {
  totalRevenue: number;
  estimatedCost: number;
  netProfit: number;
  roas: number;
  bottleneckIds: string[];
  trafficMap: Record<string, number>;
  edgeTraffic: Record<string, number>;
  skippedEdges: number;
}

export function simulateFunnelTraffic(
  funnel: Pick<FunnelBlueprint, 'nodes' | 'connections'> | null,
  initialTrafficInput: number,
): FunnelSimulation {
  if (!funnel) return { totalRevenue: 0, estimatedCost: 0, netProfit: 0, roas: 0, bottleneckIds: [], trafficMap: {}, edgeTraffic: {}, skippedEdges: 0 };

  let totalRevenue = 0;
  let estimatedCost = 0;
  const bottleneckIds: string[] = [];

  const trafficMap: Record<string, number> = {};

  const nodesById = new Map(funnel.nodes.map(node => [node.id, node]));
  const trafficNodes = funnel.nodes.filter(n => n.type === 'traffic');
  const initialPerSource = trafficNodes.length > 0 ? initialTrafficInput / trafficNodes.length : initialTrafficInput;

  trafficNodes.forEach(tNode => {
    trafficMap[tNode.id] = initialPerSource;
    if (tNode.costPerClick && tNode.costPerClick > 0) {
      const clickRate = (tNode.conversionRate ?? 0) / 100;
      estimatedCost += initialPerSource * clickRate * tNode.costPerClick;
    }
  });

  // Process reachable edges in topological order, even if the editor saved
  // downstream links first. Exclude return paths from this single-pass model.
  const outgoing = new Map<string, typeof funnel.connections>();
  const edgeTraffic: Record<string, number> = Object.create(null);
  let skippedEdges = 0;
  for (const edge of funnel.connections) {
    const to = nodesById.get(edge.toNodeId);
    if (!to || !nodesById.has(edge.fromNodeId) || edge.intent === 'loop' || to.type === 'traffic') {
      skippedEdges++;
      continue;
    }
    const edges = outgoing.get(edge.fromNodeId) ?? [];
    edges.push(edge);
    outgoing.set(edge.fromNodeId, edges);
  }
  const ordered: string[] = [];
  const active = new Set<string>();
  const seen = new Set<string>();
  function visit(id: string) {
    if (seen.has(id)) return;
    seen.add(id);
    active.add(id);
    const edges = (outgoing.get(id) ?? []).filter(edge => {
      if (active.has(edge.toNodeId)) {
        skippedEdges++;
        return false;
      }
      visit(edge.toNodeId);
      return true;
    });
    outgoing.set(id, edges);
    active.delete(id);
    ordered.push(id);
  }
  trafficNodes.forEach(node => visit(node.id));
  for (const id of ordered.reverse()) {
    const node = nodesById.get(id)!;
    const edges = outgoing.get(id) ?? [];
    const visitors = trafficMap[id] || 0;
    const rate = Math.max(0, Math.min(node.conversionRate ?? 0, 100));
    if (visitors > 0 && (node.type === 'page' || node.type === 'offer') &&
      node.conversionRate != null && rate < 3) bottleneckIds.push(id);
    for (const edge of edges) {
      const volume = visitors * rate / 100 / edges.length;
      edgeTraffic[edge.id] = volume;
      trafficMap[edge.toNodeId] = (trafficMap[edge.toNodeId] || 0) + volume;
    }
  }

  funnel.nodes.forEach(node => {
    if (node.type !== 'offer' || !node.price) return;
    const offerVisitors = funnel.connections.length === 0
      ? initialTrafficInput
      : (trafficMap[node.id] || 0);
    const buyers = offerVisitors * ((node.conversionRate ?? 0) / 100);
    totalRevenue += (node.subType.startsWith('affiliate_') || node.productCategory === 'affiliate')
      ? buyers * node.price * ((node.commissionRate ?? (node.dataBinding ? 0 : 10)) / 100)
      : buyers * node.price;
  });

  const netProfit = totalRevenue - estimatedCost;
  const roas = estimatedCost > 0 ? totalRevenue / estimatedCost : totalRevenue > 0 ? 99 : 0;

  return {
    totalRevenue,
    estimatedCost,
    netProfit,
    roas,
    bottleneckIds,
    skippedEdges,
    edgeTraffic,
    trafficMap
  };
}
