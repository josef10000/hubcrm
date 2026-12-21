import { useId, useMemo } from "react";
import type { FunnelBlueprint } from "@/types";
import {
  calculateConnectionPath,
  getConnectionMidpoint,
  getNodeDimensions,
} from "../geometry";
import { ROUTE_INTENTS } from "./appearance";

interface FunnelConnectionLayerProps {
  funnel: Pick<FunnelBlueprint, "nodes" | "connections">;
  routingStyle: NonNullable<FunnelBlueprint["routingStyle"]>;
  selectedConnectionId: string | null;
  highlightedConnections: ReadonlySet<string>;
  dimUnrelated: boolean;
  animate?: boolean;
  flow?: Record<string,number>;
  onSelect(connectionId: string): void;
  onLabelChange?(connectionId: string, label: string): void;
}

export function FunnelConnectionLayer({
  funnel,
  routingStyle,
  selectedConnectionId,
  highlightedConnections,
  dimUnrelated,
  animate = true,
  flow,
  onSelect,
  onLabelChange,
}: FunnelConnectionLayerProps) {
  const nodesById = useMemo(
    () => new Map(funnel.nodes.map((node) => [node.id, node])),
    [funnel.nodes],
  );
  const peak = flow ? Math.max(1,...Object.values(flow)) : 1;
  const marker = "funnel-arrow-" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg
      className="absolute inset-0 w-[50000px] h-[50000px] pointer-events-none -translate-x-[25000px] -translate-y-[25000px] overflow-visible"
      aria-label="Conexões do funil"
    >
      <defs>
        <marker
          id={marker}
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="5"
          markerHeight="5"
          orient="auto"
        >
          <path d="M 1 1 L 9 5 L 1 9 z" fill="context-stroke" />
        </marker>
      </defs>
      <g transform="translate(25000, 25000)">
        {funnel.connections.map((connection) => {
          const from = nodesById.get(connection.fromNodeId),
            to = nodesById.get(connection.toNodeId);
          if (!from || !to) return null;
          const selected = selectedConnectionId === connection.id;
          const active = highlightedConnections.has(connection.id);
          const dimmed = dimUnrelated && !active && !selected;
          const intent =
            ROUTE_INTENTS[connection.intent || "neutral"] ||
            ROUTE_INTENTS.neutral;
          const color = selected
            ? "#c4d2ff"
            : connection.color || intent.stroke;
          const path = calculateConnectionPath(from, to, routingStyle);
          const midpoint = getConnectionMidpoint(from, to, routingStyle);
          const volume = flow?.[connection.id] ?? 0;
          const particles = animate && volume > 0 ? Math.min(4, Math.max(1, Math.ceil(Math.log10(volume+1)))) : 0;
          const labelWidth = Math.min(
            148,
            Math.max(
              64,
              Math.abs(to.x - from.x - getNodeDimensions(from.subType).width) -
                28,
            ),
          );
          const label = connection.label?.trim();
          const showLabel = Boolean(label || selected);
          return (
            <g
              key={connection.id}
              data-funnel-connection={connection.id}
              className="transition-opacity duration-150 motion-reduce:transition-none"
              opacity={dimmed ? 0.12 : selected || active ? 1 : 0.55}
            >
              <path
                d={path}
                fill="none"
                stroke="transparent"
                strokeWidth="22"
                className="pointer-events-auto cursor-pointer"
                onClick={(event) => {
                  event.stopPropagation();
                  onSelect(connection.id);
                }}
              />
              <path
                d={path}
                fill="none"
                stroke={color}
                strokeWidth={(selected ? 2.5 : active ? 2.2 : 1.5) + 3 * volume / peak}
                strokeDasharray={
                  connection.intent === "recovery" ||
                  connection.style === "dashed"
                    ? "5 5"
                    : connection.intent === "loop" ||
                        connection.style === "animated"
                      ? "7 4"
                      : undefined
                }
                markerEnd={`url(#${marker})`}
                className="pointer-events-none"
              />
              {particles>0 && !dimmed && <g aria-hidden="true" className="pointer-events-none motion-reduce:hidden">
                {Array.from({length:particles},(_,i)=><g key={i}>
                  <circle r="8" fill="#2dd4bf" opacity=".24"/>
                  <circle r="3.8" fill="#99f6e4" stroke="#0f766e" strokeWidth="1"/>
                  <animateMotion path={path} dur="3.4s" begin={(-3.4*i/particles)+'s'} repeatCount="indefinite"/>
                </g>)}
              </g>}
              {showLabel && (
                <foreignObject
                  x={midpoint.x - labelWidth / 2}
                  y={midpoint.y - 14}
                  width={labelWidth}
                  height="28"
                  className="overflow-visible pointer-events-auto"
                  onMouseDown={(event) => event.stopPropagation()}
                >
                  {selected && onLabelChange ? (
                    <input
                      aria-label="Rótulo da conexão"
                      maxLength={80}
                      value={connection.label || ""}
                      placeholder="Ex.: Comprou"
                      onChange={(event) =>
                        onLabelChange(connection.id, event.target.value)
                      }
                      onKeyDown={(event) => event.stopPropagation()}
                      className="h-7 w-full rounded-lg border border-indigo-300/40 bg-[#10192b] px-2 text-center text-[10px] text-indigo-100 outline-none focus:border-indigo-200"
                    />
                  ) : (
                    <button
                      type="button"
                      title={label}
                      onClick={(event) => {
                        event.stopPropagation();
                        onSelect(connection.id);
                      }}
                      className="h-7 w-full truncate rounded-lg border border-white/10 bg-[#0c1423]/95 px-2 text-[10px] text-slate-300 shadow-sm"
                    >
                      {label || intent.label}
                    </button>
                  )}
                </foreignObject>
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
