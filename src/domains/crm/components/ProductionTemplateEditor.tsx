import type { Dispatch, SetStateAction, RefObject, ChangeEvent } from 'react';
import { LayoutTemplate, X, Upload, Code, MousePointerClick } from 'lucide-react';
import type { ProductionTemplate } from './productionTemplateTypes';
import { HubSelect } from '@/shared/components/HubSelect';
interface Props {
 editingTemplate: Partial<ProductionTemplate>;
 setEditingTemplate: Dispatch<SetStateAction<Partial<ProductionTemplate> | null>>;
 handleAddColor: () => void;
 handleColorChange: (index: number, color: string) => void;
 handleRemoveColor: (index: number) => void;
 uploadingImage: boolean;
 handleImageUpload: (event: ChangeEvent<HTMLInputElement>) => void;
 handleHtmlUpload: (event: ChangeEvent<HTMLInputElement>) => void;
 htmlTextareaRef: RefObject<HTMLTextAreaElement | null>;
 handleInsertVariableInHtml: (value: string) => void;
 SUGGESTED_VARIABLES: string[];
 handleSelectSuggestedVariable: (value: string) => void;
 newVarName: string;
 setNewVarName: (value: string) => void;
 handleAddCustomVariable: () => void;
 handleRemoveCustomVariable: (value: string) => void;
 handleSaveTemplate: () => void;
 onClose: () => void;
}
export function ProductionTemplateEditor({ editingTemplate, setEditingTemplate, handleAddColor, handleColorChange, handleRemoveColor, uploadingImage, handleImageUpload, handleHtmlUpload, htmlTextareaRef, handleInsertVariableInHtml, SUGGESTED_VARIABLES, handleSelectSuggestedVariable, newVarName, setNewVarName, handleAddCustomVariable, handleRemoveCustomVariable, handleSaveTemplate, onClose }: Props) { return (
        <div onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-3xl bg-[#0c0d0f] border border-gray-200 dark:border-white/10 rounded-3xl shadow-2xl p-6 md:p-8 animate-fadeIn my-8">
            
            <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-white/10">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <LayoutTemplate className="w-5 h-5 text-primary-500" />
                {editingTemplate.id ? 'Editar Template de Site' : 'Cadastrar Novo Template'}
              </h3>
              <button 
                onClick={() => onClose()}
                className="p-1.5 hover:bg-white/5 text-gray-400 hover:text-white rounded-lg transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-6 mt-6 max-h-[65vh] overflow-y-auto pr-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Nicho */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wide">
                    Nicho de Mercado *
                  </label>
                  <input 
                    type="text" 
                    value={editingTemplate.niche || ''}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, niche: e.target.value })}
                    className="w-full px-4 py-2.5 bg-black/40 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-primary-500/50"
                    placeholder="Ex: Clínicas, Advocacia, Varejo"
                    required
                  />
                </div>

                {/* Tipo de Site */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wide">
                    Tipo de Estrutura
                  </label>
                  <HubSelect
                    value={editingTemplate.type || 'Landing Page'}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, type: e.target.value })}
                    className="w-full px-4 py-2.5 bg-black/40 dark:bg-[#0c0d0f] border border-gray-200 dark:border-white/10 rounded-xl text-gray-950 dark:text-white text-sm outline-none focus:ring-2 focus:ring-primary-500/50 appearance-none cursor-pointer"
                  >
                    <option value="Landing Page" className="bg-[#0c0d0f] text-white">Landing Page</option>
                    <option value="SaaS" className="bg-[#0c0d0f] text-white">SaaS / Plataforma</option>
                    <option value="Institucional" className="bg-[#0c0d0f] text-white">Institucional</option>
                    <option value="E-commerce" className="bg-[#0c0d0f] text-white">E-commerce</option>
                  </HubSelect>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {/* Cores */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wide flex items-center justify-between">
                    Cores Cromáticas da Paleta
                    <button 
                      type="button" 
                      onClick={handleAddColor}
                      className="text-primary-500 text-xs font-bold hover:underline"
                    >
                      + Adicionar Cor
                    </button>
                  </label>
                  <div className="flex flex-wrap gap-2 items-center">
                    {(editingTemplate.colors || []).map((color, idx) => (
                      <div key={idx} className="flex items-center gap-1 bg-black/40 px-2 py-1 rounded-xl border border-gray-200 dark:border-white/10">
                        <input 
                          type="color" 
                          value={color}
                          onChange={(e) => handleColorChange(idx, e.target.value)}
                          className="w-4 h-4 border-0 bg-transparent cursor-pointer"
                        />
                        <input 
                          type="text" 
                          value={color}
                          onChange={(e) => handleColorChange(idx, e.target.value)}
                          className="w-16 bg-transparent text-[10px] text-gray-300 border-0 outline-none p-0"
                        />
                        {(editingTemplate.colors || []).length > 1 && (
                          <button 
                            type="button" 
                            onClick={() => handleRemoveColor(idx)}
                            className="text-red-400 hover:text-red-300 ml-1 text-xs"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* UPLOADS E MÍDIAS */}
              <div className="space-y-4 border-t border-white/5 pt-4">
                {/* Upload Imagem Print (Cloudinary) */}
                <div className="bg-white/5 p-4 rounded-2xl border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-300 mb-1 flex items-center gap-1">
                      <Upload className="w-4 h-4 text-primary-500" />
                      Upload do Print do Site (Opcional)
                    </label>
                    <p className="text-[10px] text-gray-500">
                      Envie uma captura de tela do site para o Cloudinary (pode fazer isso mais tarde).
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <label className="flex items-center justify-center gap-2 px-4 py-2 bg-primary-500/20 hover:bg-primary-500/35 border border-primary-500/40 text-primary-400 rounded-xl cursor-pointer font-bold text-xs transition-all">
                      <Upload className="w-4 h-4" />
                      {uploadingImage ? 'Enviando...' : 'Escolher Imagem'}
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                        disabled={uploadingImage}
                      />
                    </label>
                    
                    {editingTemplate.previewImageUrl && (
                      <div className="w-10 h-10 rounded-lg overflow-hidden border border-white/10 relative">
                        <img 
                          src={editingTemplate.previewImageUrl} 
                          className="w-full h-full object-cover" 
                          alt="preview"
                        />
                        <button 
                          type="button"
                          onClick={() => setEditingTemplate(prev => prev ? { ...prev, previewImageUrl: '' } : null)}
                          className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 text-[8px]"
                        >
                          ×
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Editor e Colagem de HTML */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-gray-300 flex items-center gap-1.5 uppercase tracking-wide">
                      <Code className="w-4 h-4 text-primary-500" />
                      Código HTML do Site (index.html) *
                    </label>
                    <label className="text-primary-500 hover:text-primary-400 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      Importar de Arquivo .html
                      <input 
                        type="file" 
                        accept=".html"
                        onChange={handleHtmlUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <textarea
                    ref={htmlTextareaRef}
                    value={editingTemplate.htmlContent || ''}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, htmlContent: e.target.value })}
                    className="w-full px-4 py-3 bg-black/40 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl text-gray-300 font-mono text-xs outline-none focus:ring-2 focus:ring-primary-500/50 min-h-[200px] resize-y"
                    placeholder="Cole o código HTML/CSS/JS do site completo aqui (copiado do Gemini Canvas, por exemplo)..."
                    required
                  />

                  {/* Painel de Variáveis Clicáveis para Inserir no Cursor do HTML */}
                  <div className="mt-2 bg-white/5 p-3 rounded-2xl border border-white/5 space-y-2">
                    <label className="block text-[10px] font-bold text-gray-400 flex items-center gap-1.5 uppercase tracking-wide">
                      <MousePointerClick className="w-3.5 h-3.5 text-primary-500 animate-pulse" />
                      Clique para Inserir no Cursor do HTML (Ativa formulário automático):
                    </label>
                    <div className="flex flex-wrap gap-1 max-h-[140px] overflow-y-auto">
                      {/* CRM Fixas */}
                      {['{NOME_CLIENTE}', '{WHATSAPP_CLIENTE}', '{EMAIL_CLIENTE}', '{NICHO_CLIENTE}'].map(v => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => handleInsertVariableInHtml(v)}
                          className="px-2 py-1 bg-white/5 border border-white/10 text-gray-300 rounded-lg text-[10px] hover:border-primary-500 hover:text-primary-400 hover:scale-105 active:scale-95 transition-all font-semibold"
                          title="Inserir variável do cliente"
                        >
                          {v}
                        </button>
                      ))}
                      {/* Customizadas sugeridas */}
                      {SUGGESTED_VARIABLES.map(v => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => handleInsertVariableInHtml(v)}
                          className="px-2 py-1 bg-primary-500/5 border border-primary-500/20 text-primary-400 rounded-lg text-[10px] hover:bg-primary-500/10 hover:border-primary-500 hover:scale-105 active:scale-95 transition-all font-semibold"
                          title="Inserir e ativar variável no formulário"
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* VARIÁVEIS CUSTOMIZADAS (Clicáveis de sugestões) */}
              <div className="border-t border-white/5 pt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wide flex items-center gap-1">
                    <MousePointerClick className="w-3.5 h-3.5 text-primary-500" />
                    Variáveis Disponíveis e Sugeridas (Clique para Ativar)
                  </label>
                  <p className="text-[10px] text-gray-500 mb-3">
                    Clique nas variáveis abaixo para ativá-las no formulário dinâmico deste template.
                  </p>
                  
                  {/* Seletor Clicável */}
                  <div className="flex flex-wrap gap-1.5 max-h-[140px] overflow-y-auto bg-black/20 p-3 rounded-2xl border border-white/5">
                    {SUGGESTED_VARIABLES.map(v => {
                      const isAlreadyActive = (editingTemplate.customVariables || []).includes(v);
                      return (
                        <button
                          key={v}
                          type="button"
                          onClick={() => handleSelectSuggestedVariable(v)}
                          disabled={isAlreadyActive}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                            isAlreadyActive
                              ? 'bg-primary-500/5 border-primary-500/20 text-primary-500/50 cursor-not-allowed opacity-50'
                              : 'bg-black/40 border-white/5 text-gray-300 hover:border-primary-500 hover:text-primary-400 hover:scale-105 active:scale-95'
                          }`}
                        >
                          {v}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Criação manual se necessário */}
                <div>
                  <label className="block text-[10px] font-semibold text-gray-500 mb-1.5 uppercase">Ou criar variável manual extra</label>
                  <div className="flex gap-2">
                    <input 
                      type="text"
                      value={newVarName}
                      onChange={(e) => setNewVarName(e.target.value)}
                      className="flex-1 px-4 py-2 bg-black/40 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 outline-none text-xs"
                      placeholder="Ex: {SLOGAN_HERO}"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomVariable}
                      className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-bold text-xs"
                    >
                      Adicionar
                    </button>
                  </div>
                </div>

                {/* Variáveis Ativas Atuais */}
                <div className="space-y-2">
                  <p className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Variáveis de Ficha (Auto preenchidas do CRM):</p>
                  <div className="flex flex-wrap gap-2 select-none">
                    {['{NOME_CLIENTE}', '{WHATSAPP_CLIENTE}', '{EMAIL_CLIENTE}', '{NICHO_CLIENTE}'].map(v => (
                      <span key={v} className="px-2 py-1 bg-white/5 border border-white/10 text-gray-400 rounded-lg text-xs">
                        {v}
                      </span>
                    ))}
                  </div>

                  {(editingTemplate.customVariables || []).length > 0 && (
                    <>
                      <p className="text-[10px] text-gray-500 uppercase font-bold tracking-wider mt-3">Variáveis Customizadas Ativadas no Form:</p>
                      <div className="flex flex-wrap gap-2">
                        {(editingTemplate.customVariables || []).map(v => (
                          <span key={v} className="flex items-center gap-1.5 px-3 py-1 bg-primary-500/10 border border-primary-500/20 text-primary-400 rounded-lg text-xs">
                            {v}
                            <button 
                              type="button" 
                              onClick={() => handleRemoveCustomVariable(v)}
                              className="text-red-400 hover:text-red-300 font-bold ml-1 text-xs"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    </>
                  )}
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
                onClick={handleSaveTemplate}
                className="px-6 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-primary-500/10"
              >
                {editingTemplate.id ? 'Salvar Template' : 'Cadastrar Template'}
              </button>
            </div>

          </div>
        </div>
);
}
