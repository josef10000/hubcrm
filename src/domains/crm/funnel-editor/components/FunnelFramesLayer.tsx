import React from 'react';
import type { FunnelFrame } from '@/types';
import { ArrowDownRight, Trash2 } from 'lucide-react';
import { FRAME_COLORS } from './appearance';

interface FunnelFramesLayerProps {
  frames: FunnelFrame[];
  draggingFrameId: string | null;
  onFrameMouseDown: (event: React.MouseEvent, frame: FunnelFrame) => void;
  onFrameResizeMouseDown: (event: React.MouseEvent, frame: FunnelFrame) => void;
  onUpdateFrame: (frameId: string, updates: Partial<FunnelFrame>) => void;
  onDeleteFrame: (frameId: string) => void;
}

export function FunnelFramesLayer({ frames, draggingFrameId, onFrameMouseDown, onFrameResizeMouseDown, onUpdateFrame, onDeleteFrame }: FunnelFramesLayerProps) {
  return (
    <>
            {/* ── 🔲 RENDERIZAÇÃO DE MOLDURAS (FRAMES) LIVRES ──────────────────── */}
            {frames.map(frame => {
              const theme = FRAME_COLORS[frame.color] || FRAME_COLORS.indigo;
              return (
                <div
                  key={frame.id}
                  onMouseDown={(e) => onFrameMouseDown(e, frame)}
                  style={{
                    left: `${frame.x}px`,
                    top: `${frame.y}px`,
                    width: `${frame.width}px`,
                    height: `${frame.height}px`
                  }}
                  className={`absolute rounded-3xl border-2 pointer-events-auto transition-shadow group shadow-2xl backdrop-blur-sm z-10 ${theme.border} ${theme.bg} ${
                    draggingFrameId === frame.id ? 'shadow-indigo-500/20 ring-2 ring-indigo-500/40' : ''
                  }`}
                >
                  {/* Cabeçalho da Moldura */}
                  <div className={`px-4 py-2 rounded-t-[22px] border-b flex items-center justify-between cursor-move select-none ${theme.header}`}>
                    <div className="flex items-center gap-2 flex-1 mr-3">
                      <span className={`w-2.5 h-2.5 rounded-full ${theme.activeDot} shrink-0`}></span>
                      <input
                        type="text"
                        value={frame.title}
                        onChange={(e) => onUpdateFrame(frame.id, { title: e.target.value })}
                        onMouseDown={(e) => e.stopPropagation()}
                        className={`bg-transparent font-black text-xs uppercase tracking-wider focus:outline-none focus:ring-1 focus:ring-white/20 rounded px-1.5 py-0.5 w-full ${theme.text}`}
                        placeholder="Nome da Área..."
                      />
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      {/* Seletor de Cor da Moldura */}
                      <div className="flex items-center gap-1 bg-black/40 p-1 rounded-lg border border-white/10">
                        {Object.keys(FRAME_COLORS).map(c => (
                          <button
                            key={c}
                            onClick={(e) => { e.stopPropagation(); onUpdateFrame(frame.id, { color: c as any }); }}
                            className={`w-2.5 h-2.5 rounded-full ${FRAME_COLORS[c].activeDot} hover:scale-125 transition-transform ${
                              frame.color === c ? 'ring-2 ring-white scale-110' : 'opacity-70'
                            }`}
                            title={FRAME_COLORS[c].label}
                          />
                        ))}
                      </div>

                      <button
                        onClick={(e) => { e.stopPropagation(); onDeleteFrame(frame.id); }}
                        className="p-1 text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-md transition-colors"
                        title="Excluir Moldura"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Alça de Redimensionamento no Canto Inferior Direito */}
                  <div
                    onMouseDown={(e) => onFrameResizeMouseDown(e, frame)}
                    className="absolute right-1 bottom-1 w-5 h-5 cursor-nwse-resize flex items-center justify-center opacity-60 group-hover:opacity-100 hover:scale-125 transition-all text-white/50 hover:text-white"
                    title="Arrastar para Redimensionar Área"
                  >
                    <ArrowDownRight className="w-4 h-4" />
                  </div>
                </div>
              );
            })}
    </>
  );
}
