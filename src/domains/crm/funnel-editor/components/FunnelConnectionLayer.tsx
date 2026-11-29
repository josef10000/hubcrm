import { useMemo } from 'react';
import type { FunnelBlueprint } from '@/types';
import { calculateConnectionPath } from '../geometry';
import { ROUTE_INTENTS } from './appearance';

interface FunnelConnectionLayerProps {
  funnel: Pick<FunnelBlueprint, 'nodes' | 'connections'>;
  routingStyle: NonNullable<FunnelBlueprint['routingStyle']>;
  selectedConnectionId: string | null;
  highlightedConnections: ReadonlySet<string>;
  dimUnrelated: boolean;
  onSelect(connectionId: string): void;
}

export function FunnelConnectionLayer({
  funnel, routingStyle, selectedConnectionId, highlightedConnections, dimUnrelated, onSelect,
}: FunnelConnectionLayerProps) {
  const nodesById = useMemo(() => new Map(funnel.nodes.map(node => [node.id, node])), [funnel.nodes]);

  return (
    <svg className="absolute inset-0 w-[50000px] h-[50000px] pointer-events-none -translate-x-[25000px] -translate-y-[25000px] overflow-visible">
      <g transform="translate(25000, 25000)">
        <defs>
          {/* Marcadores de Seta por Intenção */}
          <marker id="arrow-emerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
          </marker>
          <marker id="arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
          </marker>
          <marker id="arrow-purple" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#a855f7" />
          </marker>
          <marker id="arrow-rose" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#ec4899" />
          </marker>
          <marker id="arrow-indigo" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#6366f1" />
          </marker>
          <marker id="arrow-selected" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
          </marker>
        </defs>

        {funnel.connections.map(conn => {
          const fromNode = nodesById.get(conn.fromNodeId);
          const toNode = nodesById.get(conn.toNodeId);
          if (!fromNode || !toNode) return null;

          const pathData = calculateConnectionPath(fromNode, toNode, routingStyle);
          const isSelected = selectedConnectionId === conn.id;

          // Dimming Inteligente: se estiver no modo foco ou houver nó selecionado/hover
          const isTrailActive = highlightedConnections.has(conn.id);
          const shouldDim = dimUnrelated && !isTrailActive && !isSelected;

          const intentMeta = ROUTE_INTENTS[conn.intent || 'neutral'] || ROUTE_INTENTS.neutral;
          const lineColor = isSelected ? '#f43f5e' : (conn.color || intentMeta.stroke);
          const markerId = isSelected ? 'url(#arrow-selected)' : `url(#${intentMeta.markerId})`;

          return (
            <g
              key={conn.id}
              className={`pointer-events-auto cursor-pointer transition-opacity duration-300 ${
                shouldDim ? 'opacity-15' : 'opacity-100'
              }`}
            >
              {/* Linha invisível mais grossa para clique facilitado */}
              <path
                d={pathData}
                fill="none"
                stroke="transparent"
                strokeWidth="24"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(conn.id);
                }}
              />
              {/* Linha Visível */}
              <path
                d={pathData}
                fill="none"
                stroke={lineColor}
                strokeWidth={isSelected ? '3.5' : isTrailActive ? '3' : '2'}
                strokeDasharray={conn.intent === 'recovery' || conn.style === 'dashed' ? '6,6' : conn.intent === 'loop' || conn.style === 'animated' ? '8,4' : 'none'}
                className={conn.style === 'animated' || isTrailActive ? 'animate-pulse' : ''}
                markerEnd={markerId}
                style={{
                  filter: isSelected || isTrailActive ? `drop-shadow(0 0 6px ${lineColor})` : 'none'
                }}
              />
            </g>
          );
        })}
      </g>
    </svg>
  );
}
