import type { MouseEvent } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  Eye,
  Pencil,
  Pin,
  Trash2,
} from "lucide-react";
import type { FunnelBlueprint, FunnelNode, ICP } from "@/types";
import { FUNNEL_BLOCK_CATALOG } from "../../constants/funnelTemplates";
import { EMOTION_MAP, STICKY_COLORS, getNodeAppearance } from "./appearance";
import type { FunnelDataRecord } from "../data/catalogTypes";
import type { FunnelBindingState } from "../data/resolveFunnelData";
import { safeProductUrl } from "@/shared/products/productConfiguration";
import { getNodeDimensions } from "../geometry";
import { FunnelNodeIcon } from "./FunnelNodeIcon";

interface FunnelCanvasNodeProps {
  node: FunnelNode;
  zoom?: number;
  focused?: boolean;
  linkedRecord?: FunnelDataRecord;
  bindingState?: FunnelBindingState;
  isSelected: boolean;
  isConnectingSource: boolean;
  isBottleneck: boolean;
  heat?: number;
  calculatedTraffic: number;
  observedMetrics?: {
    visits?: number;
    conversions?: number;
    spendCents?: number;
    revenueCents?: number;
  };
  shouldDim: boolean;
  isSimulationActive: boolean;
  linkedICP?: ICP;
  linkedTarget?: FunnelBlueprint;
  onHover(nodeId: string | null): void;
  onMouseDown(event: MouseEvent, node: FunnelNode): void;
  onOpenEditor(node: FunnelNode): void;
  onStartConnection(event: MouseEvent, nodeId: string): void;
  onInspectSubFunnel(funnelId?: string): void;
  onUpdateNode(nodeId: string, changes: Partial<FunnelNode>): void;
  onRemoveNode(nodeId: string): void;
}

