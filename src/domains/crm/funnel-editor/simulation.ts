import type { FunnelBlueprint } from '@/types';

interface FunnelSimulation {
  totalRevenue: number;
  estimatedCost: number;
  netProfit: number;
  roas: number;
  bottleneckIds: string[];
  trafficMap: Record<string, number>;
}

export function simulateFunnelTraffic(
  funnel: Pick<FunnelBlueprint, 'nodes' | 'connections'> | null,
  initialTrafficInput: number,
): FunnelSimulation {
  if (!funnel) return { totalRevenue: 0, estimatedCost: 0, netProfit: 0, roas: 0, bottleneckIds: [], trafficMap: {} };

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

  funnel.connections.forEach(conn => {
    const fromTraffic = trafficMap[conn.fromNodeId] || 0;
    const fromNode = nodesById.get(conn.fromNodeId);
    const toNode = nodesById.get(conn.toNodeId);

    if (fromNode && toNode) {
      const convRate = (fromNode.conversionRate ?? 0) / 100;
      const convertedVisitors = fromTraffic * convRate;
      trafficMap[toNode.id] = (trafficMap[toNode.id] || 0) + convertedVisitors;

      if ((fromNode.type === 'page' || fromNode.type === 'offer') && (fromNode.conversionRate || 0) < 3.0) {
        if (!bottleneckIds.includes(fromNode.id)) {
          bottleneckIds.push(fromNode.id);
        }
      }
    }
  });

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
    trafficMap
  };
}
