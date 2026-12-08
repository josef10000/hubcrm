import { ArrowLeft, BoxSelect, Focus, History, MousePointer, Move, PanelsTopLeft, Save, Spline, Trash2, Wand2, Workflow } from 'lucide-react';
import type { FunnelBlueprint } from '@/types';

interface FunnelEditorHeaderProps {
  funnel: FunnelBlueprint;
  canvasTool: 'pan' | 'select';
  routingStyle: NonNullable<FunnelBlueprint['routingStyle']>;
  focusMode: boolean;
  isFullscreen?: boolean;
  fullscreenPanelsVisible?: boolean;
  hasSelectedConnection: boolean;
  saving: boolean;
  onBack(): void;
  onTitleChange(title: string): void;
  onCanvasToolChange(tool: 'pan' | 'select'): void;
  onRoutingStyleChange(style: NonNullable<FunnelBlueprint['routingStyle']>): void;
  onToggleFocus(): void;
  onAutoLayout(): void;
  onAddFrame(): void;
  onDeleteConnection(): void;
  onOpenVersions(): void;
  onSave(): void;
  onToggleFullscreenPanels?(): void;
}

export function FunnelEditorHeader({
  funnel, canvasTool, routingStyle, focusMode, isFullscreen = false, fullscreenPanelsVisible = false, hasSelectedConnection, saving, onBack,
  onTitleChange, onCanvasToolChange, onRoutingStyleChange, onToggleFocus, onAutoLayout,
  onAddFrame, onDeleteConnection, onOpenVersions, onSave, onToggleFullscreenPanels,
}: FunnelEditorHeaderProps) {
  return (
    <div className="h-16 border-b border-white/10 bg-[#090e1c]/90 backdrop-blur-xl px-4 flex items-center justify-between z-30 shrink-0 shadow-lg">

      {/* Lado Esquerdo: Voltar, Título e Categoria */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
          title="Voltar para a lista de funis"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div>
          <input
            type="text"
            value={funnel.title}
            onChange={event => onTitleChange(event.target.value)}
            className="bg-transparent font-black text-sm lg:text-base text-white hover:bg-white/5 focus:bg-white/10 rounded-lg px-2 py-0.5 transition-colors focus:outline-none focus:ring-1 focus:ring-indigo-500 max-w-xs lg:max-w-md truncate"
          />
          <div className="flex items-center gap-2 text-[10px] text-gray-400">
            <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-bold uppercase border border-indigo-500/30">
              {funnel.category}
            </span>
            <span>• {funnel.nodes.length} blocos</span>
            <span>• {funnel.connections.length} conexões</span>
            {funnel.frames && funnel.frames.length > 0 && (
              <span>• {funnel.frames.length} molduras</span>
            )}
            {funnel.linkedOfferTitle && <span className="hidden xl:inline max-w-36 truncate rounded-full border border-teal-300/15 bg-teal-300/5 px-2 py-0.5 text-teal-200">{funnel.linkedOfferTitle}</span>}
            {funnel.businessNiche && <span className="hidden xl:inline max-w-28 truncate rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-slate-300">{funnel.businessNiche}</span>}
          </div>
        </div>
      </div>

      {/* Centro: Ferramentas de Visualização & Organização Inteligente */}
      <div className="hidden lg:flex items-center gap-2 bg-black/60 border border-white/10 p-1.5 rounded-2xl shadow-inner">

        {/* Alternador de Ferramenta (Pan vs Seleção por Área) */}
        <div className="flex items-center bg-white/5 rounded-xl p-0.5 border border-white/5">
          <button
            onClick={() => onCanvasToolChange('pan')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              canvasTool === 'pan' ? 'bg-indigo-600 text-white shadow' : 'text-gray-400 hover:text-white'
            }`}
            title="Ferramenta Mão / Arrastar Canvas"
          >
            <Move className="w-3.5 h-3.5" />
            <span>Navegar</span>
          </button>
          <button
            onClick={() => onCanvasToolChange('select')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              canvasTool === 'select' ? 'bg-indigo-600 text-white shadow' : 'text-gray-400 hover:text-white'
            }`}
            title="Ferramenta Seleção por Área (Marquee Box)"
          >
            <MousePointer className="w-3.5 h-3.5" />
            <span>Selecionar Área</span>
          </button>
        </div>

        <div className="w-px h-5 bg-white/10"></div>

        {/* Alternador de Estilo de Linha (Bézier vs Ortogonal) */}
        <div className="flex items-center bg-white/5 rounded-xl p-0.5 border border-white/5">
          <button
            onClick={() => onRoutingStyleChange('bezier')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              routingStyle === 'bezier' ? 'bg-indigo-600 text-white shadow' : 'text-gray-400 hover:text-white'
            }`}
            title="Linhas em Curvas Suaves (Bézier)"
          >
            <Spline className="w-3.5 h-3.5" />
            <span>Curvas</span>
          </button>
          <button
            onClick={() => onRoutingStyleChange('orthogonal')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              routingStyle === 'orthogonal' ? 'bg-indigo-600 text-white shadow' : 'text-gray-400 hover:text-white'
            }`}
            title="Linhas Ortogonais em Ângulo Reto (90° Grid)"
          >
            <Workflow className="w-3.5 h-3.5" />
            <span>Ortogonal (90°)</span>
          </button>
        </div>

        <div className="w-px h-5 bg-white/10"></div>

        {/* Modo Foco / Isolar Trilha */}
        <button
          onClick={onToggleFocus}
          className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border ${
            focusMode ? 'bg-purple-600/30 border-purple-500 text-purple-200' : 'bg-white/5 border-white/5 text-gray-400 hover:text-white'
          }`}
          title="Isolar visualmente apenas a trilha do bloco selecionado/hover"
        >
          <Focus className="w-3.5 h-3.5" />
          <span>Modo Foco</span>
        </button>

        {/* Botão Auto-Organizar */}
        <button
          onClick={onAutoLayout}
          className="px-3 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
          title="Auto-organizar todo o funil em colunas e camadas harmoniosas com 1 clique"
        >
          <Wand2 className="w-3.5 h-3.5 text-amber-400" />
          <span>Auto-Organizar</span>
        </button>
      </div>

      {/* Lado Direito: Ações Principais */}
      <div className="flex items-center gap-2">

        {isFullscreen && <button type="button" onClick={onToggleFullscreenPanels} className="px-3 py-2 bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5" title="Ocultar ferramentas e deixar apenas o canvas"><PanelsTopLeft className="w-4 h-4"/><span className="hidden sm:inline">{fullscreenPanelsVisible ? 'Ocultar painéis' : 'Mostrar painéis'}</span></button>}

        {/* Botão de Adicionar Moldura / Área */}
        <button
          onClick={onAddFrame}
          className="px-3 py-2 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10 hover:border-indigo-500/40 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
          title="Criar uma moldura / área de agrupamento visual redimensionável"
        >
          <BoxSelect className="w-4 h-4 text-indigo-400" />
          <span className="hidden sm:inline">+ Nova Moldura</span>
        </button>

        {/* Botão de Excluir Conexão Selecionada */}
        {hasSelectedConnection && (
          <button
            onClick={onDeleteConnection}
            className="p-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
            title="Remover Conexão Selecionada"
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden lg:inline">Remover Linha</span>
          </button>
        )}

        {/* Botão de Salvar */}
        <button
          type="button"
          onClick={onOpenVersions}
          className="px-3 py-2 bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
          title="Ver e restaurar versões salvas"
        >
          <History className="w-4 h-4" />
          <span className="hidden sm:inline">Histórico</span>
        </button>
        <button
          onClick={onSave}
          disabled={saving}
          className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-500/20 flex items-center gap-2 disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Salvando...' : 'Salvar Funil'}</span>
        </button>
      </div>

    </div>
  );
}
