import React from 'react';
import { BoxSelect, Compass, Hand, Maximize2, Minimize2, MousePointer, Scan, ZoomIn, ZoomOut } from 'lucide-react';

interface FunnelCanvasToolbarProps {
  canvasTool: 'pan' | 'select';
  setCanvasTool: (tool: 'pan' | 'select') => void;
  isHandMode: boolean;
  setIsHandMode: (value: boolean) => void;
  zoom: number;
  setZoom: (value: number) => void;
  handleFitToScreen: () => void;
  isMinimapOpen: boolean;
  setIsMinimapOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isFullscreen: boolean;
  toggleFullscreen: () => void;
}

export function FunnelCanvasToolbar({ canvasTool, setCanvasTool, isHandMode, setIsHandMode, zoom, setZoom, handleFitToScreen, isMinimapOpen, setIsMinimapOpen, isFullscreen, toggleFullscreen }: FunnelCanvasToolbarProps) {
  return (
    <>
          {/* ── 🎛️ DOCK FLUTUANTE DE NAVEGAÇÃO ESPACIAL COM ÍCONES COMPLETOS ────────────────────── */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 flex max-w-[calc(100%-1rem)] flex-wrap justify-center items-center gap-1.5 bg-[#090e1c]/95 border border-white/15 p-2 rounded-2xl shadow-2xl backdrop-blur-2xl ring-1 ring-white/10">
            {/* Modo Ponteiro */}
            <button
              onClick={() => {
                setIsHandMode(false);
                setCanvasTool('pan');
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                !isHandMode && canvasTool === 'pan'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/30'
                  : 'text-gray-400 hover:text-white hover:bg-white/10'
              }`}
              title="Modo Ponteiro: Mover e Selecionar Blocos Individuais"
            >
              <MousePointer className="w-4 h-4" />
              <span className="hidden sm:inline">Ponteiro</span>
            </button>

            {/* Modo Seleção por Área (Marquee Box) */}
            <button
              onClick={() => {
                setIsHandMode(false);
                setCanvasTool('select');
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                !isHandMode && canvasTool === 'select'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/30'
                  : 'text-gray-400 hover:text-white hover:bg-white/10'
              }`}
              title="Modo Seleção por Área: Arraste para selecionar múltiplos blocos (ou segure Shift)"
            >
              <BoxSelect className="w-4 h-4" />
              <span className="hidden sm:inline">Selecionar Área</span>
            </button>

            {/* Modo Mãozinha (Arrastar Canvas) */}
            <button
              onClick={() => {
                setIsHandMode(true);
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                isHandMode
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/30'
                  : 'text-gray-400 hover:text-white hover:bg-white/10'
              }`}
              title="Modo Mãozinha: Clicar e Arrastar o Canvas Livremente (ou segure Espaço)"
            >
              <Hand className="w-4 h-4" />
              <span className="hidden sm:inline">Arrastar</span>
            </button>

            <div className="w-px h-5 bg-white/15 mx-0.5"></div>

            {/* Zoom Out */}
            <button
              onClick={() => {
                const newZoom = Math.max(0.1, Number((zoom - 0.15).toFixed(2)));
                setZoom(newZoom);
              }}
              className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
              title="Diminuir Zoom"
            >
              <ZoomOut className="w-4 h-4" />
            </button>

            {/* Reset 100% */}
            <button
              onClick={() => { setZoom(1); }}
              className="text-xs font-black text-indigo-400 hover:text-white px-2 py-1 hover:bg-white/10 rounded-lg min-w-12 text-center transition-colors"
              title="Voltar para 100%"
            >
              {Math.round(zoom * 100)}%
            </button>

            {/* Zoom In */}
            <button
              onClick={() => {
                const newZoom = Math.min(3.0, Number((zoom + 0.15).toFixed(2)));
                setZoom(newZoom);
              }}
              className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
              title="Aumentar Zoom"
            >
              <ZoomIn className="w-4 h-4" />
            </button>

            <div className="w-px h-5 bg-white/15 mx-0.5"></div>

            {/* Botão Enquadrar / Centralizar Funil na Tela */}
            <button
              onClick={handleFitToScreen}
              className="px-2.5 py-1.5 bg-white/5 hover:bg-indigo-600/30 text-gray-300 hover:text-white border border-white/10 hover:border-indigo-500/40 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
              title="Centralizar e Enquadrar Todo o Funil na Tela"
            >
              <Scan className="w-4 h-4 text-indigo-400" />
              <span className="hidden sm:inline">Centralizar</span>
            </button>

            {/* Botão Abrir / Fechar Mini-Mapa Radar */}
            <button
              onClick={() => setIsMinimapOpen(prev => !prev)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                isMinimapOpen
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/30'
                  : 'text-gray-400 hover:text-white hover:bg-white/10 border border-white/10'
              }`}
              title="Abrir / Fechar Radar do Funil"
            >
              <Compass className="w-4 h-4" />
              <span className="hidden sm:inline">Radar</span>
            </button>

            {/* Botão Modo Tela Cheia Imersivo */}
            <button
              onClick={toggleFullscreen}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                isFullscreen
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-500/30 ring-2 ring-purple-400/50'
                  : 'text-gray-400 hover:text-white hover:bg-white/10 border border-white/10'
              }`}
              title="Alternar Modo Tela Cheia"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              <span className="hidden sm:inline">{isFullscreen ? 'Restaurar' : 'Tela Cheia'}</span>
            </button>
          </div>
    </>
  );
}
