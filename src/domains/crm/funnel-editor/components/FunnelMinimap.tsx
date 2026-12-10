import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import { useMemo, useRef, type PointerEvent, type RefObject } from 'react';
import { Compass, X } from 'lucide-react';
import type { FunnelBlueprint } from '@/types';
import { getNodeDimensions } from '../geometry';

interface FunnelMinimapProps {
  funnel: Pick<FunnelBlueprint, 'nodes' | 'connections' | 'frames'>;
  canvasRef: RefObject<HTMLDivElement | null>;
  pan: { x: number; y: number };
  zoom: number;
  onPan(position: { x: number; y: number }): void;
  onClose(): void;
}

export function FunnelMinimap({
  funnel, canvasRef, pan, zoom, onPan, onClose,
}: FunnelMinimapProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useOutsideDismiss(true, onClose, panelRef);
  const svgRef = useRef<SVGSVGElement>(null);
  const nodesById = useMemo(() => new Map(funnel.nodes.map(node => [node.id, node])), [funnel.nodes]);

  let minX = -400, minY = -400, maxX = 2400, maxY = 1800;
  if (funnel.nodes.length > 0) {
    minX = Math.min(...funnel.nodes.map(n => n.x)) - 150;
    minY = Math.min(...funnel.nodes.map(n => n.y)) - 150;
    maxX = Math.max(...funnel.nodes.map(n => n.x + getNodeDimensions(n.subType).width)) + 150;
    maxY = Math.max(...funnel.nodes.map(n => n.y + getNodeDimensions(n.subType).height)) + 150;
  }

  const worldWidth = Math.max(1000, maxX - minX);
  const worldHeight = Math.max(700, maxY - minY);

  const mapWidth = 208;
  const mapHeight = 128;
  const scaleX = mapWidth / worldWidth;
  const scaleY = mapHeight / worldHeight;
  const scale = Math.min(scaleX, scaleY);

  const { width, height } = canvasRef.current?.getBoundingClientRect() ?? { width: window.innerWidth, height: window.innerHeight };
  const vpX = (-pan.x / zoom - minX) * scale;
  const vpY = (-pan.y / zoom - minY) * scale;
  const vpW = Math.max(10, (width / zoom) * scale);
  const vpH = Math.max(10, (height / zoom) * scale);

  const panToPoint = (event: PointerEvent<HTMLDivElement>) => {
    const svg = svgRef.current?.getBoundingClientRect();
    if (!svg?.width || !svg.height) return;
    const x = Math.max(0, Math.min(mapWidth, (event.clientX - svg.left) * mapWidth / svg.width));
    const y = Math.max(0, Math.min(mapHeight, (event.clientY - svg.top) * mapHeight / svg.height));
    onPan({
      x: Math.round(width / 2 - (minX + x / scale) * zoom),
      y: Math.round(height / 2 - (minY + y / scale) * zoom),
    });
  };

  return (
    <div ref={panelRef} className="absolute bottom-20 left-1/2 -translate-x-1/2 z-40 w-64 bg-[#090e1c]/95 border border-indigo-500/40 rounded-2xl shadow-2xl backdrop-blur-2xl p-2.5 overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-200">
      <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-white/10 text-[10px] font-black uppercase tracking-wider text-gray-400">
        <div className="flex items-center gap-1.5 text-indigo-400">
          <Compass className="w-3.5 h-3.5" />
          <span>Radar (Arraste para Mover)</span>
        </div>
        <button
          onClick={onClose}
          className="p-0.5 hover:text-white rounded hover:bg-white/10"
          title="Fechar Radar"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      <div
        className="relative w-full h-32 bg-black/80 rounded-xl overflow-hidden border border-white/10 cursor-grab active:cursor-grabbing select-none touch-none"
        onPointerDown={event => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          panToPoint(event);
        }}
        onPointerMove={event => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) panToPoint(event);
        }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${mapWidth} ${mapHeight}`}
          preserveAspectRatio="none"
          width={mapWidth}
          height={mapHeight}
          className="w-full h-full pointer-events-none"
        >
          {/* Molduras */}
          {(funnel.frames || []).map(f => (
            <rect
              key={f.id}
              x={(f.x - minX) * scale}
              y={(f.y - minY) * scale}
              width={Math.max(4, f.width * scale)}
              height={Math.max(4, f.height * scale)}
              fill="rgba(99, 102, 241, 0.15)"
              stroke="rgba(99, 102, 241, 0.4)"
              strokeWidth="1"
              rx="2"
            />
          ))}

          {/* Conexões */}
          {funnel.connections.map(c => {
            const fromN = nodesById.get(c.fromNodeId);
            const toN = nodesById.get(c.toNodeId);
            if (!fromN || !toN) return null;
            return (
              <line
                key={c.id}
                x1={(fromN.x + 100 - minX) * scale}
                y1={(fromN.y + 40 - minY) * scale}
                x2={(toN.x + 100 - minX) * scale}
                y2={(toN.y + 40 - minY) * scale}
                stroke="rgba(255, 255, 255, 0.25)"
                strokeWidth="1"
              />
            );
          })}

          {/* Nós */}
          {funnel.nodes.map(n => {
            const nodeColor = n.type === 'traffic' ? '#3b82f6' : (n.type === 'offer' ? '#10b981' : (n.type === 'page' ? '#6366f1' : '#f59e0b'));
            return (
              <rect
                key={n.id}
                x={(n.x - minX) * scale}
                y={(n.y - minY) * scale}
                width={Math.max(4, 200 * scale)}
                height={Math.max(3, 80 * scale)}
                fill={nodeColor}
                rx="1"
              />
            );
          })}

          {/* Viewport Box (Visor de Visualização Atual) */}
          <rect
            x={Math.max(0, vpX)}
            y={Math.max(0, vpY)}
            width={Math.min(mapWidth, vpW)}
            height={Math.min(mapHeight, vpH)}
            fill="rgba(99, 102, 241, 0.25)"
            stroke="#60a5fa"
            strokeWidth="2"
            rx="3"
          />
        </svg>
      </div>
    </div>
  );
}
