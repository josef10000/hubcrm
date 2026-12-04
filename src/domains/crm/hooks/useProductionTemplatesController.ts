import React, { useEffect, useRef, useState } from 'react';
import { generateProductionPrompt } from '../production/generateProductionPrompt';
import { saveProductionTemplate, saveProductionPrompt, deleteProductionTemplate, deleteProductionPrompt } from '../production/productionRepository';
import { useProductionCatalog } from './useProductionCatalog';
import { useCRM } from '@crm';
import { useAuth } from '@auth';
import { usePermissions } from '@auth';
import { useDialog } from '@auth';
import { uploadToCloudinary } from '@/lib/cloudinary';
import { toast } from 'sonner';
import type { AIPrompt, ProductionTemplate } from '../components/productionTemplateTypes';

interface ProductionTemplatesControllerParams { viewMode?: 'templates' | 'prompts' }

export function useProductionTemplatesController({ viewMode }: ProductionTemplatesControllerParams) {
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

  return {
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
  };
}
