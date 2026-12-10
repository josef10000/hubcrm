import { X, Eye, Sparkles } from 'lucide-react';
import type { ProductionTemplate } from './productionTemplateTypes';
export function ProductionTemplatePreview({ selectedTemplate, onClose, onDemo, onUse }: { selectedTemplate: ProductionTemplate; onClose: () => void; onDemo: (html: string) => void; onUse: (template: ProductionTemplate) => void }) {
return (
        <div onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm transition-all animate-fadeIn">
          <div className="relative w-full max-w-4xl bg-black/40 dark:bg-[#0c0d0f] border border-gray-200 dark:border-white/10 rounded-3xl overflow-hidden shadow-2xl backdrop-blur-md">
            
            <div className="flex items-center justify-between px-6 py-4 bg-black/40 border-b border-gray-200 dark:border-white/10">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500"></div>
                <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                <div className="w-3 h-3 rounded-full bg-green-500"></div>
                <span className="text-xs text-gray-500 dark:text-gray-400 font-medium ml-4 select-none">
                  Print de Visualização — {selectedTemplate.type}
                </span>
              </div>
              <button 
                onClick={() => onClose()}
                className="p-1.5 hover:bg-white/5 text-gray-400 hover:text-white rounded-lg transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto bg-black/10 flex justify-center">
              {selectedTemplate.previewImageUrl && (
                <img 
                  src={selectedTemplate.previewImageUrl} 
                  alt={selectedTemplate.niche} 
                  className="w-full h-auto object-contain"
                />
              )}
            </div>

            <div className="p-6 bg-black/40 border-t border-gray-200 dark:border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h4 className="font-bold text-gray-900 dark:text-white text-lg">Site {selectedTemplate.type} — {selectedTemplate.niche}</h4>
                <p className="text-xs text-gray-400">Design responsivo adaptado para criação rápida via prompt.</p>
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => {
                    onClose();
                    onDemo(selectedTemplate.htmlContent);
                  }}
                  className="flex items-center justify-center gap-2 px-5 py-2.5 bg-white/5 hover:bg-white/10 text-gray-900 dark:text-white border border-gray-200 dark:border-white/10 rounded-xl font-bold text-sm"
                >
                  <Eye className="w-4 h-4" />
                  Abrir Demo Local
                </button>
                <button
                  onClick={() => {
                    onClose();
                    onUse(selectedTemplate);
                  }}
                  className="flex items-center justify-center gap-2 px-5 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-primary-500/10"
                >
                  <Sparkles className="w-4 h-4" />
                  Usar para Cliente
                </button>
              </div>
            </div>

          </div>
        </div>
);
}
