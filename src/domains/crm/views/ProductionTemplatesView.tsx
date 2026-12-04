import { generateProductionPrompt } from '../production/generateProductionPrompt';
import { saveProductionTemplate, saveProductionPrompt, deleteProductionTemplate, deleteProductionPrompt } from '../production/productionRepository';
import { ProductionPromptGenerator } from '../components/ProductionPromptGenerator';
import { useProductionCatalog } from '../hooks/useProductionCatalog';
import { ProductionTemplateEditor } from '../components/ProductionTemplateEditor';
import { ProductionPromptEditor } from '../components/ProductionPromptEditor';
import React, { useState, useEffect, useRef } from 'react';
import { LayoutTemplate, Search, Plus, FileText } from 'lucide-react';
// Imports do HeroUI removidos para evitar erros de tipo

import { Heart } from '@gravity-ui/icons';
import { useCRM } from '@crm';
import { useAuth } from '@auth';
import { usePermissions } from '@auth';
import { useDialog } from '@auth';

import { uploadToCloudinary } from '@/lib/cloudinary';

import { toast } from 'sonner';

import type { AIPrompt, ProductionTemplate } from '../components/productionTemplateTypes';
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
  const { user } = useAuth();
  const { hasPermission } = usePermissions();
  const { effectiveOrgId, clients } = useCRM();
  const { confirm } = useDialog();

  const canManage = hasPermission('MANAGE_LEADS') || hasPermission('MANAGE_SETTINGS');

  // Refs para manipular cursor do textarea
  const promptTextareaRef = useRef<HTMLTextAreaElement>(null);
  const promptCrudTextareaRef = useRef<HTMLTextAreaElement>(null);
  const htmlTextareaRef = useRef<HTMLTextAreaElement>(null);

  // Abas principais: 'templates' | 'prompts'
  const [localActiveTab, setLocalActiveTab] = useState<'templates' | 'prompts'>('templates');
  const activeTab = viewMode || localActiveTab;

  const { templates, prompts, loadingTemplates, loadingPrompts } = useProductionCatalog(effectiveOrgId);

  // Estados de busca e filtros
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');

  // Estados dos modais
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [isPromptPanelOpen, setIsPromptPanelOpen] = useState(false);

  // Estados de upload/loading
  const [uploadingImage, setUploadingImage] = useState(false);

  // Entidades em edição/uso
  const [editingTemplate, setEditingTemplate] = useState<Partial<ProductionTemplate> | null>(null);
  const [editingPrompt, setEditingPrompt] = useState<Partial<AIPrompt> | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<ProductionTemplate | null>(null);

  // Estados para geração de prompt/demo personalizada (onde o prompt global é selecionado)
  const [selectedPromptId, setSelectedPromptId] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>({});
  const [promptMode, setPromptMode] = useState<'full' | 'structural' | 'copy'>('full');
  const [copied, setCopied] = useState(false);

  // Novas variáveis customizadas temporárias no form
  const [newVarName, setNewVarName] = useState('');

  // Estado para armazenar templates favoritos (carregados do localStorage)
  const [favoriteTemplates, setFavoriteTemplates] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('crm-favorite-templates');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const toggleFavoriteTemplate = (id: string) => {
    setFavoriteTemplates(prev => {
      const next = prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id];
      localStorage.setItem('crm-favorite-templates', JSON.stringify(next));
      return next;
    });
  };

  const [templatePage, setTemplatePage] = useState(1);
  const [promptPage, setPromptPage] = useState(1);
  const [activeDropdownId, setActiveDropdownId] = useState<string | null>(null);
  const itemsPerPage = 6;

  useEffect(() => {
    setTemplatePage(1);
  }, [searchQuery, selectedCategory]);

  useEffect(() => {
    setPromptPage(1);
  }, [searchQuery]);

  // 3. Filtros e Busca de templates
  const filteredTemplates = templates.filter(t => {
    let matchesCategory = false;
    if (selectedCategory === 'Todos') {
      matchesCategory = true;
    } else if (selectedCategory === 'Favoritos') {
      matchesCategory = favoriteTemplates.includes(t.id);
    } else {
      matchesCategory = t.type === selectedCategory;
    }

    const matchesSearch = 
      t.niche.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.colors.some(c => c.toLowerCase().includes(searchQuery.toLowerCase()));
    
    return matchesCategory && matchesSearch;
  });

  // 4. ABERTURA DE DEMO LOCAL
  const handleOpenDemo = (htmlContent: string, answers?: Record<string, string>) => {
    if (!htmlContent) {
      toast.error("Este template não possui código HTML cadastrado!");
      return;
    }

    let finalHtml = htmlContent;

    if (answers) {
      Object.entries(answers).forEach(([key, val]) => {
        finalHtml = finalHtml.split(key).join(val);
      });
    }

    const newWindow = window.open();
    if (newWindow) {
      newWindow.document.open();
      newWindow.document.write(finalHtml);
      newWindow.document.close();
    } else {
      toast.error("O bloqueador de pop-ups impediu a abertura da demonstração.");
    }
  };

  // 5. CRUD TEMPLATES
  const handleOpenCreateTemplate = () => {
    setEditingTemplate({
      niche: '',
      type: 'Landing Page',
      colors: ['#3b82f6'],
      previewImageUrl: '',
      htmlContent: '',
      customVariables: []
    });
    setIsTemplateModalOpen(true);
  };

  const handleOpenEditTemplate = (template: ProductionTemplate, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingTemplate({ ...template });
    setIsTemplateModalOpen(true);
  };

  const handleSaveTemplate = async () => {
    if (!effectiveOrgId || !editingTemplate) return;

    // A imagem de preview agora é opcional
    if (!editingTemplate.niche || !editingTemplate.htmlContent) {
      toast.error("Por favor, preencha todos os campos obrigatórios (*)");
      return;
    }

    try {
      await saveProductionTemplate(effectiveOrgId, editingTemplate);
      toast.success(editingTemplate.id ? "Template atualizado com sucesso!" : "Template criado com sucesso!");

      setIsTemplateModalOpen(false);
      setEditingTemplate(null);
    } catch (err) {
      console.error("Erro ao salvar template:", err);
      toast.error("Erro ao salvar o template.");
    }
  };

  const handleDeleteTemplate = async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!effectiveOrgId) return;

    const ok = await confirm({
      title: 'Excluir Template',
      message: 'Tem certeza que deseja excluir permanentemente este template?',
      confirmText: 'Sim, Excluir',
      cancelText: 'Cancelar'
    });
    if (!ok) return;

    try {
      await deleteProductionTemplate(effectiveOrgId, id);
      toast.success("Template excluído com sucesso!");
    } catch (err) {
      console.error("Erro ao excluir template:", err);
      toast.error("Erro ao excluir o template.");
    }
  };

  // Upload Cloudinary
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const secureUrl = await uploadToCloudinary(file);
      setEditingTemplate(prev => prev ? { ...prev, previewImageUrl: secureUrl } : null);
      toast.success("Print enviado com sucesso!");
    } catch (err) {
      console.error(err);
      toast.error("Erro ao enviar imagem.");
    } finally {
      setUploadingImage(false);
    }
  };

  // Upload HTML
  const handleHtmlUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setEditingTemplate(prev => prev ? { ...prev, htmlContent: text } : null);
      toast.success("HTML carregado!");
    };
    reader.onerror = () => {
      toast.error("Erro ao ler HTML.");
    };
    reader.readAsText(file);
  };

  // Cores
  const handleAddColor = () => {
    if (editingTemplate) {
      const colors = [...(editingTemplate.colors || []), '#3b82f6'];
      setEditingTemplate({ ...editingTemplate, colors });
    }
  };

  const handleColorChange = (index: number, val: string) => {
    if (editingTemplate) {
      const colors = [...(editingTemplate.colors || [])];
      colors[index] = val;
      setEditingTemplate({ ...editingTemplate, colors });
    }
  };

  const handleRemoveColor = (index: number) => {
    if (editingTemplate && (editingTemplate.colors || []).length > 1) {
      const colors = (editingTemplate.colors || []).filter((_, i) => i !== index);
      setEditingTemplate({ ...editingTemplate, colors });
    }
  };

  // Adicionar variável customizada de forma direta (clicável no seletor do form de template)
  const handleSelectSuggestedVariable = (variable: string) => {
    if (editingTemplate) {
      const customVariables = [...(editingTemplate.customVariables || [])];
      if (customVariables.includes(variable)) {
        toast.error("Esta variável já foi adicionada!");
        return;
      }
      customVariables.push(variable);
      setEditingTemplate({ ...editingTemplate, customVariables });
      toast.success(`Variável ${variable} adicionada!`);
    }
  };

  // Adicionar variável escrita manualmente
  const handleAddCustomVariable = () => {
    if (!newVarName.trim()) return;
    let formattedVar = newVarName.trim().toUpperCase();
    if (!formattedVar.startsWith('{')) formattedVar = `{${formattedVar}`;
    if (!formattedVar.endsWith('}')) formattedVar = `${formattedVar}}`;

    if (editingTemplate) {
      const customVariables = [...(editingTemplate.customVariables || [])];
      if (customVariables.includes(formattedVar)) {
        toast.error("Esta variável já foi adicionada!");
        return;
      }
      customVariables.push(formattedVar);
      setEditingTemplate({ ...editingTemplate, customVariables });
      setNewVarName('');
    }
  };

  const handleRemoveCustomVariable = (variable: string) => {
    if (editingTemplate) {
      const customVariables = (editingTemplate.customVariables || []).filter(v => v !== variable);
      setEditingTemplate({ ...editingTemplate, customVariables });
    }
  };

  // 6. CRUD PROMPTS
  const handleOpenCreatePrompt = () => {
    setEditingPrompt({ name: '', content: '' });
    setIsPromptModalOpen(true);
  };

  const handleOpenEditPrompt = (prompt: AIPrompt) => {
    setEditingPrompt({ ...prompt });
    setIsPromptModalOpen(true);
  };

  const handleSavePrompt = async () => {
    if (!effectiveOrgId || !editingPrompt) return;

    if (!editingPrompt.name || !editingPrompt.content) {
      toast.error("Preencha todos os campos obrigatórios (*)");
      return;
    }

    try {
      await saveProductionPrompt(effectiveOrgId, editingPrompt);
      toast.success(editingPrompt.id ? "Prompt atualizado!" : "Prompt cadastrado!");

      setIsPromptModalOpen(false);
      setEditingPrompt(null);
    } catch (err) {
      console.error("Erro ao salvar prompt:", err);
      toast.error("Erro ao salvar o prompt.");
    }
  };

  const handleDeletePrompt = async (id: string) => {
    if (!effectiveOrgId) return;

    const ok = await confirm({
      title: 'Excluir Prompt',
      message: 'Deseja realmente excluir este prompt global?',
      confirmText: 'Sim, Excluir',
      cancelText: 'Cancelar'
    });
    if (!ok) return;

    try {
      await deleteProductionPrompt(effectiveOrgId, id);
      toast.success("Prompt excluído!");
    } catch (err) {
      console.error("Erro ao excluir prompt:", err);
      toast.error("Erro ao excluir.");
    }
  };

  // Inserção automática de variáveis no cursor do textarea (no CRUD de prompts)
  const handleInsertVariableInCrudPrompt = (variable: string) => {
    const textarea = promptCrudTextareaRef.current;
    if (!textarea || !editingPrompt) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const before = text.substring(0, start);
    const after = text.substring(end, text.length);
    const newValue = before + variable + after;

    setEditingPrompt({ ...editingPrompt, content: newValue });

    // Foca de volta e ajusta cursor
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + variable.length, start + variable.length);
    }, 50);
  };

  // Inserção automática de variáveis no cursor do editor de HTML do template
  const handleInsertVariableInHtml = (variable: string) => {
    const textarea = htmlTextareaRef.current;
    if (!textarea || !editingTemplate) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const before = text.substring(0, start);
    const after = text.substring(end, text.length);
    const newValue = before + variable + after;

    // Se for variável customizada, ativa automaticamente na lista de customVariables do template
    const fixedCRMVariables = ['{NOME_CLIENTE}', '{WHATSAPP_CLIENTE}', '{EMAIL_CLIENTE}', '{NICHO_CLIENTE}'];
    let customVariables = [...(editingTemplate.customVariables || [])];

    if (!fixedCRMVariables.includes(variable) && !customVariables.includes(variable)) {
      customVariables.push(variable);
    }

    setEditingTemplate({
      ...editingTemplate,
      htmlContent: newValue,
      customVariables
    });

    // Foca de volta e ajusta cursor
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + variable.length, start + variable.length);
    }, 50);

    toast.success(`Variável ${variable} inserida no HTML!`);
  };

  // Inserção de variáveis no gerador de prompts (Split Screen) para customização rápida
  const handleInsertVariableInCustomPrompt = (variable: string) => {
    // Adiciona a variável ao campo de customAnswers correspondente
    if (customAnswers[variable] !== undefined) return;
    setCustomAnswers(prev => ({ ...prev, [variable]: '' }));
  };

  // 7. GERAÇÃO DE PROMPT PARA O CLIENTE (Onde seleciona o prompt global)
  const handleSelectTemplateForPrompt = (template: ProductionTemplate) => {
    setSelectedTemplate(template);
    setSelectedClientId('');
    setSelectedPromptId('');
    setCustomAnswers({});
    setIsPromptPanelOpen(true);
  };

  const handleClientChange = (clientId: string) => {
    setSelectedClientId(clientId);
    if (!clientId) {
      setCustomAnswers(prev => {
        const copy = { ...prev };
        delete copy['{NOME_CLIENTE}'];
        delete copy['{WHATSAPP_CLIENTE}'];
        delete copy['{EMAIL_CLIENTE}'];
        delete copy['{NICHO_CLIENTE}'];
        return copy;
      });
      return;
    }

    const client = clients.find(c => c.id === clientId);
    if (client) {
      setCustomAnswers(prev => ({
        ...prev,
        '{NOME_CLIENTE}': client.name || '',
        '{WHATSAPP_CLIENTE}': client.whatsapp || '',
        '{EMAIL_CLIENTE}': client.email || '',
        '{NICHO_CLIENTE}': client.niche || ''
      }));
      toast.success(`Dados de ${client.name} carregados do CRM!`);
    }
  };

  const getGeneratedPrompt = () => generateProductionPrompt({ selectedTemplate, prompts, selectedPromptId, clients, selectedClientId, customAnswers, promptMode });

  const handleCopyPrompt = () => {
    const text = getGeneratedPrompt();
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Prompt copiado!");
    setTimeout(() => setCopied(false), 2000);
  };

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
