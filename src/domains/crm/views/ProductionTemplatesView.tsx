import { ProductionPromptGenerator } from '../components/ProductionPromptGenerator';
import { useProductionTemplatesController } from '../hooks/useProductionTemplatesController';
import { ProductionTemplateEditor } from '../components/ProductionTemplateEditor';
import { ProductionPromptEditor } from '../components/ProductionPromptEditor';
import { LayoutTemplate, Search, Plus, FileText } from 'lucide-react';
// Imports do HeroUI removidos para evitar erros de tipo

import { Heart } from '@gravity-ui/icons';



import { ProductionTemplatePreview } from '../components/ProductionTemplatePreview';
import { ProductionTemplateGrid } from '../components/ProductionTemplateGrid';
import { ProductionPromptGrid } from '../components/ProductionPromptGrid';

// Categorias disponíveis para filtro de templates
const categories = ['Todos', 'Favoritos', 'Landing Page', 'SaaS', 'Institucional', 'E-commerce'];

// Lista estendida de sugestões de variáveis prontas e clicáveis
const SUGGESTED_VARIABLES = [
  // Cores e Estilo
  '{COR_PRIMARIA}',
  '{COR_SECUNDARIA}',
  '{COR_ACENTO}',
  
  // Textos Hero e Copy
  '{TITULO_HERO}',
  '{SUBTITULO_HERO}',
  '{SLOGAN_HERO}',
  '{CTA_TEXTO}',
  
  // Conteúdos Estruturais
  '{SECAO_SOBRE}',
  '{BENEFICIOS}',
  '{DIFERENCIAIS}',
  '{SERVICOS_LISTA}',
  '{TABELA_PRECOS}',
  '{EQUIPE_MEMBROS}',
  '{DEPOIMENTOS_CLIENTES}',
  '{FAQ_PERGUNTAS}',
  
  // Contatos e Links
  '{EMAIL_CONTATO}',
  '{TELEFONE_CONTATO}',
  '{ENDERECO_FISICO}',
  '{HORARIO_FUNCIONAMENTO}',
  '{LINK_WHATSAPP}',
  '{LINK_INSTAGRAM}',
  '{LINK_FACEBOOK}',
  
  // Mídias e Assets
  '{URL_LOGOTIPO}',
  '{URL_FAVICON}',
  '{LINK_VIDEO}',
  
  // SEO e Integrações
  '{TEXTO_RODAPE}',
  '{METATAGS_SEO}',
  '{PIXEL_FACEBOOK}'
];

