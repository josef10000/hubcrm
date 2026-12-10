import type { MouseEvent } from 'react';
import { AlertTriangle, ArrowRight, ExternalLink, Eye, GitFork, Pencil, Pin, Target, Trash2, Workflow } from 'lucide-react';
import type { FunnelBlueprint, FunnelNode, ICP } from '@/types';
import { FUNNEL_BLOCK_CATALOG } from '../../constants/funnelTemplates';
import { EMOTION_MAP, STICKY_COLORS } from './appearance';
import type { FunnelDataRecord } from '../data/catalogTypes';
import type { FunnelBindingState } from '../data/resolveFunnelData';
import { safeProductUrl } from '@/shared/products/productConfiguration';
import { FunnelNodeIcon } from './FunnelNodeIcon';

interface FunnelCanvasNodeProps {
  node: FunnelNode;
  linkedRecord?: FunnelDataRecord;
  bindingState?: FunnelBindingState;
  isSelected: boolean;
  isConnectingSource: boolean;
  isBottleneck: boolean;
  calculatedTraffic: number;
  observedMetrics?: { visits?: number; conversions?: number; spendCents?: number; revenueCents?: number };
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
  node, linkedRecord, bindingState, isSelected, isConnectingSource, isBottleneck, calculatedTraffic, observedMetrics, shouldDim,
  isSimulationActive, linkedICP, linkedTarget, onHover, onMouseDown, onOpenEditor,
  onStartConnection, onInspectSubFunnel, onUpdateNode, onRemoveNode,
}: FunnelCanvasNodeProps) {
  const meta = FUNNEL_BLOCK_CATALOG.find(block => block.subType === node.subType);

  // 📝 RENDERIZAÇÃO ESPECIAL DE POST-IT / NOTA ADESIVA
  if (node.subType === 'sticky_note') {
    const noteColor = (node.noteColor || 'yellow') as keyof typeof STICKY_COLORS;
    const style = STICKY_COLORS[noteColor] || STICKY_COLORS.yellow;
    return (
      <div
        onMouseEnter={() => onHover(node.id)}
        onMouseLeave={() => onHover(null)}
        onMouseDown={(e) => onMouseDown(e, node)}
        style={{ left: `${node.x}px`, top: `${node.y}px` }}
        className={`absolute w-64 p-4 rounded-2xl pointer-events-auto cursor-grab active:cursor-grabbing shadow-xl transition-[border-color,box-shadow,opacity] duration-150 border z-20 ${style.bg} ${style.border} ${
          isSelected ? 'ring-4 ring-indigo-500 scale-105 shadow-2xl' : 'hover:scale-[1.01]'
        } ${shouldDim ? 'opacity-25 hover:opacity-100' : 'opacity-100'}`}
      >
        {/* Alfinete no Topo e Cabeçalho */}
        <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-black/10">
          <div className="flex items-center gap-1.5 flex-1 mr-2">
            <Pin className="w-3.5 h-3.5 text-black/60 rotate-45 shrink-0" />
            <input
              type="text"
              value={node.label || 'Post-it'}
              onChange={(e) => {
                const newLabel = e.target.value;
                onUpdateNode(node.id, { label: newLabel });
              }}
              onMouseDown={(e) => e.stopPropagation()}
              className="bg-transparent text-[11px] font-black uppercase tracking-wider text-black/80 focus:outline-none focus:ring-1 focus:ring-black/30 rounded px-1 w-full"
              placeholder="Título do Post-it..."
            />
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenEditor(node);
              }}
              className="p-1 rounded bg-black/10 hover:bg-black/20 text-black/70 transition-colors"
              title="Abrir Editor Lateral do Post-it"
            >
              <Pencil className="w-3 h-3" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onRemoveNode(node.id);
              }}
              className="p-1 rounded bg-black/10 hover:bg-rose-500 hover:text-white text-black/70 transition-colors"
              title="Excluir Nota"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Texto da Nota Editável Diretamente no Canvas */}
        <textarea
          value={node.notes || ''}
          onChange={(e) => {
            const newNotes = e.target.value;
            onUpdateNode(node.id, { notes: newNotes });
          }}
          onMouseDown={(e) => e.stopPropagation()}
          placeholder="Clique aqui e digite sua anotação estratégica, metas ou tarefas..."
          rows={5}
          className="w-full bg-transparent border-none focus:outline-none focus:ring-1 focus:ring-black/20 rounded p-1 text-xs font-medium leading-relaxed resize-none text-black/90 placeholder:text-black/40 min-h-[90px] cursor-text"
        />

        {/* Cores rápidas */}
        <div className="flex items-center justify-between mt-2 pt-2 border-t border-black/10">
          <div className="flex items-center gap-1.5">
            {Object.keys(STICKY_COLORS).map(c => (
              <button
                key={c}
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdateNode(node.id, { noteColor: c });
                }}
                className={`w-3.5 h-3.5 rounded-full ${STICKY_COLORS[c].dot} border border-black/20 hover:scale-125 transition-transform ${
                  (node.noteColor || 'yellow') === c ? 'ring-2 ring-black/40 scale-110' : ''
                }`}
                title={STICKY_COLORS[c].title}
              />
            ))}
          </div>
          <span className="text-[9px] text-black/50 font-bold uppercase">Post-it</span>
        </div>
      </div>
    );
  }

  // 🎯 RENDERIZAÇÃO ESPECIAL DE PERFIL ICP / PERSONA
  if (node.subType === 'icp_persona') {
    return (
      <div
        onMouseEnter={() => onHover(node.id)}
        onMouseLeave={() => onHover(null)}
        onMouseDown={(e) => onMouseDown(e, node)}
        style={{ left: `${node.x}px`, top: `${node.y}px` }}
        className={`absolute w-60 rounded-2xl pointer-events-auto cursor-pointer transition-[border-color,box-shadow,background-color,opacity] duration-150 select-none backdrop-blur-2xl border z-20 ${
          isSelected
            ? 'border-amber-400 shadow-2xl shadow-amber-500/30 ring-4 ring-amber-500/40 bg-[#161209]'
            : isConnectingSource
            ? 'border-amber-400 shadow-2xl shadow-amber-500/30 ring-2 ring-amber-500/40 bg-[#161209]'
            : 'border-amber-500/30 hover:border-amber-500/60 bg-[#110d05]/95 shadow-xl'
        } ${shouldDim ? 'opacity-25 hover:opacity-100' : 'opacity-100'}`}
      >
        {/* Cabeçalho do Card ICP */}
        <div className="p-3 border-b border-amber-500/20 flex items-center justify-between bg-amber-500/5">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Target size={14} />
            </div>
            <span className="text-[10px] font-black text-amber-400 uppercase tracking-wider">
              {linkedICP?.targetType || 'ICP / Persona'}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={(e) => { e.stopPropagation(); onOpenEditor(node); }}
              className="p-1 rounded-md bg-white/5 hover:bg-amber-500 hover:text-black text-gray-300 transition-colors"
              title="Selecionar / Configurar ICP"
            >
              <Pencil className="w-3 h-3" />
            </button>
            <button
              onClick={(e) => onStartConnection(e, node.id)}
              className={`p-1 rounded-md text-[10px] font-bold transition-colors ${
                isConnectingSource ? 'bg-amber-500 text-black' : 'bg-white/5 hover:bg-amber-500 hover:text-black text-gray-300'
              }`}
              title="Ligar ICP ao Canal de Tráfego ou Página"
            >
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Corpo do Card ICP */}
        <div className="p-3 space-y-2">
          <h4 className="text-xs font-bold text-white line-clamp-1">
            {node.label}
          </h4>
          <p className="text-[11px] text-gray-400 line-clamp-1">
            {node.subtitle || 'Selecione um ICP nas configurações'}
          </p>

          {linkedICP?.avgTicket ? (
            <div className="text-[10px] text-amber-300 font-bold bg-amber-500/10 px-2 py-1 rounded-lg border border-amber-500/20 flex items-center justify-between">
              <span>Ticket Médio:</span>
              <span className="text-emerald-400">R$ {linkedICP.avgTicket.toLocaleString('pt-BR')}</span>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  // 🏷️ RENDERIZAÇÃO ESPECIAL DE SUB-FUNIL / FUNIL VINCULADO
  if (node.subType === 'linked_funnel') {
    const stageCount = linkedTarget?.nodes?.length || 0;
    return (
      <div
        onMouseEnter={() => onHover(node.id)}
        onMouseLeave={() => onHover(null)}
        onMouseDown={(e) => onMouseDown(e, node)}
        style={{ left: `${node.x}px`, top: `${node.y}px` }}
        className={`absolute w-64 rounded-2xl pointer-events-auto cursor-pointer transition-[border-color,box-shadow,background-color,opacity] duration-150 select-none backdrop-blur-2xl border z-20 ${
          isSelected
            ? 'border-indigo-400 shadow-2xl shadow-indigo-500/50 ring-4 ring-indigo-500/50 bg-[#0c1427] scale-[1.02]'
            : isConnectingSource
            ? 'border-amber-400 shadow-2xl shadow-amber-500/30 ring-2 ring-amber-500/40 bg-[#0c1427]'
            : 'border-indigo-500/30 hover:border-indigo-500/60 bg-[#0a0f24]/95 shadow-xl'
        } ${shouldDim ? 'opacity-25 hover:opacity-100' : 'opacity-100'}`}
      >
        {/* Plugs */}
        <div className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#090e1c] border-2 border-indigo-400/80 shadow-md pointer-events-none z-30" />
        <div
          onClick={(e) => { e.stopPropagation(); onStartConnection(e, node.id); }}
          className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-indigo-500 hover:bg-indigo-400 hover:scale-125 border-2 border-white shadow-md cursor-pointer transition-transform z-30"
          title="Puxar conexão para o próximo bloco"
        />

        {/* Header */}
        <div className="p-3 border-b border-indigo-500/20 flex items-center justify-between bg-indigo-500/10">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              <GitFork size={14} />
            </div>
            <span className="text-[10px] font-black text-indigo-300 uppercase tracking-wider">
              Sub-Funil Vinculado
            </span>
          </div>

          <div className="flex items-center gap-1">
            {node.linkedFunnelId && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onInspectSubFunnel(node.linkedFunnelId);
                }}
                className="p-1 rounded-md bg-indigo-600/30 hover:bg-indigo-600 text-indigo-200 hover:text-white transition-colors"
                title="Ver Raio-X do Funil"
              >
                <Eye className="w-3 h-3" />
              </button>
            )}
            <button
              onClick={(e) => { e.stopPropagation(); onOpenEditor(node); }}
              className="p-1 rounded-md bg-white/5 hover:bg-indigo-600 text-gray-300 hover:text-white transition-colors"
              title="Configurar Sub-Funil"
            >
              <Pencil className="w-3 h-3" />
            </button>
            <button
              onClick={(e) => onStartConnection(e, node.id)}
              className={`p-1 rounded-md text-[10px] font-bold transition-colors ${
                isConnectingSource ? 'bg-amber-500 text-black' : 'bg-white/5 hover:bg-indigo-600 text-gray-300 hover:text-white'
              }`}
            >
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-3 space-y-2">
          <h4 className="text-xs font-black text-white line-clamp-1 flex items-center gap-1.5">
            <Workflow className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            {node.label}
          </h4>
          <p className="text-[11px] text-gray-400 line-clamp-1">
            {node.subtitle || (linkedTarget ? linkedTarget.description || 'Funil operacional detalhado' : 'Selecione um funil nas configurações')}
          </p>

          <div className="flex items-center justify-between text-[10px] pt-1.5 border-t border-indigo-500/10 font-bold">
            <span className="text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded-md border border-indigo-500/20">
              {stageCount > 0 ? `${stageCount} etapas mapeadas` : bindingState === 'linked' ? 'Funil vinculado' : 'Funil não selecionado'}
            </span>
            {node.linkedFunnelId ? (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  window.open(`/funnels/${node.linkedFunnelId}`, '_blank', 'noopener,noreferrer');
                }}
                className="text-gray-400 hover:text-indigo-300 flex items-center gap-1 hover:underline cursor-pointer"
                title="Abrir no editor em nova aba"
              >
                <span>Abrir</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  // 🎭 RENDERIZAÇÃO ESPECIAL DE TERMÔMETRO EMOCIONAL
  if (node.subType === 'customer_emotion') {
    const emotionInfo = EMOTION_MAP[node.emotionLevel || 'happy'] || EMOTION_MAP.happy;
    return (
      <div
        onMouseEnter={() => onHover(node.id)}
        onMouseLeave={() => onHover(null)}
        onMouseDown={(e) => onMouseDown(e, node)}
        style={{ left: `${node.x}px`, top: `${node.y}px` }}
        className={`absolute w-56 rounded-2xl pointer-events-auto cursor-pointer transition-[border-color,box-shadow,background-color,opacity] duration-150 select-none backdrop-blur-2xl border z-20 ${
          isSelected
            ? 'border-cyan-400 shadow-2xl shadow-cyan-500/40 ring-4 ring-cyan-500/50 bg-[#0c1427] scale-[1.02]'
            : isConnectingSource
            ? 'border-amber-400 shadow-2xl shadow-amber-500/30 ring-2 ring-amber-500/40 bg-[#0c1427]'
            : 'border-cyan-500/30 hover:border-cyan-500/60 bg-[#05121b]/95 shadow-xl'
        } ${shouldDim ? 'opacity-25 hover:opacity-100' : 'opacity-100'}`}
      >
        {/* Plugs */}
        <div className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#090e1c] border-2 border-cyan-400/80 shadow-md pointer-events-none z-30" />
        <div
          onClick={(e) => { e.stopPropagation(); onStartConnection(e, node.id); }}
          className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-cyan-500 hover:bg-cyan-400 hover:scale-125 border-2 border-white shadow-md cursor-pointer transition-transform z-30"
          title="Puxar conexão para o próximo bloco"
        />

        {/* Header */}
        <div className="p-3 border-b border-cyan-500/20 flex items-center justify-between bg-cyan-500/10">
          <div className="flex items-center gap-2">
            <span className="text-base">{emotionInfo.emoji}</span>
            <span className="text-[10px] font-black text-cyan-300 uppercase tracking-wider">
              Sentimento
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={(e) => { e.stopPropagation(); onOpenEditor(node); }}
              className="p-1 rounded-md bg-white/5 hover:bg-cyan-500 hover:text-black text-gray-300 transition-colors"
            >
              <Pencil className="w-3 h-3" />
            </button>
            <button
              onClick={(e) => onStartConnection(e, node.id)}
              className={`p-1 rounded-md text-[10px] font-bold transition-colors ${
                isConnectingSource ? 'bg-amber-500 text-black' : 'bg-white/5 hover:bg-cyan-500 hover:text-black text-gray-300'
              }`}
            >
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-3 space-y-1.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-white line-clamp-1">{node.label}</h4>
            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${emotionInfo.badge}`}>
              {emotionInfo.label}
            </span>
          </div>
          <p className="text-[11px] text-gray-400 line-clamp-2">
            {node.subtitle || 'Estado emocional esperado do lead'}
          </p>
        </div>
      </div>
    );
  }

  // 📦 RENDERIZAÇÃO PADRÃO DE BLOCOS (TRÁFEGO, PÁGINAS, OFERTAS, AUTOMAÇÕES, B2B, CS, RH, JORNADA)
  return (
    <div
      onMouseEnter={() => onHover(node.id)}
      onMouseLeave={() => onHover(null)}
      onMouseDown={(e) => onMouseDown(e, node)}
      style={{
        left: `${node.x}px`,
        top: `${node.y}px`
      }}
      className={`absolute w-56 rounded-2xl pointer-events-auto cursor-pointer transition-[border-color,box-shadow,background-color,opacity] duration-150 select-none backdrop-blur-2xl border z-20 ${
        isSelected
          ? 'border-indigo-400 shadow-2xl shadow-indigo-500/40 ring-4 ring-indigo-500/50 bg-[#0c1427] scale-[1.02]'
          : isConnectingSource
          ? 'border-amber-400 shadow-2xl shadow-amber-500/30 ring-2 ring-amber-500/40 bg-[#0c1427]'
          : 'border-white/10 hover:border-white/30 bg-[#090e1c]/90 shadow-xl'
      } ${shouldDim ? 'opacity-25 hover:opacity-100' : 'opacity-100'}`}
    >
      {/* Plug de Conexão de Entrada (Esquerda / Atrás) */}
      <div className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#090e1c] border-2 border-indigo-400/80 shadow-md pointer-events-none z-30" />

      {/* Plug de Conexão de Saída (Direita / Frente) */}
      <div
        onClick={(e) => { e.stopPropagation(); onStartConnection(e, node.id); }}
        className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-indigo-500 hover:bg-indigo-400 hover:scale-125 border-2 border-white shadow-md cursor-pointer transition-transform z-30"
        title="Puxar conexão para o próximo bloco"
      />

      {/* Badge de Gargalo */}
      {isBottleneck && (
        <div className="absolute -top-3 -right-2 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-black uppercase tracking-wider flex items-center gap-1 shadow-lg shadow-rose-600/50 animate-bounce">
          <AlertTriangle className="w-3 h-3" />
          Gargalo
        </div>
      )}

      {/* Cabeçalho do Card */}
      <div className="p-3 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded-lg border ${meta?.badgeColor || 'bg-white/5 text-white'}`}>
            <FunnelNodeIcon name={meta?.iconName || 'Layers'} size={14} />
          </div>
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
            {bindingState === 'linked' ? 'Cadastro vinculado' : bindingState === 'missing' ? 'Indisponível' : bindingState === 'loading' ? 'Carregando' : node.type}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={(e) => { e.stopPropagation(); onOpenEditor(node); }}
            className="p-1 rounded-md text-[10px] font-bold bg-white/5 hover:bg-indigo-600 text-gray-300 hover:text-white transition-colors"
          >
            <Pencil className="w-3 h-3" />
          </button>
          <button
            onClick={(e) => onStartConnection(e, node.id)}
            className={`p-1 rounded-md text-[10px] font-bold transition-colors ${
              isConnectingSource ? 'bg-amber-500 text-black' : 'bg-white/5 hover:bg-indigo-600 text-gray-300 hover:text-white'
            }`}
          >
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Conteúdo do Card */}
      <div className="p-3 space-y-2">
        <h4 className="text-xs font-bold text-white line-clamp-1">
          {node.label}
        </h4>

        {linkedRecord?.planLabel && <p className="truncate text-[10px] text-teal-300">{linkedRecord.planLabel}</p>}
        {linkedRecord && <div className="flex gap-2 text-[10px]" onMouseDown={event => event.stopPropagation()}>
          {safeProductUrl(node.url) && <a href={safeProductUrl(node.url)} onClick={event => event.stopPropagation()} target="_blank" rel="noopener noreferrer" className="text-teal-300 hover:text-white">Abrir link ↗</a>}
          {linkedRecord.targetPath?.startsWith('/') && !linkedRecord.targetPath.startsWith('//') && <a href={linkedRecord.targetPath} onClick={event => event.stopPropagation()} target="_blank" rel="noopener noreferrer" className="text-indigo-300 hover:text-white">Cadastro ↗</a>}
        </div>}
        {/* Preço ou Conversão */}
        <div className="flex items-center justify-between text-[11px] pt-1 border-t border-white/5">
          {node.type === 'offer' ? <span className="font-black text-emerald-400">{node.price !== undefined ? `R$ ${Number(node.price).toFixed(2)}` : 'Preço a definir'}</span> : null}
          <span className="text-gray-400 font-medium">
            Taxa: <strong className="text-indigo-300">{node.conversionRate === undefined ? 'a definir' : `${node.conversionRate}%`}</strong>
          </span>

          {/* Tráfego Calculado */}
          {isSimulationActive && calculatedTraffic > 0 && (
            <span className="text-[10px] font-bold text-gray-400 bg-white/5 px-1.5 py-0.5 rounded">
              Proj. {Math.round(calculatedTraffic)}
            </span>
          )}
        </div>
        {observedMetrics && Object.values(observedMetrics).some(value => value !== undefined) && (
          <div className="flex flex-wrap gap-1 text-[9px]">
            {observedMetrics.visits !== undefined && <span className="rounded bg-teal-400/10 px-1.5 py-1 text-teal-200">Real {observedMetrics.visits.toLocaleString('pt-BR')} visitas</span>}
            {observedMetrics.conversions !== undefined && <span className="rounded bg-emerald-400/10 px-1.5 py-1 text-emerald-200">Real {observedMetrics.conversions.toLocaleString('pt-BR')} conversões</span>}
          </div>
        )}
      </div>
    </div>
  );
}