export function FunnelCanvasNode({
  node,
  zoom = 1,
  focused = false,
  linkedRecord,
  bindingState,
  isSelected,
  isConnectingSource,
  isBottleneck,
  heat = 0,
  calculatedTraffic,
  observedMetrics,
  shouldDim,
  isSimulationActive,
  linkedICP,
  linkedTarget,
  onHover,
  onMouseDown,
  onOpenEditor,
  onStartConnection,
  onInspectSubFunnel,
  onUpdateNode,
  onRemoveNode,
}: FunnelCanvasNodeProps) {
  const meta = FUNNEL_BLOCK_CATALOG.find(
    (block) => block.subType === node.subType,
  );
  const dimensions = getNodeDimensions(node.subType);
  const appearance = getNodeAppearance(node);
  const compact = zoom < 0.65;
  const detailed = zoom >= 1.05;
  const note = node.subType === "sticky_note";
  const noteStyle =
    STICKY_COLORS[node.noteColor || "yellow"] || STICKY_COLORS.yellow;
  const emotion =
    node.subType === "customer_emotion"
      ? EMOTION_MAP[node.emotionLevel || "happy"]
      : undefined;
  const imageUrl = safeProductUrl(linkedRecord?.imageUrl);
  const publicUrl = safeProductUrl(node.url);
  const targetPath =
    linkedRecord?.targetPath?.startsWith("/") &&
    !linkedRecord.targetPath.startsWith("//")
      ? linkedRecord.targetPath
      : "";
  const { visits, conversions } = observedMetrics ?? {};
  const observedRate = visits !== undefined && visits >= 30 &&
    conversions !== undefined && conversions >= 0 && conversions <= visits
    ? conversions * 100 / visits : undefined;
  const belowPlan = !isSimulationActive && observedRate !== undefined &&
    node.conversionRate != null && observedRate < node.conversionRate;
  const highlighted = isSelected || focused || isConnectingSource;
  const openEditor = (event: MouseEvent) => {
    event.stopPropagation();
    onOpenEditor(node);
  };

  return (
    <article
      data-funnel-node={node.id}
      data-node-detail={compact ? "compact" : detailed ? "detailed" : "normal"}
      onMouseEnter={() => onHover(node.id)}
      onMouseLeave={() => onHover(null)}
      onMouseDown={(event) => onMouseDown(event, node)}
      style={{
        left: node.x,
        top: node.y,
        width: dimensions.width,
        height: dimensions.height,
        borderColor: highlighted ? appearance.color : undefined,
        boxShadow: heat > 0 ? `inset 0 -8px 24px hsl(${160*(1-Math.sqrt(heat))} 85% 55% / ${0.14+0.36*Math.sqrt(heat)}), 0 0 0 1px ${appearance.color}55` : highlighted
          ? `0 0 0 2px ${appearance.color}35, 0 16px 42px #0005`
          : "0 12px 32px #0003",
      }}
      className={`absolute z-20 flex flex-col rounded-2xl border pointer-events-auto select-none transition-[border-color,box-shadow,opacity] duration-150 motion-reduce:transition-none ${note ? noteStyle.bg + " " + noteStyle.border + " cursor-grab active:cursor-grabbing" : "border-white/[0.12] bg-[#0c1322]/95 text-white backdrop-blur-xl cursor-grab active:cursor-grabbing"} ${shouldDim ? "opacity-25 hover:opacity-100" : "opacity-100"}`}
    >
      <div
        className="pointer-events-none absolute inset-x-5 top-0 h-px"
        style={{ background: appearance.color }}
      />
      <span
        className="absolute -left-1.5 top-1/2 z-30 h-3 w-3 -translate-y-1/2 rounded-full border-2 bg-[#0a1020]"
        style={{ borderColor: appearance.color }}
        aria-hidden="true"
      />
      <button
        type="button"
        onMouseDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          onStartConnection(event, node.id);
        }}
        aria-label={`Conectar ${node.label}`}
        title="Conectar à próxima etapa"
        className="absolute -right-1.5 top-1/2 z-30 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-white/80 transition-transform hover:scale-125"
        style={{ background: appearance.color }}
      />
      {(isBottleneck || belowPlan) && (
        <span title={belowPlan ? "Conversão abaixo da meta no último período observado com pelo menos 30 visitas. Confira a origem do tráfego e o rastreamento." : "Taxa projetada abaixo de 3%"} className="absolute -top-3 right-2 flex items-center gap-1 rounded-full border border-rose-300/30 bg-rose-950 px-2 py-1 text-[9px] font-semibold text-rose-200">
          <AlertTriangle size={10} />
          {belowPlan ? "Abaixo da meta · " + observedRate.toLocaleString("pt-BR", {maximumFractionDigits: 1}) + "% de " + node.conversionRate + "%" : "Gargalo projetado"}
        </span>
      )}

      <header
        className={`${compact ? "hidden" : "flex"} h-11 shrink-0 items-center justify-between border-b px-3 ${note ? "border-black/10" : "border-white/[0.06]"}`}
      >
        <span
          className={`flex items-center gap-1.5 text-[10px] font-semibold ${note ? "text-black/50" : "text-slate-400"}`}
        >
          {note ? (
            <Pin size={12} />
          ) : (
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: appearance.color }}
            />
          )}
          {appearance.label}
        </span>
        <div
          className="flex items-center gap-0.5"
          onMouseDown={(event) => event.stopPropagation()}
        >
          {node.subType === "linked_funnel" && node.linkedFunnelId && (
            <button
              type="button"
              aria-label={`Visualizar ${node.label}`}
              title="Visualizar subfunil"
              onClick={(event) => {
                event.stopPropagation();
                onInspectSubFunnel(node.linkedFunnelId);
              }}
              className="rounded-md p-1.5 text-indigo-300 hover:bg-white/10"
            >
              <Eye size={12} />
            </button>
          )}
          <button
            type="button"
            onClick={openEditor}
            aria-label={`Editar ${node.label}`}
            title="Editar etapa"
            className={`rounded-md p-1.5 ${note ? "text-black/60 hover:bg-black/10" : "text-slate-400 hover:bg-white/10 hover:text-white"}`}
          >
            <Pencil size={12} />
          </button>
          {note && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onRemoveNode(node.id);
              }}
              aria-label="Excluir nota"
              className="rounded-md p-1.5 text-black/50 hover:bg-black/10"
            >
              <Trash2 size={12} />
            </button>
          )}
        </div>
      </header>

      {note ? (
        <div className="flex min-h-0 flex-1 flex-col px-3 py-2">
          <input
            aria-label="Título da nota"
            value={node.label}
            onChange={(event) =>
              onUpdateNode(node.id, { label: event.target.value })
            }
            onMouseDown={(event) => event.stopPropagation()}
            className="w-full shrink-0 rounded bg-transparent text-xs font-semibold text-black/80 outline-none focus:ring-1 focus:ring-black/20"
          />
          {compact ? (
            <p className="mt-3 line-clamp-3 text-xs text-black/60">
              {node.notes}
            </p>
          ) : (
            <textarea
              aria-label="Texto da nota"
              value={node.notes || ""}
              onChange={(event) =>
                onUpdateNode(node.id, { notes: event.target.value })
              }
              onMouseDown={(event) => event.stopPropagation()}
              placeholder="Escreva sua ideia…"
              className="mt-2 min-h-0 flex-1 resize-none rounded bg-transparent p-1 text-xs leading-relaxed text-black/80 outline-none placeholder:text-black/40 focus:ring-1 focus:ring-black/20"
            />
          )}
          {!compact && (
            <div className="mt-2 flex shrink-0 gap-1.5 border-t border-black/10 pt-2">
              {Object.entries(STICKY_COLORS).map(([color, style]) => (
                <button
                  key={color}
                  type="button"
                  aria-label={style.title}
                  onMouseDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.stopPropagation();
                    onUpdateNode(node.id, { noteColor: color });
                  }}
                  className={`h-3 w-3 rounded-full border border-black/20 ${style.dot} ${node.noteColor === color ? "ring-1 ring-black/50" : ""}`}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div
          className={`flex min-h-0 flex-1 flex-col overflow-hidden p-3 ${compact ? "justify-center" : ""}`}
        >
          <div
            className={`flex min-w-0 gap-2.5 ${compact ? "items-center" : "items-start"}`}
          >
            <div
              className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border ${compact ? "h-10 w-10" : "h-11 w-11"}`}
              style={{
                background: appearance.color + "12",
                borderColor: appearance.color + "25",
                color: appearance.color,
              }}
            >
              {emotion ? (
                <span className="text-2xl">{emotion.emoji}</span>
              ) : (
                <FunnelNodeIcon
                  name={meta?.iconName || "Layers"}
                  size={compact ? 20 : 19}
                />
              )}
              {imageUrl && !compact && (
                <img
                  key={imageUrl}
                  src={imageUrl}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 h-full w-full bg-[#0c1322] object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h4
                className={`${compact ? "line-clamp-2 text-sm" : "line-clamp-2 text-xs"} font-semibold leading-snug text-slate-100`}
                title={node.label}
              >
                {node.label}
              </h4>
              {!compact && (
                <p className="mt-1 truncate text-[10px] text-slate-500">
                  {linkedRecord?.planLabel ||
                    emotion?.label ||
                    (node.subType === "linked_funnel"
                      ? linkedTarget
                        ? `${linkedTarget.nodes.length} etapas`
                        : "Funil vinculado"
                      : node.subtitle || meta?.name)}
                </p>
              )}
            </div>
          </div>
          {!compact && (
            <>
              <div className="mt-auto flex items-center justify-between gap-2 pt-2 text-[11px]">
                {node.type === "offer" ? (
                  <strong className="truncate font-semibold text-emerald-300">
                    {node.price !== undefined
                      ? node.price.toLocaleString("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        })
                      : "Preço a definir"}
                  </strong>
                ) : node.subType === "icp_persona" &&
                  linkedICP?.avgTicket !== undefined ? (
                  <span className="text-amber-200">
                    Ticket{" "}
                    {linkedICP.avgTicket.toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </span>
                ) : (
                  <span className="truncate text-slate-500">
                    {node.status === "live"
                      ? "Publicado"
                      : node.status === "ready"
                        ? "Pronto"
                        : node.status === "in_progress"
                          ? "Em andamento"
                          : "Planejamento"}
                  </span>
                )}
                {(node.type === "offer" ||
                  node.type === "traffic" ||
                  node.type === "page") && (
                  <span className="shrink-0 text-slate-500">
                    {node.conversionRate === undefined
                      ? "Taxa a definir"
                      : `${node.conversionRate}%`}
                  </span>
                )}
              </div>
              <div className="mt-2 flex min-h-6 items-center justify-between gap-2 border-t border-white/[0.06] pt-2 text-[9px]">
                <span
                  className={
                    bindingState === "missing"
                      ? "text-amber-300"
                      : bindingState === "linked"
                        ? "text-teal-300/80"
                        : "text-slate-500"
                  }
                >
                  {bindingState === "missing"
                    ? "Cadastro indisponível"
                    : bindingState === "loading"
                      ? "Carregando cadastro…"
                      : bindingState === "linked"
                        ? "Dados vinculados"
                        : "Etapa manual"}
                </span>
                {detailed && (
                  <span
                    className="flex items-center gap-2"
                    onMouseDown={(event) => event.stopPropagation()}
                  >
                    {publicUrl && (
                      <a
                        href={publicUrl}
                        onClick={(event) => event.stopPropagation()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-teal-300 hover:text-white"
                        title="Abrir link"
                      >
                        Abrir <ExternalLink className="inline" size={9} />
                      </a>
                    )}
                    {targetPath && (
                      <a
                        href={targetPath}
                        onClick={(event) => event.stopPropagation()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-300 hover:text-white"
                        title="Abrir cadastro"
                      >
                        Cadastro
                      </a>
                    )}
                  </span>
                )}
              </div>
              {detailed &&
                (observedMetrics?.visits !== undefined ||
                  observedMetrics?.conversions !== undefined ||
                  (isSimulationActive && calculatedTraffic > 0)) && (
                  <div className="mt-1.5 flex gap-2 text-[9px] text-slate-400">
                    {observedMetrics?.visits !== undefined && (
                      <span>
                        {observedMetrics.visits.toLocaleString("pt-BR")} visitas
                      </span>
                    )}
                    {observedMetrics?.conversions !== undefined && (
                      <span>
                        {observedMetrics.conversions.toLocaleString("pt-BR")}{" "}
                        conversões
                      </span>
                    )}
                    {isSimulationActive && calculatedTraffic > 0 && (
                      <span>
                        Proj.{" "}
                        {Math.round(calculatedTraffic).toLocaleString("pt-BR")}
                      </span>
                    )}
                  </div>
                )}
            </>
          )}
        </div>
      )}
    </article>
  );
}
