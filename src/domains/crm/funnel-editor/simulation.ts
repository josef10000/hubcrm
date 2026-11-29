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
      estimatedCost += initialPerSource * tNode.costPerClick;
    }
  });

  funnel.connections.forEach(conn => {
    const fromTraffic = trafficMap[conn.fromNodeId] || 0;
    const fromNode = nodesById.get(conn.fromNodeId);
    const toNode = nodesById.get(conn.toNodeId);

    if (fromNode && toNode) {
      const convRate = (fromNode.conversionRate || 100) / 100;
      const convertedVisitors = fromTraffic * convRate;
      trafficMap[toNode.id] = (trafficMap[toNode.id] || 0) + convertedVisitors;

      if (toNode.type === 'offer' && toNode.price) {
        const offerVisitors = trafficMap[toNode.id];
        const offerConv = (toNode.conversionRate || 100) / 100;
        if (toNode.subType.startsWith('affiliate_')) {
          const commRate = (toNode.commissionRate || 10) / 100;
          totalRevenue += offerVisitors * offerConv * (toNode.price * commRate);
        } else {
          totalRevenue += offerVisitors * offerConv * toNode.price;
        }
      }

      if ((fromNode.type === 'page' || fromNode.type === 'offer') && (fromNode.conversionRate || 0) < 3.0) {
        if (!bottleneckIds.includes(fromNode.id)) {
          bottleneckIds.push(fromNode.id);
        }
      }
    }
  });

  if (funnel.connections.length === 0) {
    funnel.nodes.forEach(n => {
      if (n.type === 'offer' && n.price) {
        const buyers = initialTrafficInput * ((n.conversionRate || 3) / 100);
        totalRevenue += buyers * n.price;
      }
    });
  }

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