export default function ProductionTemplatesView({ viewMode }: { viewMode?: 'templates' | 'prompts' }) {
  const {
    user,
    hasPermission,
    effectiveOrgId,
    clients,
    confirm,
    canManage,
    promptTextareaRef,
    promptCrudTextareaRef,
    htmlTextareaRef,
    localActiveTab,
    setLocalActiveTab,
    activeTab,
    templates,
    prompts,
    loadingTemplates,
    loadingPrompts,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    isTemplateModalOpen,
    setIsTemplateModalOpen,
    isPromptModalOpen,
    setIsPromptModalOpen,
    isPreviewModalOpen,
    setIsPreviewModalOpen,
    isPromptPanelOpen,
    setIsPromptPanelOpen,
    uploadingImage,
    setUploadingImage,
    editingTemplate,
    setEditingTemplate,
    editingPrompt,
    setEditingPrompt,
    selectedTemplate,
    setSelectedTemplate,
    selectedPromptId,
    setSelectedPromptId,
    selectedClientId,
    setSelectedClientId,
    customAnswers,
    setCustomAnswers,
    promptMode,
    setPromptMode,
    copied,
    setCopied,
    newVarName,
    setNewVarName,
    favoriteTemplates,
    setFavoriteTemplates,
    toggleFavoriteTemplate,
    templatePage,
    setTemplatePage,
    promptPage,
    setPromptPage,
    activeDropdownId,
    setActiveDropdownId,
    itemsPerPage,
    filteredTemplates,
    handleOpenDemo,
    handleOpenCreateTemplate,
    handleOpenEditTemplate,
    handleSaveTemplate,
    handleDeleteTemplate,
    handleImageUpload,
    handleHtmlUpload,
    handleAddColor,
    handleColorChange,
    handleRemoveColor,
    handleSelectSuggestedVariable,
    handleAddCustomVariable,
    handleRemoveCustomVariable,
    handleOpenCreatePrompt,
    handleOpenEditPrompt,
    handleSavePrompt,
    handleDeletePrompt,
    handleInsertVariableInCrudPrompt,
    handleInsertVariableInHtml,
    handleInsertVariableInCustomPrompt,
    handleSelectTemplateForPrompt,
    handleClientChange,
    getGeneratedPrompt,
    handleCopyPrompt
  } = useProductionTemplatesController({ viewMode });

  return (
    <div className="space-y-6 animate-fadeIn">
      
      {/* CABEÇALHO COM ABAS */}
      {!viewMode && (
        <div className="bg-black/40 dark:bg-[#111111] p-6 rounded-3xl border border-gray-200 dark:border-white/10 shadow-sm backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <LayoutTemplate className="w-6 h-6 text-primary-500" />
              Templates de Produção
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Mapeie templates personalizados, teste visualizações dinâmicas locais e associe prompts da biblioteca direto no cliente.
            </p>

            <div className="flex gap-4 mt-6 border-b border-white/5 pb-1 font-bold">
              <button
                onClick={() => setLocalActiveTab('templates')}
                className={`pb-2 text-sm uppercase tracking-wider transition-all border-b-2 ${
                  activeTab === 'templates'
                    ? 'border-primary-500 text-white'
                    : 'border-transparent text-gray-500 hover:text-gray-300'
                }`}
              >
                Catálogo de Templates
              </button>
              <button
                onClick={() => setLocalActiveTab('prompts')}
                className={`pb-2 text-sm uppercase tracking-wider transition-all border-b-2 ${
                  activeTab === 'prompts'
                    ? 'border-primary-500 text-white'
                    : 'border-transparent text-gray-500 hover:text-gray-300'
                }`}
              >
                Biblioteca de Prompts
              </button>
            </div>
          </div>

          <div>
            {canManage && (
              activeTab === 'templates' ? (
                <button 
                  onClick={handleOpenCreateTemplate}
                  className="flex items-center justify-center gap-2 px-5 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-bold transition-all hover:scale-[1.02] shadow-lg shadow-primary-500/10"
                >
                  <Plus className="w-5 h-5" />
                  Adicionar Template
                </button>
              ) : (
                <button 
                  onClick={handleOpenCreatePrompt}
                  className="flex items-center justify-center gap-2 px-5 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-bold transition-all hover:scale-[1.02] shadow-lg shadow-primary-500/10"
                >
                  <Plus className="w-5 h-5" />
                  Novo Prompt IA
                </button>
              )
            )}
          </div>
        </div>
      )}

      {/* ABA 1: CATÁLOGO */}
      {activeTab === 'templates' && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row items-center gap-4">
            <div className="relative w-full md:flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-black/40 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-2xl text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 outline-none focus:ring-2 focus:ring-primary-500/50 transition-all backdrop-blur-md"
                placeholder="Filtrar por nicho, cor, tipo de site..."
              />
            </div>

            <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0 scrollbar-none items-center">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2.5 rounded-xl font-semibold text-xs transition-all whitespace-nowrap border ${
                    selectedCategory === cat
                      ? 'bg-primary-500 text-white border-primary-500 shadow-sm'
                      : 'bg-black/40 dark:bg-black/20 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-white/10 hover:bg-white/5'
                  }`}
                >
                  {cat}
                </button>
              ))}

              {viewMode && canManage && (
                <button 
                  onClick={handleOpenCreateTemplate}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-bold transition-all hover:scale-[1.02] shadow-lg shadow-primary-500/10 text-xs whitespace-nowrap ml-2"
                >
                  <Plus className="w-4 h-4" />
                  Novo Template
                </button>
              )}
            </div>
          </div>

          {loadingTemplates ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="h-10 w-10 rounded-full border-2 border-primary-500/30 border-t-primary-500 animate-spin"></div>
              <p className="text-gray-500 text-sm font-medium tracking-wide">Carregando catálogo...</p>
            </div>
          ) : filteredTemplates.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 bg-black/40 dark:bg-[#111111] border border-dashed border-gray-200 dark:border-white/10 rounded-3xl text-center backdrop-blur-md animate-fadeIn">
              <div className="p-4 bg-primary-500/10 rounded-2xl mb-4 text-primary-500">
                {selectedCategory === 'Favoritos' ? (
                  <Heart className="w-10 h-10 text-red-500 fill-red-500/20" />
                ) : (
                  <LayoutTemplate className="w-10 h-10" />
                )}
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                {selectedCategory === 'Favoritos' ? 'Nenhum favorito ainda' : 'Nenhum template cadastrado'}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mt-2">
                {selectedCategory === 'Favoritos' 
                  ? 'Clique no ícone de coração nos templates do catálogo para adicioná-los aos seus favoritos.'
                  : 'Comece cadastrando os códigos HTML e imagens de previews dos seus sites de produção.'}
              </p>
              {canManage && selectedCategory !== 'Favoritos' && (
                <button 
                  onClick={handleOpenCreateTemplate}
                  className="mt-6 px-6 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold transition-all"
                >
                  Criar Primeiro Template
                </button>
              )}
            </div>
          ) : (<>
            <ProductionTemplateGrid
              templates={filteredTemplates.slice((templatePage - 1) * itemsPerPage, templatePage * itemsPerPage)}
              canManage={canManage}
              favoriteTemplates={favoriteTemplates}
              activeDropdownId={activeDropdownId}
              setActiveDropdownId={setActiveDropdownId}
              onPreview={template => { setSelectedTemplate(template); setIsPreviewModalOpen(true); }}
              onOpenDemo={htmlContent => handleOpenDemo(htmlContent)}
              onEdit={handleOpenEditTemplate}
              onDelete={handleDeleteTemplate}
              onToggleFavorite={toggleFavoriteTemplate}
              onUse={handleSelectTemplateForPrompt}
            />
            {/* Paginação de Templates */}
            {filteredTemplates.length > itemsPerPage && (
              <div className="flex justify-center items-center gap-2 mt-8">
                <button
                  type="button"
                  disabled={templatePage === 1}
                  onClick={() => setTemplatePage(prev => Math.max(prev - 1, 1))}
                  className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs font-bold text-gray-300 hover:text-white disabled:opacity-50 transition-all"
                >
                  Anterior
                </button>
                {Array.from({ length: Math.ceil(filteredTemplates.length / itemsPerPage) }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setTemplatePage(idx + 1)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                      templatePage === idx + 1
                        ? 'bg-primary-500 border-primary-500 text-white shadow-lg'
                        : 'bg-white/5 border-white/10 text-gray-300 hover:text-white'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={templatePage === Math.ceil(filteredTemplates.length / itemsPerPage)}
                  onClick={() => setTemplatePage(prev => Math.min(prev + 1, Math.ceil(filteredTemplates.length / itemsPerPage)))}
                  className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs font-bold text-gray-300 hover:text-white disabled:opacity-50 transition-all"
                >
                  Próximo
                </button>
              </div>
            )}
          </>)}
        </div>
      )}

      {/* ABA 2: PROMPTS */}
      {activeTab === 'prompts' && (
        <div className="space-y-6">
          {viewMode && (
            <div className="flex justify-between items-center bg-black/20 p-4 rounded-2xl border border-white/5 backdrop-blur-md">
              <span className="text-xs text-gray-400 font-semibold tracking-wide flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-primary-500" />
                Biblioteca de Prompts Globais para Gemini/IA
              </span>
              {canManage && (
                <button 
                  onClick={handleOpenCreatePrompt}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-bold transition-all hover:scale-[1.02] shadow-lg shadow-primary-500/10 text-xs"
                >
                  <Plus className="w-4 h-4" />
                  Novo Prompt IA
                </button>
              )}
            </div>
          )}

          {loadingPrompts ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="h-10 w-10 rounded-full border-2 border-primary-500/30 border-t-primary-500 animate-spin"></div>
              <p className="text-gray-500 text-sm font-medium tracking-wide">Carregando prompts...</p>
            </div>
          ) : prompts.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 bg-black/40 dark:bg-[#111111] border border-dashed border-gray-200 dark:border-white/10 rounded-3xl text-center backdrop-blur-md">
              <div className="p-4 bg-primary-500/10 rounded-2xl mb-4 text-primary-500">
                <FileText className="w-10 h-10" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Nenhum prompt cadastrado</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mt-2">
                Cadastre prompts de IA de engenharia reversa para usar nos seus clientes.
              </p>
              {canManage && (
                <button 
                  onClick={handleOpenCreatePrompt}
                  className="mt-6 px-6 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold transition-all"
                >
                  Criar Primeiro Prompt
                </button>
              )}
            </div>
          ) : (<>
            <ProductionPromptGrid
              prompts={prompts.slice((promptPage - 1) * itemsPerPage, promptPage * itemsPerPage)}
              canManage={canManage}
              onEdit={handleOpenEditPrompt}
              onDelete={handleDeletePrompt}
            />
            {/* Paginação de Prompts */}
            {prompts.length > itemsPerPage && (
              <div className="flex justify-center items-center gap-2 mt-8">
                <button
                  type="button"
                  disabled={promptPage === 1}
                  onClick={() => setPromptPage(prev => Math.max(prev - 1, 1))}
                  className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs font-bold text-gray-300 hover:text-white disabled:opacity-50 transition-all"
                >
                  Anterior
                </button>
                {Array.from({ length: Math.ceil(prompts.length / itemsPerPage) }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPromptPage(idx + 1)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                      promptPage === idx + 1
                        ? 'bg-primary-500 border-primary-500 text-white shadow-lg'
                        : 'bg-white/5 border-white/10 text-gray-300 hover:text-white'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={promptPage === Math.ceil(prompts.length / itemsPerPage)}
                  onClick={() => setPromptPage(prev => Math.min(prev + 1, Math.ceil(prompts.length / itemsPerPage)))}
                  className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs font-bold text-gray-300 hover:text-white disabled:opacity-50 transition-all"
                >
                  Próximo
                </button>
              </div>
            )}
          </>)}
        </div>
      )}

      {/* MODAL: PREVIEW DE PRINT */}
      {isPreviewModalOpen && selectedTemplate && <ProductionTemplatePreview selectedTemplate={selectedTemplate} onClose={() => setIsPreviewModalOpen(false)} onDemo={handleOpenDemo} onUse={handleSelectTemplateForPrompt}/>}

      {/* MODAL: CRUD DE TEMPLATES (SEM O PROMPT IA OBRIGATÓRIO E PRINT OPCIONAL) */}
      {isTemplateModalOpen && editingTemplate && <ProductionTemplateEditor editingTemplate={editingTemplate} setEditingTemplate={setEditingTemplate} handleAddColor={handleAddColor} handleColorChange={handleColorChange} handleRemoveColor={handleRemoveColor} uploadingImage={uploadingImage} handleImageUpload={handleImageUpload} handleHtmlUpload={handleHtmlUpload} htmlTextareaRef={htmlTextareaRef} handleInsertVariableInHtml={handleInsertVariableInHtml} SUGGESTED_VARIABLES={SUGGESTED_VARIABLES} handleSelectSuggestedVariable={handleSelectSuggestedVariable} newVarName={newVarName} setNewVarName={setNewVarName} handleAddCustomVariable={handleAddCustomVariable} handleRemoveCustomVariable={handleRemoveCustomVariable} handleSaveTemplate={handleSaveTemplate} onClose={() => setIsTemplateModalOpen(false)}/>}

      {/* MODAL: CRUD DE PROMPTS (Inserção de variáveis clicáveis no cursor) */}
      {isPromptModalOpen && editingPrompt && <ProductionPromptEditor editingPrompt={editingPrompt} onClose={() => setIsPromptModalOpen(false)} onChange={setEditingPrompt} onSave={handleSavePrompt} onInsert={handleInsertVariableInCrudPrompt} promptCrudTextareaRef={promptCrudTextareaRef} suggestedVariables={SUGGESTED_VARIABLES}/>}

      {/* MODAL: PAINEL DE GERAÇÃO (SPLIT SCREEN - COM DROP DOWN DO PROMPT E DADOS DO CLIENTE) */}
      {isPromptPanelOpen && selectedTemplate && <ProductionPromptGenerator selectedTemplate={selectedTemplate} selectedPromptId={selectedPromptId} setSelectedPromptId={setSelectedPromptId} prompts={prompts} selectedClientId={selectedClientId} handleClientChange={handleClientChange} clients={clients} customAnswers={customAnswers} setCustomAnswers={setCustomAnswers} handleInsertVariableInCustomPrompt={handleInsertVariableInCustomPrompt} handleOpenDemo={handleOpenDemo} promptMode={promptMode} setPromptMode={setPromptMode} getGeneratedPrompt={getGeneratedPrompt} handleCopyPrompt={handleCopyPrompt} copied={copied} onClose={() => setIsPromptPanelOpen(false)}/>}

    </div>
  );
}
