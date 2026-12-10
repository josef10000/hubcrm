import type { RefObject } from 'react';
import { X, FileText, MousePointerClick } from 'lucide-react';
import type { AIPrompt } from './productionTemplateTypes';
export function ProductionPromptEditor({ editingPrompt, onClose, onChange, onSave, onInsert, promptCrudTextareaRef, suggestedVariables }: { editingPrompt: Partial<AIPrompt>; onClose: () => void; onChange: (value: Partial<AIPrompt>) => void; onSave: () => void; onInsert: (value: string) => void; promptCrudTextareaRef: RefObject<HTMLTextAreaElement | null>; suggestedVariables: string[] }) { return (
        <div onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-3xl bg-[#0c0d0f] border border-gray-200 dark:border-white/10 rounded-3xl shadow-2xl p-6 md:p-8 animate-fadeIn">
            
            <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-white/10">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary-500" />
                {editingPrompt.id ? 'Editar Prompt de IA' : 'Adicionar Novo Prompt IA'}
              </h3>
              <button 
                onClick={() => onClose()}
                className="p-1.5 hover:bg-white/5 text-gray-400 hover:text-white rounded-lg transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-6 mt-6">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wide">
                  Nome do Prompt *
                </label>
                <input 
                  type="text" 
                  value={editingPrompt.name || ''}
                  onChange={(e) => onChange({ ...editingPrompt, name: e.target.value })}
                  className="w-full px-4 py-2.5 bg-black/40 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-primary-500/50"
                  placeholder="Ex: Prompt Gemini Canvas Principal"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wide">
                  Instruções e Corpo do Prompt (Chaves de Injeção) *
                </label>
                <textarea 
                  ref={promptCrudTextareaRef}
                  id="prompt-textarea"
                  value={editingPrompt.content || ''}
                  onChange={(e) => onChange({ ...editingPrompt, content: e.target.value })}
                  className="w-full px-4 py-2.5 bg-black/40 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl text-gray-300 font-mono text-xs outline-none focus:ring-2 focus:ring-primary-500/50 min-h-[220px] resize-y"
                  placeholder="Escreva seu prompt de IA aqui..."
                  required
                />
              </div>

              {/* Painel de Variáveis Clicáveis para o Prompt */}
              <div className="bg-white/5 p-4 rounded-2xl border border-white/5 space-y-3">
                <label className="block text-xs font-bold text-gray-300 flex items-center gap-1.5 uppercase tracking-wide">
                  <MousePointerClick className="w-4 h-4 text-primary-500 animate-pulse" />
                  Clique nas Variáveis abaixo para inserir no Cursor:
                </label>
                <div className="flex flex-wrap gap-1.5 max-h-[140px] overflow-y-auto">
                  {/* Ficha */}
                  {['{NOME_CLIENTE}', '{WHATSAPP_CLIENTE}', '{EMAIL_CLIENTE}', '{NICHO_CLIENTE}'].map(v => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => onInsert(v)}
                      className="px-2 py-1 bg-white/5 border border-white/10 text-gray-300 rounded-lg text-xs hover:border-primary-500 hover:text-primary-400 hover:scale-105 active:scale-95 transition-all"
                    >
                      {v}
                    </button>
                  ))}
                  {/* Customizadas sugeridas */}
                  {suggestedVariables.map(v => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => onInsert(v)}
                      className="px-2 py-1 bg-primary-500/5 border border-primary-500/20 text-primary-400 rounded-lg text-xs hover:bg-primary-500/10 hover:border-primary-500 hover:scale-105 active:scale-95 transition-all"
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 mt-8 pt-4 border-t border-gray-200 dark:border-white/10">
              <button
                onClick={() => onClose()}
                className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-gray-900 dark:text-white rounded-xl font-semibold text-sm border border-gray-200 dark:border-white/10"
              >
                Cancelar
              </button>
              <button
                onClick={onSave}
                className="px-6 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-primary-500/10"
              >
                {editingPrompt.id ? 'Salvar Alterações' : 'Salvar Prompt'}
              </button>
            </div>

          </div>
        </div>
);
}
