import React, { useEffect, useState } from 'react';
import type { NavigateFunction } from 'react-router-dom';
import { funnelService } from '@/services/funnelService';
import type { FunnelBlueprint, PageQuizSection, PageQuizSectionType, PageQuizBlueprintData, GridCardItem, PageTestimonialItem, FAQItem, QuizOptionItem } from '@/types';
import { DEFAULT_SALES_PAGE_SECTIONS, DEFAULT_QUIZ_SECTIONS } from '../constants/vslPageTemplates';
import { toast } from 'sonner';

interface PageQuizEditorParams { id: string | undefined; isNew: boolean; orgId: string | undefined; navigate: NavigateFunction }

export function usePageQuizEditorController({ id, isNew, orgId, navigate }: PageQuizEditorParams) {
  const [blueprint, setBlueprint] = useState<FunnelBlueprint | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // Modal de Confirmação para Salvar Rascunho ao Sair
  const [showExitModal, setShowExitModal] = useState(false);
  const [discarding, setDiscarding] = useState(false);

  // Modo Fixo derivado do Ativo (Página de Vendas vs Quiz)
  const [mode, setMode] = useState<'sales_page' | 'quiz_funnel'>('sales_page');
  const [sections, setSections] = useState<PageQuizSection[]>(DEFAULT_SALES_PAGE_SECTIONS);
  const [deviceView, setDeviceView] = useState<'desktop' | 'mobile'>('desktop');
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);

  // Simulador Online (Visualização Real da Página)
  const [isOnlinePreviewOpen, setIsOnlinePreviewOpen] = useState(false);
  const [onlinePreviewDevice, setOnlinePreviewDevice] = useState<'desktop' | 'mobile'>('desktop');

  // Simulador Interativo de Quiz
  const [isQuizSimulatorOpen, setIsQuizSimulatorOpen] = useState(false);
  const [quizSimulatorStepIndex, setQuizSimulatorStepIndex] = useState(0);
  const [quizSimulatorAnswers, setQuizSimulatorAnswers] = useState<Record<string, string>>({});
  const [quizSimulatorProgress, setQuizSimulatorProgress] = useState(0);
  const [simulatorLeadName, setSimulatorLeadName] = useState('');
  const [simulatorLeadPhone, setSimulatorLeadPhone] = useState('');

  useEffect(() => {
    if (orgId && id) {
      loadData();
    }
  }, [orgId, id]);

  const loadData = async () => {
    if (!orgId || !id) return;
    setLoading(true);
    try {
      const data = await funnelService.getFunnel(orgId, id);
      if (data) {
        setBlueprint(data);
        const pageQuizMode = data.category === 'quiz_funnel' || data.pageQuizData?.mode === 'quiz_funnel' ? 'quiz_funnel' : 'sales_page';
        setMode(pageQuizMode);

        if (data.pageQuizData?.sections && data.pageQuizData.sections.length > 0) {
          setSections(data.pageQuizData.sections);
        } else {
          setSections(pageQuizMode === 'quiz_funnel' ? DEFAULT_QUIZ_SECTIONS : DEFAULT_SALES_PAGE_SECTIONS);
        }
      } else {
        toast.error('Ativo não encontrado.');
        navigate('/funnels');
      }
    } catch (err) {
      console.error('Erro ao carregar:', err);
      toast.error('Erro ao carregar dados.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddSection = (
    type: PageQuizSectionType,
    layout: '1_col_center' | '2_col_split' | '2_col_reverse' | '3_col_grid' | 'tsl_letter' = '1_col_center',
    atIndex?: number
  ) => {
    setIsDirty(true);
    const newSec: PageQuizSection = {
      id: `sec-${Date.now()}`,
      type,
      layoutColumns: layout,
      title: type === 'quiz_question' ? `Passo ${sections.length + 1}: Pergunta` : `Dobra: Nova Seção`,
      headline: 'Título da Seção de Alta Conversão',
      subtitle: 'Subtítulo explicativo com a promessa ou direcionamento do lead.',
      badge: '✨ Destaque',

      // Defaults por tipo
      ...(type === 'quiz_question' ? {
        headline: 'Qual é o seu principal objetivo no momento?',
        subtitle: 'Selecione a opção que melhor se alinha com seu momento atual:',
        quizQuestion: {
          questionType: 'single_choice',
          options: [
            { id: `opt-1-${Date.now()}`, label: 'Quero atrair mais leads qualificados todos os dias', score: 10 },
            { id: `opt-2-${Date.now()}`, label: 'Quero aumentar minha taxa de fechamento no WhatsApp', score: 20 },
            { id: `opt-3-${Date.now()}`, label: 'Quero automatizar a recuperação de vendas perdidas', score: 30 }
          ]
        }
      } : {}),

      ...(type === 'quiz_image_choice' ? {
        headline: 'Qual é o seu nicho de atuação principal?',
        subtitle: 'Selecione a categoria que melhor representa o seu modelo de vendas:',
        quizQuestion: {
          questionType: 'image_choice',
          options: [
            { id: `opt-img-1-${Date.now()}`, label: 'Infoprodutos & Cursos', imageUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=400&auto=format&fit=crop&q=80', score: 10 },
            { id: `opt-img-2-${Date.now()}`, label: 'Mentorias High-Ticket', imageUrl: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=400&auto=format&fit=crop&q=80', score: 20 },
            { id: `opt-img-3-${Date.now()}`, label: 'E-commerce & Produtos', imageUrl: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=400&auto=format&fit=crop&q=80', score: 30 }
          ]
        }
      } : {}),

      ...(type === 'quiz_mini_vsl' ? {
        headline: 'Veja esta explicação rápida de 60 segundos antes do seu diagnóstico:',
        subtitle: 'Entenda como esse método acelera seus resultados:',
        videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        buttonText: 'CONTINUAR PARA O DIAGNÓSTICO ➔'
      } : {}),

      ...(type === 'quiz_lead_capture' ? {
        headline: 'Para onde devemos enviar o seu Diagnóstico Personalizado?',
        subtitle: 'Preencha seus dados abaixo para liberar o resultado completo:',
        leadCaptureData: {
          submitButtonText: 'LIBERAR MEU DIAGNÓSTICO COMPLETO ➔',
          requireName: true,
          requirePhone: true,
          requireEmail: true
        }
      } : {}),

      ...(type === 'quiz_diagnostic_loading' ? {
        headline: 'Analisando o seu perfil de vendas...',
        subtitle: 'Nossa inteligência está cruzando suas respostas com playbooks validados.',
        bodyText: 'Calculando taxa de recuperação potencial... Ajustando recomendação personalizada...'
      } : {}),

      ...(type === 'quiz_result_pitch' ? {
        headline: 'Seu Diagnóstico Está Pronto: Perfil de Alto Potencial de Escala',
        subtitle: 'Com base nas suas respostas, você tem um potencial de multiplicar suas vendas em até 3x.',
        badge: '🏆 Diagnóstico Concluído',
        pricingData: {
          regularPrice: 997,
          offerPrice: 297,
          installments: '12x de R$ 29,70',
          checkoutUrl: 'https://pay.exemplo.com/checkout',
          guaranteeDays: 7,
          bonusList: [
            'Diagnóstico Personalizado de Conversão',
            'Playbook de Scripts de Fechamento no WhatsApp',
            'Pack de Áudios Gravados de Alta Retenção'
          ]
        },
        buttonText: 'QUERO DESBLOQUEAR MEU ACESSO AGORA'
      } : {}),

      ...(type === 'image_banner' ? {
        headline: 'Visão Geral do Ecossistema e da Plataforma',
        imageUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&auto=format&fit=crop&q=80',
        imageCaption: 'Acesso instantâneo a todos os módulos, playbooks e ferramentas'
      } : {}),

      ...(type === 'image_social_proof' ? {
        layoutColumns: '3_col_grid',
        headline: 'Resultados Reais dos Nossos Clientes no WhatsApp',
        subtitle: 'Prints e notificações de vendas recebidas nas últimas 24 horas:',
        imageGallery: [
          { id: 'g-1', title: 'R$ 14.850 em 3 dias', imageUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&auto=format&fit=crop&q=80', caption: 'Recuperação de Pix no 1 a 1' },
          { id: 'g-2', title: '24% de Conversão', imageUrl: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=600&auto=format&fit=crop&q=80', caption: 'Com áudios humanizados' },
          { id: 'g-3', title: 'R$ 48.000 no Mês', imageUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600&auto=format&fit=crop&q=80', caption: 'Operação High-Ticket' }
        ]
      } : {}),

      ...(type === 'cta_button_block' ? {
        headline: 'Comece Hoje Mesmo a Escalar Suas Vendas',
        subtitle: 'Oferta especial por tempo limitado com acesso imediato e 7 dias de garantia.',
        buttonText: 'QUERO GARANTIR MINHA VAGA COM DESCONTO',
        buttonLink: '#pricing',
        ctaData: {
          subtext: '🔒 Compra 100% Segura • ⚡ Acesso Imediato • 🛡️ 7 Dias de Garantia',
          urgencyTimer: '14:59'
        }
      } : {}),

      ...(type === 'urgency_timer' ? {
        headline: '🚨 ATENÇÃO: As condições especiais desta página encerram em breve!',
        ctaData: { urgencyTimer: '14:59' }
      } : {}),

      ...(type === 'comparison_table' ? {
        headline: 'Por que o Nosso Método é Diferente de Tudo?',
        comparisonData: {
          competitorTitle: '❌ Mercado Tradicional',
          competitorItems: [
            'Empurra o lead para um checkout frio e sem suporte',
            'Perde 80% das vendas nas objeções de "está caro"',
            'Não possui esteira ativa de recuperação de Pix'
          ],
          ourTitle: '✅ Método com HubCRM',
          ourItems: [
            'Condução consultiva com gatilhos de micro-compromisso',
            'Playbooks com scripts de áudios gravados que convertem na hora',
            'Recuperação automática de pagamentos em menos de 10 minutos'
          ]
        }
      } : {})
    };

    if (atIndex !== undefined && atIndex >= 0) {
      const newSections = [...sections];
      newSections.splice(atIndex + 1, 0, newSec);
      setSections(newSections);
    } else {
      setSections(prev => [...prev, newSec]);
    }
    toast.success('Novo bloco inserido!');
  };

  const handleUpdateSection = (secId: string, updates: Partial<PageQuizSection>) => {
    setIsDirty(true);
    setSections(prev => prev.map(s => s.id === secId ? { ...s, ...updates } : s));
  };

  const handleMoveSection = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === sections.length - 1) return;

    setIsDirty(true);
    const newSections = [...sections];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const temp = newSections[index];
    newSections[index] = newSections[targetIndex];
    newSections[targetIndex] = temp;
    setSections(newSections);
  };

  const handleDuplicateSection = (index: number) => {
    setIsDirty(true);
    const sec = sections[index];
    const cloned: PageQuizSection = {
      ...JSON.parse(JSON.stringify(sec)),
      id: `sec-${Date.now()}`,
      title: `${sec.title} (Cópia)`
    };
    const newSections = [...sections];
    newSections.splice(index + 1, 0, cloned);
    setSections(newSections);
    toast.success('Dobra duplicada!');
  };

  const handleDeleteSection = (secId: string) => {
    if (sections.length <= 1) {
      toast.error('O fluxo deve ter pelo menos uma seção.');
      return;
    }
    setIsDirty(true);
    setSections(prev => prev.filter(s => s.id !== secId));
  };

  // Funções Auxiliares para Manipulação de Alternativas de Quiz
  const handleAddQuizOption = (secId: string) => {
    setIsDirty(true);
    setSections(prev => prev.map(sec => {
      if (sec.id !== secId) return sec;
      const currentOptions = sec.quizQuestion?.options || [];
      const newOption: QuizOptionItem = {
        id: `opt-${Date.now()}`,
        label: `Nova Alternativa ${currentOptions.length + 1}`,
        score: 10
      };
      return {
        ...sec,
        quizQuestion: {
          questionType: sec.quizQuestion?.questionType || 'single_choice',
          options: [...currentOptions, newOption]
        }
      };
    }));
    toast.success('Nova alternativa adicionada!');
  };

  const handleUpdateQuizOption = (secId: string, optId: string, updates: Partial<QuizOptionItem>) => {
    setIsDirty(true);
    setSections(prev => prev.map(sec => {
      if (sec.id !== secId) return sec;
      const updatedOptions = (sec.quizQuestion?.options || []).map(opt =>
        opt.id === optId ? { ...opt, ...updates } : opt
      );
      return {
        ...sec,
        quizQuestion: {
          questionType: sec.quizQuestion?.questionType || 'single_choice',
          options: updatedOptions
        }
      };
    }));
  };

  const handleDeleteQuizOption = (secId: string, optId: string) => {
    setIsDirty(true);
    setSections(prev => prev.map(sec => {
      if (sec.id !== secId) return sec;
      const updatedOptions = (sec.quizQuestion?.options || []).filter(opt => opt.id !== optId);
      return {
        ...sec,
        quizQuestion: {
          questionType: sec.quizQuestion?.questionType || 'single_choice',
          options: updatedOptions
        }
      };
    }));
  };

  const handleSave = async (andExit = false) => {
    if (!orgId || !id || !blueprint) return;
    setSaving(true);
    try {
      const pageQuizData: PageQuizBlueprintData = {
        mode,
        sections
      };

      await funnelService.updateFunnel(orgId, id, {
        ...blueprint,
        category: mode === 'quiz_funnel' ? 'quiz_funnel' : 'sales_page',
        pageQuizData
      });
      setIsDirty(false);
      toast.success(mode === 'quiz_funnel' ? 'Quiz salvo com sucesso!' : 'Página de Vendas salva com sucesso!');
      if (andExit) {
        navigate('/funnels');
      }
    } catch (err) {
      console.error('Erro ao salvar:', err);
      toast.error('Erro ao salvar dados.');
    } finally {
      setSaving(false);
    }
  };

  // Tratamento da Saída com Confirmação de Rascunho
  const handleBackNavigation = () => {
    if (isDirty || isNew) {
      setShowExitModal(true);
    } else {
      navigate('/funnels');
    }
  };

  const handleDiscardAndExit = async () => {
    setDiscarding(true);
    try {
      if (isNew && orgId && id) {
        // Se era um novo rascunho não salvo, remove do Firestore para não poluir a lista
        await funnelService.deleteFunnel(orgId, id);
        toast.info('Rascunho não salvo foi descartado.');
      }
      navigate('/funnels');
    } catch (err) {
      console.error('Erro ao descartar rascunho:', err);
      navigate('/funnels');
    } finally {
      setDiscarding(false);
    }
  };

  // Compilador de Instruções Completas
  const generateInstructionsText = () => {
    let doc = `# ESPECIFICAÇÃO TÉCNICA: ${blueprint?.title || 'Ativo Digital'}\n`;
    doc += `Tipo de Ativo: ${mode === 'quiz_funnel' ? 'Quiz Interativo com Diagnóstico' : 'Página de Vendas de Alta Conversão'}\n`;
    doc += `Data: ${new Date().toLocaleDateString('pt-BR')}\n`;
    doc += `Total de Dobras/Passos: ${sections.length}\n\n`;

    sections.forEach((sec, idx) => {
      doc += `[ETAPA ${idx + 1}: ${sec.title.toUpperCase()}]\n`;
      doc += `• Tipo de Bloco: ${sec.type}\n`;
      if (sec.badge) doc += `• Tag/Badge: "${sec.badge}"\n`;
      if (sec.headline) doc += `• Headline: "${sec.headline}"\n`;
      if (sec.subtitle) doc += `• Subtítulo: "${sec.subtitle}"\n`;
      if (sec.quizQuestion) {
        doc += `• Tipo de Pergunta: ${sec.quizQuestion.questionType}\n`;
        sec.quizQuestion.options.forEach((opt, oIdx) => {
          doc += `   ${oIdx + 1}. ${opt.label} (Score: ${opt.score || 0} pts)\n`;
        });
      }
      if (sec.videoUrl) doc += `• Vídeo/VSL: ${sec.videoUrl}\n`;
      if (sec.pricingData) {
        doc += `• Preço: De R$ ${sec.pricingData.regularPrice || 997} por ${sec.pricingData.installments || `R$ ${sec.pricingData.offerPrice}`}\n`;
      }
      doc += `\n-----------------------------------------------------------------\n\n`;
    });

    return doc;
  };

  const handleCopyInstructions = () => {
    const text = generateInstructionsText();
    navigator.clipboard.writeText(text);
    toast.success('Instruções copiadas com sucesso!');
  };

  // Efeito do simulador de quiz (progresso da tela de análise)
  useEffect(() => {
    let interval: any;
    if (isQuizSimulatorOpen && sections[quizSimulatorStepIndex]?.type === 'quiz_diagnostic_loading') {
      setQuizSimulatorProgress(0);
      interval = setInterval(() => {
        setQuizSimulatorProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setTimeout(() => {
              if (quizSimulatorStepIndex < sections.length - 1) {
                setQuizSimulatorStepIndex(prevStep => prevStep + 1);
              }
            }, 600);
            return 100;
          }
          return prev + 25;
        });
      }, 250);
    }
    return () => clearInterval(interval);
  }, [isQuizSimulatorOpen, quizSimulatorStepIndex, sections]);

  return {
    blueprint,
    setBlueprint,
    loading,
    setLoading,
    saving,
    setSaving,
    isDirty,
    setIsDirty,
    showExitModal,
    setShowExitModal,
    discarding,
    setDiscarding,
    mode,
    setMode,
    sections,
    setSections,
    deviceView,
    setDeviceView,
    activeSectionId,
    setActiveSectionId,
    isOnlinePreviewOpen,
    setIsOnlinePreviewOpen,
    onlinePreviewDevice,
    setOnlinePreviewDevice,
    isQuizSimulatorOpen,
    setIsQuizSimulatorOpen,
    quizSimulatorStepIndex,
    setQuizSimulatorStepIndex,
    quizSimulatorAnswers,
    setQuizSimulatorAnswers,
    quizSimulatorProgress,
    setQuizSimulatorProgress,
    simulatorLeadName,
    setSimulatorLeadName,
    simulatorLeadPhone,
    setSimulatorLeadPhone,
    loadData,
    handleAddSection,
    handleUpdateSection,
    handleMoveSection,
    handleDuplicateSection,
    handleDeleteSection,
    handleAddQuizOption,
    handleUpdateQuizOption,
    handleDeleteQuizOption,
    handleSave,
    handleBackNavigation,
    handleDiscardAndExit,
    generateInstructionsText,
    handleCopyInstructions
  };
}
