import { Sparkles, BoxSelect, Copy, ArrowRightLeft, ArrowUpDown, Trash2, X } from 'lucide-react';
interface Props { selectedNodeIds: string[]; handleCreateFrameAroundSelection: () => void; handleDuplicateSelection: () => void; handleCopySelection: () => void; handleAlignNodes: (type: 'horizontal' | 'vertical' | 'left' | 'top') => void; handleDeleteSelectedNodes: () => void; setSelectedNodeIds: (ids: string[]) => void }
export function FunnelSelectionToolbar({ selectedNodeIds, handleCreateFrameAroundSelection, handleDuplicateSelection, handleCopySelection, handleAlignNodes, handleDeleteSelectedNodes, setSelectedNodeIds }: Props) { return (
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 flex max-w-[calc(100%-1rem)] flex-wrap justify-center items-center gap-2 bg-[#0c1427]/95 border border-indigo-500/40 p-2 px-4 rounded-2xl shadow-2xl backdrop-blur-2xl animate-in fade-in slide-in-from-bottom-4">
              <span className="text-xs font-black text-indigo-300 pr-2 border-r border-white/10 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                {selectedNodeIds.length} blocos selecionados
              </span>

              {/* Botão de Criar Moldura neste Grupo */}
              <button
                onClick={handleCreateFrameAroundSelection}
                className="px-3 py-1.5 bg-indigo-600/30 hover:bg-indigo-600 text-white border border-indigo-500/40 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
                title="Criar uma moldura visual ao redor dos blocos selecionados"
              >
                <BoxSelect className="w-3.5 h-3.5 text-indigo-300" />
                <span>Criar Moldura</span>
              </button>

              {/* Botão de Duplicar Seleção */}
              <button
                onClick={handleDuplicateSelection}
                className="px-2.5 py-1.5 bg-indigo-500/20 hover:bg-indigo-500/40 text-indigo-200 hover:text-white border border-indigo-500/30 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                title="Duplicar blocos selecionados (Ctrl+D)"
              >
                <Copy className="w-3.5 h-3.5 text-indigo-300" />
                <span>Duplicar</span>
              </button>

              {/* Botão de Copiar Seleção */}
              <button
                onClick={handleCopySelection}
                className="px-2.5 py-1.5 bg-white/5 hover:bg-white/15 text-gray-300 hover:text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
                title="Copiar para a área de transferência (Ctrl+C)"
              >
                <Copy className="w-3.5 h-3.5 text-gray-400" />
                <span>Copiar</span>
              </button>

              {/* Alinhar em Linha Horizontal */}
              <button
                onClick={() => handleAlignNodes('horizontal')}
                className="px-2.5 py-1.5 bg-white/5 hover:bg-white/15 text-gray-300 hover:text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
                title="Alinhar em Linha Horizontal (com espaçamento harmônico sem sobreposição)"
              >
                <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-400" />
                <span>Linha</span>
              </button>

              {/* Alinhar em Coluna Vertical */}
              <button
                onClick={() => handleAlignNodes('vertical')}
                className="px-2.5 py-1.5 bg-white/5 hover:bg-white/15 text-gray-300 hover:text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
                title="Alinhar em Coluna Vertical (com espaçamento harmônico sem sobreposição)"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-indigo-400" />
                <span>Coluna</span>
              </button>

              <div className="w-px h-4 bg-white/10"></div>

              {/* Excluir Grupo */}
              <button
                onClick={handleDeleteSelectedNodes}
                className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                title="Excluir todos os blocos selecionados (Delete)"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Excluir Todos</span>
              </button>

              {/* Limpar Seleção */}
              <button
                onClick={() => setSelectedNodeIds([])}
                className="p-1.5 text-gray-400 hover:text-white hover:bg-white/10 rounded-xl text-xs transition-colors"
                title="Limpar Seleção (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
);
}
