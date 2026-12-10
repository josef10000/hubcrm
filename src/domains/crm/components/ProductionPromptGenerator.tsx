import type { Dispatch, SetStateAction } from 'react';
import { Sparkles, FileText, User, X, Globe, Eye, Palette, Copy, Check } from 'lucide-react';
import type { Client } from '@/types';
import type { AIPrompt, ProductionTemplate } from './productionTemplateTypes';
import type { PromptInput } from '../production/generateProductionPrompt';
import { HubSelect } from '@/shared/components/HubSelect';
interface Props {
 selectedTemplate: ProductionTemplate; selectedPromptId: string; setSelectedPromptId: (id: string) => void; prompts: AIPrompt[];
 selectedClientId: string; handleClientChange: (id: string) => void; clients: Client[];
 customAnswers: Record<string,string>; setCustomAnswers: Dispatch<SetStateAction<Record<string,string>>>;
 handleInsertVariableInCustomPrompt: (variable: string) => void; handleOpenDemo: (html: string, answers?: Record<string,string>) => void;
 promptMode: PromptInput['promptMode']; setPromptMode: (mode: PromptInput['promptMode']) => void; getGeneratedPrompt: () => string;
 handleCopyPrompt: () => void; copied: boolean; onClose: () => void;
}
export function ProductionPromptGenerator({ selectedTemplate, selectedPromptId, setSelectedPromptId, prompts, selectedClientId, handleClientChange, clients, customAnswers, setCustomAnswers, handleInsertVariableInCustomPrompt, handleOpenDemo, promptMode, setPromptMode, getGeneratedPrompt, handleCopyPrompt, copied, onClose }: Props) { return (
        <div onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-6xl bg-[#0c0d0f] border border-gray-200 dark:border-white/10 rounded-3xl shadow-2xl p-6 md:p-8 animate-fadeIn my-8 flex flex-col max-h-[90vh]">
            
            <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary-500" />
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  Gerador de Prompts: Site {selectedTemplate.type} — {selectedTemplate.niche}
                </h3>
              </div>
              <button 
                onClick={() => onClose()}
                className="p-1.5 hover:bg-white/5 text-gray-400 hover:text-white rounded-lg transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mt-6 overflow-y-auto flex-1 pr-2">
              
              {/* Lado Esquerdo: Formulário */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* Selecionar Prompt da IA */}
                <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                  <label className="block text-xs font-bold text-primary-400 mb-1.5 uppercase tracking-wide flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    Selecionar Prompt de IA *
                  </label>
                  <HubSelect
                    value={selectedPromptId}
                    onChange={(e) => setSelectedPromptId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#0c0d0f] border border-gray-200 dark:border-white/10 rounded-xl text-white text-xs outline-none focus:ring-2 focus:ring-primary-500/50 appearance-none cursor-pointer"
                  >
                    <option value="" className="bg-[#0c0d0f] text-gray-500">-- Selecionar Prompt da Biblioteca --</option>
                    {prompts.map(p => (
                      <option key={p.id} value={p.id} className="bg-[#0c0d0f] text-white">{p.name}</option>
                    ))}
                  </HubSelect>
                </div>

                {/* CRM Client Dropdown */}
                <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                  <label className="block text-xs font-bold text-primary-400 mb-1.5 uppercase tracking-wide flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" />
                    Puxar Cliente do CRM
                  </label>
                  <HubSelect
                    value={selectedClientId}
                    onChange={(e) => handleClientChange(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#0c0d0f] border border-gray-200 dark:border-white/10 rounded-xl text-white text-xs outline-none focus:ring-2 focus:ring-primary-500/50 appearance-none cursor-pointer"
                  >
                    <option value="" className="bg-[#0c0d0f] text-gray-500">-- Selecionar Cliente do CRM --</option>
                    {clients.map(c => (
                      <option key={c.id} value={c.id} className="bg-[#0c0d0f] text-white">{c.name}</option>
                    ))}
                  </HubSelect>
                </div>

                {/* Variáveis Ficha */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">Dados e Variáveis:</h4>
                  
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 mb-1 uppercase">Nome da Empresa / Cliente</label>
                    <input 
                      type="text"
                      value={customAnswers['{NOME_CLIENTE}'] || ''}
                      onChange={(e) => setCustomAnswers(prev => ({ ...prev, '{NOME_CLIENTE}': e.target.value }))}
                      className="w-full px-4 py-2 bg-black/40 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl text-gray-900 dark:text-white outline-none text-xs"
                      placeholder="Ex: Consultório Dr. João"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 mb-1 uppercase">Contato WhatsApp</label>
                    <input 
                      type="text"
                      value={customAnswers['{WHATSAPP_CLIENTE}'] || ''}
                      onChange={(e) => setCustomAnswers(prev => ({ ...prev, '{WHATSAPP_CLIENTE}': e.target.value }))}
                      className="w-full px-4 py-2 bg-black/40 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl text-gray-900 dark:text-white outline-none text-xs"
                      placeholder="Ex: (11) 99999-9999"
                    />
                  </div>

                  {/* Inputs Customizados */}
                  {(selectedTemplate.customVariables || []).map(v => (
                    <div key={v}>
                      <label className="block text-[10px] font-semibold text-gray-500 mb-1 uppercase flex items-center justify-between">
                        {v.replace(/{|}/g, '').replace(/_/g, ' ')}
                        {customAnswers[v] === undefined && (
                          <button 
                            type="button" 
                            onClick={() => handleInsertVariableInCustomPrompt(v)}
                            className="text-primary-500 text-[9px] font-bold hover:underline"
                          >
                            Ativar campo
                          </button>
                        )}
                      </label>
                      {customAnswers[v] !== undefined && (
                        <input 
                          type="text"
                          value={customAnswers[v] || ''}
                          onChange={(e) => setCustomAnswers(prev => ({ ...prev, [v]: e.target.value }))}
                          className="w-full px-4 py-2 bg-black/40 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl text-gray-900 dark:text-white outline-none text-xs animate-scaleUp"
                          placeholder={`Preencher valor para ${v}`}
                        />
                      )}
                    </div>
                  ))}
                </div>

                {/* Ações Demo Personalizada */}
                <div className="bg-white/5 p-4 rounded-2xl border border-white/5 space-y-3">
                  <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-1">
                    <Globe className="w-4 h-4 text-primary-500 animate-pulse" />
                    Preview Dinâmico do Cliente
                  </h4>
                  <button
                    type="button"
                    onClick={() => handleOpenDemo(selectedTemplate.htmlContent, customAnswers)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#3b82f6]/10 hover:bg-[#3b82f6]/20 border border-[#3b82f6]/35 text-[#3b82f6] rounded-xl font-bold text-xs transition-all"
                  >
                    <Eye className="w-4 h-4" />
                    Ver Demo Personalizada
                  </button>
                </div>

                {/* Alternador de Perfil */}
                <div className="space-y-2 border-t border-white/5 pt-4">
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide">
                    Modo do Prompt Otimizado
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'full', label: 'Completo', icon: Sparkles },
                      { id: 'structural', label: 'Design (CSS)', icon: Palette },
                      { id: 'copy', label: 'Copy / SEO', icon: FileText }
                    ].map(mode => {
                      const IconComp = mode.icon;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setPromptMode(mode.id as PromptInput['promptMode'])}
                          className={`flex flex-col items-center justify-center p-2 rounded-xl border text-center transition-all ${
                            promptMode === mode.id
                              ? 'bg-primary-500/15 border-primary-500 text-primary-400'
                              : 'bg-black/40 dark:bg-black/20 text-gray-400 border-gray-200 dark:border-white/10 hover:bg-white/5'
                          }`}
                        >
                          <IconComp className="w-3.5 h-3.5 mb-1" />
                          <span className="text-[8px] font-bold uppercase tracking-wide">{mode.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

              </div>

              {/* Lado Direito: Prompt */}
              <div className="lg:col-span-3 flex flex-col h-full space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-primary-500" />
                    Prompt Otimizado para IA:
                  </h4>
                </div>

                <div className="flex-1 min-h-[300px] max-h-[500px] overflow-y-auto bg-black/60 border border-gray-200 dark:border-white/10 rounded-2xl p-5 font-mono text-xs text-gray-300 whitespace-pre-wrap leading-relaxed select-all">
                  {getGeneratedPrompt()}
                </div>

                <button
                  onClick={handleCopyPrompt}
                  disabled={!selectedPromptId}
                  className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-sm transition-all duration-300 ${
                    !selectedPromptId 
                      ? 'bg-gray-800 text-gray-500 cursor-not-allowed border border-white/5' 
                      : copied 
                      ? 'bg-green-500 text-white shadow-lg shadow-green-500/20 scale-[0.99]' 
                      : 'bg-primary-500 hover:bg-primary-600 text-white shadow-lg shadow-primary-500/10 hover:scale-[1.01]'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="w-5 h-5 animate-scaleUp" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-5 h-5" />
                      Copiar Prompt do Template
                    </>
                  )}
                </button>
              </div>

            </div>

            <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-gray-200 dark:border-white/10">
              <button
                onClick={() => onClose()}
                className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-gray-900 dark:text-white rounded-xl font-semibold text-sm border border-gray-200 dark:border-white/10"
              >
                Fechar Painel
              </button>
            </div>

          </div>
        </div>
);
}
