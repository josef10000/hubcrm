import { it, expect } from 'vitest';
import type { FunnelBlueprint } from '@/types';
import { frameProjection } from './frameProjection';
it('folds internal links into the frame without changing the saved pipeline', () => {
  const funnel = {
    frames: [{ id: 'A', x: 0, y: 0, width: 640, height: 310 }],
    nodes: [
      { id: 'x', x: 20, y: 50 },
      { id: 'y', x: 350, y: 50 },
      { id: 'z', x: 900, y: 50 },
    ],
    connections: [
      { fromNodeId: 'x', toNodeId: 'y' },
      { fromNodeId: 'y', toNodeId: 'z' },
    ],
  } as FunnelBlueprint;
  const folded = frameProjection(funnel, new Set(['A']));
  expect(folded.counts.get('A')).toBe(2);
  expect(folded.graph.connections).toEqual([funnel.connections[1]]);
  expect(folded.graph.nodes[1].x).toBe(0);
  expect(frameProjection(funnel, new Set()).graph.nodes[1].x).toBe(350);
  expect(funnel.connections.length).toBe(2);
});
