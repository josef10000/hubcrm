import type { FunnelBlueprint, FunnelFrame } from '@/types';
import { getNodeDimensions } from './geometry';

export function frameProjection(
  funnel: Pick<FunnelBlueprint, 'nodes' | 'connections' | 'frames'>,
  folded: ReadonlySet<string>,
) {
  const owners = new Map<string, FunnelFrame>();
  const counts = new Map<string, number>();
  const frames = funnel.frames?.filter((frame) => folded.has(frame.id)) ?? [];
  if (!frames.length) return { owners, counts, graph: funnel };
  const nodes = funnel.nodes.map((node) => {
    const { width, height } = getNodeDimensions(node.subType);
    const x = node.x + width / 2,
      y = node.y + height / 2;
    const frame = frames.find((f) => x >= f.x && x <= f.x + f.width && y >= f.y && y <= f.y + f.height);
    if (!frame) return node;
    owners.set(node.id, frame);
    counts.set(frame.id, (counts.get(frame.id) ?? 0) + 1);
    // Keep the original port IDs; only the drawing anchors move.
    return { ...node, x: frame.x + (248 - width) / 2, y: frame.y + 32 - height / 2 };
  });
  const connections = funnel.connections.filter((edge) => {
    const owner = owners.get(edge.fromNodeId);
    return !owner || owner !== owners.get(edge.toNodeId);
  });
  return { owners, counts, graph: { nodes, connections } };
}
