import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useDialog } from '@auth';
import { funnelService } from '@/services/funnelService';
import type { FunnelBlueprint } from '@/types';
import { MARKET_FUNNEL_TEMPLATES, type FunnelTemplate } from '../constants/funnelTemplates';
import { DEFAULT_VSL_BLOCKS, DEFAULT_SALES_PAGE_SECTIONS, DEFAULT_QUIZ_SECTIONS } from '../constants/vslPageTemplates';
import { toast } from 'sonner';

export function useFunnelArchitectListController() {
  const [funnels, setFunnels] = useState<FunnelBlueprint[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const navigate = useNavigate();
  const { userProfile, user } = useAuth();
  const { confirm, alert } = useDialog();
  const orgId = userProfile?.orgId;

  useEffect(() => {
    if (orgId) {
      loadFunnels();
    }
  }, [orgId]);

  const loadFunnels = async () => {
    if (!orgId) return;
    setLoading(true);
    try {
      const data = await funnelService.getFunnels(orgId);
      setFunnels(data);
    } catch (error) {
      console.error('Erro ao carregar funis:', error);
      toast.error('Erro ao carregar os funis.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBlankFunnel = async () => {
    if (!orgId) return;
    setCreating(true);
    setIsCreateMenuOpen(false);
    try {
      const newId = await funnelService.createFunnel(orgId, {
        title: 'Novo Funil ' + new Date().toLocaleDateString('pt-BR'),
        description: 'Planeje canais, conteúdo, conversão e relacionamento para esta oferta.',
        category: 'custom',
        status: 'building',
        nodes: [
          {
            id: 'node-traffic-1',
            type: 'traffic',
            subType: 'instagram',
            label: 'Instagram Orgânico',
            subtitle: 'Conteúdo e origem do tráfego',
            x: 100,
            y: 200,
            conversionRate: 4.0,
            status: 'idea'
          },
          {
            id: 'node-page-1',
            type: 'page',
            subType: 'sales_page',
            label: 'Página de Vendas',
            subtitle: 'Oferta Principal',
            x: 450,
            y: 200,
            conversionRate: 4.0,
            status: 'idea'
          },
          {
            id: 'node-offer-1',
            type: 'offer',
            subType: 'front_end',
            label: 'Oferta principal',
            subtitle: 'Vincule produto e configure o preço',
            x: 800,
            y: 200,
            price: 0,
            conversionRate: 3.0,
            status: 'idea'
          },
          {
            id: 'node-checkout-1',
            type: 'page',
            subType: 'checkout',
            label: 'Checkout',
            subtitle: 'Pagamento da oferta',
            x: 1100,
            y: 200,
            conversionRate: 65.0,
            status: 'idea'
          },
          {
            id: 'node-thank-you-1',
            type: 'page',
            subType: 'thank_you_page',
            label: 'Compra confirmada',
            subtitle: 'Entrega e próximos passos',
            x: 1400,
            y: 200,
            conversionRate: 100,
            status: 'idea'
          }
        ],
        connections: [
          { id: 'c-1-2', fromNodeId: 'node-traffic-1', toNodeId: 'node-page-1', style: 'solid' },
          { id: 'c-2-3', fromNodeId: 'node-page-1', toNodeId: 'node-offer-1', style: 'solid' },
          { id: 'c-3-4', fromNodeId: 'node-offer-1', toNodeId: 'node-checkout-1', style: 'solid' },
          { id: 'c-4-5', fromNodeId: 'node-checkout-1', toNodeId: 'node-thank-you-1', style: 'solid' }
        ],
        metrics: {
          initialTraffic: 2000,
          projectedRevenue: 0,
          projectedROI: 0
        },
        orgId,
        createdBy: user?.uid
      });

      toast.success('Funil criado com sucesso!');
      navigate(`/funnels/${newId}?isNew=true`);
    } catch (error) {
      console.error('Erro ao criar funil em branco:', error);
      toast.error('Erro ao criar funil.');
    } finally {
      setCreating(false);
    }
  };

  const handleCreateVSL = async () => {
    if (!orgId) return;
    setCreating(true);
    setIsCreateMenuOpen(false);
    try {
      const newId = await funnelService.createFunnel(orgId, {
        title: 'Novo Roteiro de VSL ' + new Date().toLocaleDateString('pt-BR'),
        description: 'Roteiro persuasivo com minutagem, ganchos e delay do botão.',
        category: 'vsl_script',
        status: 'building',
        nodes: [],
        connections: [],
        vslData: {
          targetWPM: 140,
          totalWords: 500,
          estimatedDurationSeconds: 215,
          pitchDelaySeconds: 150,
          blocks: DEFAULT_VSL_BLOCKS
        },
        orgId,
        createdBy: user?.uid
      });

      toast.success('Estúdio de VSL criado com sucesso!');
      navigate(`/funnels/vsl/${newId}?isNew=true`);
    } catch (error) {
      console.error('Erro ao criar VSL:', error);
      toast.error('Erro ao criar VSL.');
    } finally {
      setCreating(false);
    }
  };

  const handleCreateSalesPage = async () => {
    if (!orgId) return;
    setCreating(true);
    setIsCreateMenuOpen(false);
    try {
      const newId = await funnelService.createFunnel(orgId, {
        title: 'Nova Página de Vendas ' + new Date().toLocaleDateString('pt-BR'),
        description: 'Estrutura de dobras de alta conversão para oferta direta.',
        category: 'sales_page',
        status: 'building',
        nodes: [],
        connections: [],
        pageQuizData: {
          mode: 'sales_page',
          sections: DEFAULT_SALES_PAGE_SECTIONS
        },
        orgId,
        createdBy: user?.uid
      });

      toast.success('Página de Vendas criada com sucesso!');
      navigate(`/funnels/page-quiz/${newId}?isNew=true`);
    } catch (error) {
      console.error('Erro ao criar Página:', error);
      toast.error('Erro ao criar Página.');
    } finally {
      setCreating(false);
    }
  };

  const handleCreateQuiz = async () => {
    if (!orgId) return;
    setCreating(true);
    setIsCreateMenuOpen(false);
    try {
      const newId = await funnelService.createFunnel(orgId, {
        title: 'Novo Quiz Interativo ' + new Date().toLocaleDateString('pt-BR'),
        description: 'Fluxo de diagnóstico com qualificação, mini-VSL e oferta.',
        category: 'quiz_funnel',
        status: 'building',
        nodes: [],
        connections: [],
        pageQuizData: {
          mode: 'quiz_funnel',
          sections: DEFAULT_QUIZ_SECTIONS
        },
        orgId,
        createdBy: user?.uid
      });

      toast.success('Quiz Interativo criado com sucesso!');
      navigate(`/funnels/page-quiz/${newId}?isNew=true`);
    } catch (error) {
      console.error('Erro ao criar Quiz:', error);
      toast.error('Erro ao criar Quiz.');
    } finally {
      setCreating(false);
    }
  };

  const handleUseTemplate = async (template: FunnelTemplate) => {
    if (!orgId) return;
    setCreating(true);
    try {
      const newId = await funnelService.createFunnel(orgId, {
        title: template.title,
        description: template.description,
        category: template.category,
        status: 'building',
        nodes: template.nodes,
        connections: template.connections,
        metrics: {
          initialTraffic: 3000,
          projectedRevenue: 0,
          projectedROI: 0
        },
        orgId,
        createdBy: user?.uid
      });

      toast.success(`Template "${template.title}" clonado com sucesso!`);
      setIsTemplateModalOpen(false);
      navigate(`/funnels/${newId}`);
    } catch (error) {
      console.error('Erro ao clonar template:', error);
      toast.error('Erro ao carregar template.');
    } finally {
      setCreating(false);
    }
  };

  const handleCreateVariant = async (source: FunnelBlueprint) => {
    if (!orgId || !source.id) return;
    setCreating(true);
    try {
      const nodeIdMap = new Map(source.nodes.map(node => [node.id, `node-${crypto.randomUUID()}`]));
      const frameIdMap = new Map((source.frames || []).map(frame => [frame.id, `frame-${crypto.randomUUID()}`]));
      const newId = await funnelService.createFunnel(orgId, {
        ...source,
        title: `${source.title} · Variação`,
        description: source.description || 'Variação independente para comparar caminhos e mensagens.',
        status: 'building',
        variantOfFunnelId: source.id,
        variantLabel: 'Variação',
        nodes: source.nodes.map(node => ({ ...node, id: nodeIdMap.get(node.id)!, x: node.x + 80, y: node.y + 80 })),
        connections: source.connections.map(connection => ({
          ...connection,
          id: `connection-${crypto.randomUUID()}`,
          fromNodeId: nodeIdMap.get(connection.fromNodeId) || connection.fromNodeId,
          toNodeId: nodeIdMap.get(connection.toNodeId) || connection.toNodeId,
        })),
        frames: source.frames?.map(frame => ({ ...frame, id: frameIdMap.get(frame.id)! })),
        observedPerformance: [],
        metrics: source.metrics ? { ...source.metrics, projectedRevenue: 0, projectedROI: 0, bottleneckNodeIds: [] } : undefined,
        orgId,
        createdBy: user?.uid,
      });
      toast.success('Variação criada como fluxo independente.');
      if (source.category === 'vsl_script') navigate(`/funnels/vsl/${newId}?isNew=true`);
      else if (source.category === 'sales_page' || source.category === 'quiz_funnel') navigate(`/funnels/page-quiz/${newId}?isNew=true`);
      else navigate(`/funnels/${newId}?isNew=true`);
    } catch (error) {
      console.error('Erro ao criar variação do funil:', error);
      toast.error('Não foi possível criar a variação.');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteFunnel = async (e: React.MouseEvent, funnel: FunnelBlueprint) => {
    e.preventDefault();
    e.stopPropagation();
    if (!orgId || !funnel.id) return;

    try {
      const confirmed = await confirm({
        title: 'Excluir Funil',
        message: `Tem certeza que deseja excluir o funil "${funnel.title}"? Esta ação é irreversível.`,
        confirmText: 'Excluir',
        cancelText: 'Cancelar',
        variant: 'danger'
      });

      if (confirmed) {
        await funnelService.deleteFunnel(orgId, funnel.id);
        toast.success('Funil excluído com sucesso!');
        setFunnels(prev => prev.filter(f => f.id !== funnel.id));
      }
    } catch (error) {
      console.error('Erro ao excluir:', error);
      toast.error('Erro ao excluir o funil.');
    }
  };

  const filteredFunnels = funnels.filter(f => {
    const matchesSearch = f.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (f.description && f.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = selectedCategory === 'all' || f.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return {
    funnels,
    setFunnels,
    loading,
    setLoading,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    isTemplateModalOpen,
    setIsTemplateModalOpen,
    isCreateMenuOpen,
    setIsCreateMenuOpen,
    creating,
    setCreating,
    navigate,
    userProfile,
    user,
    confirm,
    alert,
    orgId,
    loadFunnels,
    handleCreateBlankFunnel,
    handleCreateVSL,
    handleCreateSalesPage,
    handleCreateQuiz,
    handleUseTemplate,
    handleCreateVariant,
    handleDeleteFunnel,
    filteredFunnels
  };
}
