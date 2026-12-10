import { ExternalLink, GitFork, Layers, X } from 'lucide-react';
import type { FunnelBlueprint } from '@/types';
import { FUNNEL_BLOCK_CATALOG } from '../../constants/funnelTemplates';
import { FunnelNodeIcon } from './FunnelNodeIcon';

interface SubFunnelPreviewProps {
  funnel: FunnelBlueprint;
  onClose(): void;
}

export function SubFunnelPreview({
  funnel, onClose,
}: SubFunnelPreviewProps) {
  return (
    <div
      onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}
      className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 lg:p-8 animate-in fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-[#090e1c] border border-indigo-500/40 rounded-3xl shadow-2xl shadow-indigo-950/80 overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95"
      >
        {/* Header do Modal */}
        <div className="p-5 bg-gradient-to-r from-indigo-950/60 via-purple-950/40 to-black/60 border-b border-indigo-500/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              <GitFork size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  Raio-X do Sub-Funil
                </span>
                <span className="text-[10px] font-bold text-gray-400 capitalize">
                  Categoria: {funnel.category}
                </span>
              </div>
              <h3 className="text-base font-black text-white mt-0.5">
                {funnel.title}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.open(`/crm/funnels/${funnel.id}`, '_blank', 'noopener,noreferrer')}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-lg shadow-indigo-600/30"
            >
              <span>Abrir Editor Completo</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-white rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Métricas Rápidas do Sub-funil */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-5 border-b border-white/5 bg-white/[0.01]">
          <div className="p-3 bg-white/[0.02] border border-white/5 rounded-2xl">
            <span className="text-[10px] font-bold text-gray-400 uppercase">Etapas Mapeadas</span>
            <p className="text-lg font-black text-white mt-0.5">{funnel.nodes?.length || 0}</p>
          </div>
          <div className="p-3 bg-white/[0.02] border border-white/5 rounded-2xl">
            <span className="text-[10px] font-bold text-gray-400 uppercase">Conexões Ativas</span>
            <p className="text-lg font-black text-indigo-400 mt-0.5">{funnel.connections?.length || 0}</p>
          </div>
          <div className="p-3 bg-white/[0.02] border border-white/5 rounded-2xl">
            <span className="text-[10px] font-bold text-gray-400 uppercase">Molduras / Fases</span>
            <p className="text-lg font-black text-purple-400 mt-0.5">{funnel.frames?.length || 0}</p>
          </div>
          <div className="p-3 bg-white/[0.02] border border-white/5 rounded-2xl">
            <span className="text-[10px] font-bold text-gray-400 uppercase">Tráfego Projetado</span>
            <p className="text-lg font-black text-emerald-400 mt-0.5">
              {funnel.metrics?.initialTraffic ? `${funnel.metrics.initialTraffic.toLocaleString()} leads` : 'Dinâmico'}
            </p>
          </div>
        </div>

        {/* Conteúdo: Lista de Etapas e Fluxo do Funil */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
          <h4 className="text-xs font-black text-gray-300 uppercase tracking-wider flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-400" />
            Estrutura de Etapas Operacionais
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {funnel.nodes?.map((n, idx) => {
              const nodeMeta = FUNNEL_BLOCK_CATALOG.find(b => b.subType === n.subType);
              return (
                <div
                  key={n.id}
                  className="p-3.5 bg-black/40 border border-white/10 rounded-2xl space-y-2 hover:border-indigo-500/40 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black text-gray-500 bg-white/5 w-5 h-5 rounded-md flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <div className={`p-1 rounded-md border ${nodeMeta?.badgeColor || 'bg-white/5 text-white'}`}>
                        <FunnelNodeIcon name={nodeMeta?.iconName || 'Layers'} size={12} />
                      </div>
                    </div>
                    <span className="text-[9px] font-bold uppercase text-gray-400">
                      {n.type}
                    </span>
                  </div>

                  <div>
                    <h5 className="text-xs font-bold text-white line-clamp-1">{n.label}</h5>
                    {n.subtitle && (
                      <p className="text-[10px] text-gray-400 line-clamp-1 mt-0.5">{n.subtitle}</p>
                    )}
                  </div>

                  {(n.price || n.conversionRate) && (
                    <div className="flex items-center justify-between text-[10px] pt-1.5 border-t border-white/5">
                      {n.price ? (
                        <span className="text-emerald-400 font-bold">R$ {Number(n.price).toFixed(2)}</span>
                      ) : <span />}
                      {n.conversionRate ? (
                        <span className="text-indigo-300 font-bold">Conv: {n.conversionRate}%</span>
                      ) : <span />}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer do Modal */}
        <div className="p-4 border-t border-white/10 bg-black/40 flex items-center justify-between">
          <span className="text-xs text-gray-400">
            Visualizando estrutura interna sem alterar a lousa principal.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-colors"
          >
            Fechar Raio-X
          </button>
        </div>
      </div>
    </div>
  );
}
