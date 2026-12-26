import {useProductContext} from '@/shared/context26';
import {useSearchParams} from 'react-router-dom';
import { HubSelect } from '@/shared/components/HubSelect';
import { ProductPipelineStart } from '../funnel-editor/components/ProductPipelineStart';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import React, { useRef } from 'react';
import { useFunnelArchitectListController } from '../hooks/useFunnelArchitectListController';
import { MARKET_FUNNEL_TEMPLATES } from '../constants/funnelTemplates';
import { DEFAULT_VSL_BLOCKS } from '../constants/vslPageTemplates';
import { 
  GitFork, Plus, Search, Sparkles, Trash2, ArrowRight, CopyPlus,
  Layers, CheckCircle2, DollarSign, Users, Eye, Play, 
  Compass, ShieldCheck, Flame, Tag, Clock, Rocket,
  Video, FileText, ChevronDown, X
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { timestampToDate } from '@shared/timestamps';

export default function FunnelArchitectListView() {
  const {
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
    filteredFunnels: matchingFunnels
  } = useFunnelArchitectListController();
  const [params,setParams]=useSearchParams();
  const {productId:globalId,setProductId,brandId,brandProductIds}=useProductContext();
  const productId=params.get('productId')||globalId;
  const filteredFunnels=productId||brandId ? matchingFunnels.filter(funnel=>funnel.nodes?.some(node=>
    node.dataBinding ? ['offers','commerce'].includes(node.dataBinding.source) && (productId?node.dataBinding.id===productId:brandProductIds.includes(node.dataBinding.id))
      : productId?node.offerId===productId:brandProductIds.includes(node.offerId||'')
  )) : matchingFunnels;
  React.useEffect(()=>{
    if(params.get('action')!=='create')return;
    setIsCreateMenuOpen(true);
    const clean=new URLSearchParams(params);
    clean.delete('action');
    setParams(clean,{replace:true});
  },[params,setParams,setIsCreateMenuOpen]);
  const createMenuRef = useRef<HTMLDivElement>(null);
  useOutsideDismiss(isCreateMenuOpen, () => setIsCreateMenuOpen(false), createMenuRef);

  return (
    <div className="flex-1 min-w-0 flex flex-col h-full overflow-y-auto custom-scrollbar p-6 lg:p-10">
      <div className="max-w-7xl mx-auto w-full space-y-8">
        
        {/* Cabeçalho */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 bg-gradient-to-tr from-indigo-600 to-purple-600 rounded-2xl text-white shadow-lg shadow-indigo-500/20">
                <GitFork className="w-6 h-6" />
              </div>
              <h1 className="text-2xl lg:text-3xl font-black text-white tracking-tight">
                Funis
              </h1>
            </div>
            <p className="text-sm text-gray-400 max-w-3xl">
              Planeje a jornada de cada produto: canais, conteúdo, páginas, oferta, checkout e pós-venda. Projeções e dados observados ficam identificados separadamente.
            </p>
          </div>

          <div ref={createMenuRef} className="flex flex-wrap items-center gap-3 relative">
            <button
              onClick={() => { setIsCreateMenuOpen(false); setIsTemplateModalOpen(true); }}
              className="px-4 py-2.5 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold rounded-xl border border-white/10 transition-all flex items-center gap-2 hover:border-indigo-500/50 shadow-sm"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              Templates de 1-Clique
            </button>

            <button
              aria-expanded={isCreateMenuOpen}
              onClick={() => setIsCreateMenuOpen(prev => !prev)}
              disabled={creating}
              className="px-5 py-2.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white text-sm font-bold rounded-xl shadow-lg shadow-indigo-500/25 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>Criar Novo Ativo</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {/* Menu Dropdown de Criação */}
            {isCreateMenuOpen && (
              <div 
                onClick={(e) => e.stopPropagation()}
                data-hub-popup className="absolute right-0 top-full mt-2 z-50 max-h-[50dvh] overflow-y-auto w-72 max-w-full bg-[var(--surface-elevated)] backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl p-2 space-y-1 animate-in fade-in zoom-in-95 backdrop-blur-xl"
              >
                <button
                  onClick={handleCreateBlankFunnel}
                  className="w-full p-2.5 rounded-xl hover:bg-white/5 text-left transition-colors flex items-center gap-3 group"
                >
                  <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 group-hover:bg-indigo-500 group-hover:text-white transition-colors">
                    <GitFork className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-white">Funil / Jornada do Cliente</h5>
                    <p className="text-[10px] text-gray-400">Canvas 2D de fluxos e etapas</p>
                  </div>
                </button>

                <button
                  onClick={handleCreateVSL}
                  className="w-full p-2.5 rounded-xl hover:bg-white/5 text-left transition-colors flex items-center gap-3 group"
                >
                  <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400 group-hover:bg-rose-500 group-hover:text-white transition-colors">
                    <Video className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-white">Roteiro de VSL</h5>
                    <p className="text-[10px] text-gray-400">Linha do tempo & minutagem WPM</p>
                  </div>
                </button>

                <button
                  onClick={handleCreateSalesPage}
                  className="w-full p-2.5 rounded-xl hover:bg-white/5 text-left transition-colors flex items-center gap-3 group"
                >
                  <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-white">Página de Vendas</h5>
                    <p className="text-[10px] text-gray-400">Wireframe de dobras verticais</p>
                  </div>
                </button>

                <button
                  onClick={handleCreateQuiz}
                  className="w-full p-2.5 rounded-xl hover:bg-white/5 text-left transition-colors flex items-center gap-3 group"
                >
                  <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400 group-hover:bg-purple-500 group-hover:text-white transition-colors">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-white">Quiz Interativo</h5>
                    <p className="text-[10px] text-gray-400">Diagnóstico & simulador ao vivo</p>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>

        <ProductPipelineStart create={handleUseTemplate} busy={creating} />

        {/* Barra de Filtros e Busca */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-white/[0.02] border border-white/10 p-3 rounded-2xl">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por nome, nicho ou produto..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-black/40 border border-white/10 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <div className="w-full sm:w-56">
            <HubSelect aria-label="Categoria do funil" value={selectedCategory} onChange={e=>setSelectedCategory(e.target.value)}>
            {[
              { id: 'all', label: 'Todos os Fluxos' },
              { id: 'journey', label: '🧭 Jornada de venda' },
              { id: 'vsl_script', label: '🎬 Roteiros de VSL' },
              { id: 'sales_page', label: '📄 Páginas de Venda' },
              { id: 'quiz_funnel', label: '🧠 Quizzes Interativos' },
              { id: 'perpetual', label: 'Perpétuo' },
              { id: 'cs', label: 'Pós-venda' },
              { id: 'organic', label: 'Orgânico' },
              { id: 'launch', label: 'Lançamento' },
              { id: 'high_ticket', label: 'High-Ticket' }
            ].map(cat => <option key={cat.id} value={cat.id}>{cat.label}</option>)}
            </HubSelect>
          </div>
        </div>

        {productId&&<div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>Funis vinculados ao produto selecionado · {filteredFunnels.length}</span>
          <button type="button" className="text-primary-400" onClick={()=>{
            const next=new URLSearchParams(params);next.delete('productId');setProductId('');setParams(next)
          }}>Ver todos os produtos</button>
        </div>}
        {/* Grid de Funis */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-64 bg-white/[0.02] border border-white/10 rounded-3xl animate-pulse p-6"></div>
            ))}
          </div>
        ) : filteredFunnels.length === 0 ? (
          <div className="p-12 text-center bg-white/[0.02] border border-dashed border-white/10 rounded-3xl max-w-xl mx-auto my-12">
            <div className="w-16 h-16 bg-indigo-500/10 text-indigo-400 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-indigo-500/20 shadow-inner">
              <Compass className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Nenhum ativo encontrado</h3>
            <p className="text-sm text-gray-400 mb-6">
              Comece criando um novo funil, roteiro de VSL, página de vendas ou quiz interativo.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                onClick={() => { setIsCreateMenuOpen(false); setIsTemplateModalOpen(true); }}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-2"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Explorar Templates
              </button>
              <button
                onClick={handleCreateBlankFunnel}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-2 shadow-md shadow-indigo-600/30"
              >
                <Plus className="w-3.5 h-3.5" />
                Criar Funil em Branco
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredFunnels.map(funnel => {
              const nodeCount = funnel.nodes?.length || 0;
              const offerNodes = funnel.nodes?.filter(n => n.type === 'offer') || [];
              const trafficNodes = funnel.nodes?.filter(n => n.type === 'traffic') || [];
              const isVSL = funnel.category === 'vsl_script';
              const isPageQuiz = funnel.category === 'sales_page' || funnel.category === 'quiz_funnel';
              const variantSource = funnel.variantOfFunnelId ? funnels.find(item => item.id === funnel.variantOfFunnelId) : undefined;

              const statusColors = {
                draft: 'bg-gray-500/10 text-gray-400 border-gray-500/30',
                building: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
                active: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
                archived: 'bg-rose-500/10 text-rose-400 border-rose-500/30'
              }[funnel.status || 'building'];

              const statusLabels = {
                draft: 'Rascunho',
                building: 'Em Construção',
                active: 'No Ar / Ativo',
                archived: 'Arquivado'
              }[funnel.status || 'building'];
              const observed = [...(funnel.observedPerformance || [])].sort((a, b) => b.periodEnd.localeCompare(a.periodEnd))[0];
              const realVisits = observed ? funnel.nodes.filter(node => node.type === 'traffic').reduce((sum, node) => sum + (observed.nodes[node.id]?.visits || 0), 0) : 0;
              const realPurchases = observed ? funnel.nodes.filter(node => node.type === 'offer').reduce((sum, node) => sum + (observed.nodes[node.id]?.conversions || 0), 0) : 0;
              const realRevenueCents = observed ? funnel.nodes.filter(node => node.type === 'offer').reduce((sum, node) => sum + (observed.nodes[node.id]?.revenueCents || 0), 0) : 0;

              return (
                <div
                  key={funnel.id}
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest('button')) {
                      return;
                    }
                    if (isVSL) {
                      navigate(`/funnels/vsl/${funnel.id}`);
                    } else if (isPageQuiz) {
                      navigate(`/funnels/page-quiz/${funnel.id}`);
                    } else {
                      navigate(`/funnels/${funnel.id}`);
                    }
                  }}
                  className="group cursor-pointer bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 hover:border-indigo-500/50 rounded-3xl p-6 transition-all duration-300 flex flex-col justify-between hover:shadow-2xl hover:shadow-indigo-500/10 relative overflow-hidden backdrop-blur-xl"
                >
                  {/* Glow de Fundo */}
                  <div className="absolute -right-16 -top-16 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl group-hover:bg-indigo-500/20 transition-colors"></div>

                  <div>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${statusColors}`}>
                          {statusLabels}
                        </span>
                        {isVSL && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-300 border border-rose-500/30">
                            🎬 VSL
                          </span>
                        )}
                        {funnel.category === 'quiz_funnel' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/10 text-purple-300 border border-purple-500/30">
                            🧠 Quiz
                          </span>
                        )}
                        {funnel.category === 'sales_page' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                            📄 Página
                          </span>
                        )}
                        {funnel.variantOfFunnelId && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-500/10 text-violet-200 border border-violet-500/25">{funnel.variantLabel || 'Variação'}{variantSource ? ` · ${variantSource.title}` : ''}</span>}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); void handleCreateVariant(funnel); }}
                        disabled={creating}
                        className="p-1.5 text-gray-500 hover:text-indigo-300 hover:bg-indigo-500/10 rounded-lg transition-colors relative z-10 disabled:cursor-not-allowed disabled:opacity-30"
                        title="Criar variação independente deste ativo"
                      >
                        <CopyPlus className="w-4 h-4 pointer-events-none" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteFunnel(e, funnel)}
                        className="p-1.5 text-gray-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors relative z-10"
                        title="Excluir item"
                      >
                        <Trash2 className="w-4 h-4 pointer-events-none" />
                      </button>
                    </div>

                    <h3 className="text-lg font-bold text-white group-hover:text-indigo-400 transition-colors line-clamp-1 mb-2">
                      {funnel.title}
                    </h3>
                    <p className="text-xs text-gray-400 line-clamp-2 mb-6">
                      {funnel.description || 'Sem descrição cadastrada.'}
                    </p>
                    {(funnel.linkedOfferTitle || funnel.businessNiche || funnel.acquisitionChannels?.length) && <div className="mb-4 flex flex-wrap gap-1.5">{funnel.linkedOfferTitle && <span className="rounded-full border border-indigo-400/20 bg-indigo-400/10 px-2 py-1 text-[10px] text-indigo-200">{funnel.linkedOfferTitle}</span>}{funnel.businessNiche && <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] text-gray-300">{funnel.businessNiche}</span>}{funnel.acquisitionChannels?.slice(0, 3).map(channel => <span key={channel} className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] text-gray-400">{channel}</span>)}</div>}

                    {/* Resumo dos Nós ou Métricas */}
                    {isVSL ? (
                      <div className="grid grid-cols-2 gap-2 p-3 bg-black/40 rounded-2xl border border-white/5 mb-6 text-center">
                        <div>
                          <span className="text-[10px] text-gray-500 block uppercase font-bold">Blocos de Copy</span>
                          <span className="text-sm font-black text-rose-400">{funnel.vslData?.blocks?.length || DEFAULT_VSL_BLOCKS.length}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-500 block uppercase font-bold">Duração Estimada</span>
                          <span className="text-sm font-black text-emerald-400">
                            ~{Math.round((funnel.vslData?.estimatedDurationSeconds || 215) / 60)} min
                          </span>
                        </div>
                      </div>
                    ) : isPageQuiz ? (
                      <div className="grid grid-cols-2 gap-2 p-3 bg-black/40 rounded-2xl border border-white/5 mb-6 text-center">
                        <div>
                          <span className="text-[10px] text-gray-500 block uppercase font-bold">
                            {funnel.category === 'quiz_funnel' ? 'Passos do Quiz' : 'Dobras da Página'}
                          </span>
                          <span className="text-sm font-black text-indigo-400">
                            {funnel.pageQuizData?.sections?.length || 5}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-500 block uppercase font-bold">Simulador</span>
                          <span className="text-sm font-black text-purple-400">Interativo 📱</span>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2 p-3 bg-black/40 rounded-2xl border border-white/5 mb-6 text-center">
                        <div>
                          <span className="text-[10px] text-gray-500 block uppercase font-bold">Etapas</span>
                          <span className="text-sm font-black text-white">{nodeCount}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-500 block uppercase font-bold">Canais</span>
                          <span className="text-sm font-black text-cyan-400">{trafficNodes.length}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-500 block uppercase font-bold">Ofertas</span>
                          <span className="text-sm font-black text-emerald-400">{offerNodes.length}</span>
                        </div>
                      </div>
                    )}

                    {observed && <div className="mb-6 rounded-2xl border border-teal-400/15 bg-teal-400/[0.04] p-3"><span className="mb-2 block text-[9px] font-bold uppercase tracking-wider text-teal-300">Dados observados · {observed.periodStart} a {observed.periodEnd}</span><div className="grid grid-cols-3 gap-2 text-center"><div><small className="block text-[9px] text-gray-500">Visitas</small><b className="text-xs text-white">{realVisits.toLocaleString('pt-BR')}</b></div><div><small className="block text-[9px] text-gray-500">Vendas</small><b className="text-xs text-white">{realPurchases.toLocaleString('pt-BR')}</b></div><div><small className="block text-[9px] text-gray-500">Receita</small><b className="text-xs text-white">{(realRevenueCents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</b></div></div></div>}
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-white/10 text-xs text-gray-400">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-gray-500" />
                      {funnel.updatedAt ? format(timestampToDate(funnel.updatedAt), "dd 'de' MMM", { locale: ptBR }) : 'Recente'}
                    </span>
                    <span className="font-semibold text-indigo-400 group-hover:translate-x-1 transition-transform flex items-center gap-1">
                      {isVSL ? 'Abrir VSL' : isPageQuiz ? 'Abrir Editor' : 'Abrir Quadro'} <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Modal de Templates de 1-Clique */}
        {isTemplateModalOpen && (
          <div onMouseDown={event => { if (event.target === event.currentTarget) setIsTemplateModalOpen(false); }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
            <div className="bg-[#0b1222] border border-white/10 rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
              
              <div className="p-6 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
                <div>
                  <h3 className="text-xl font-black text-white flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-400" />
                    Galeria de Templates de Funis & Orquestração
                  </h3>
                  <p className="text-xs text-gray-400">
                    Use um modelo como ponto de partida para estruturar aquisição, conversão e pós-venda.
                  </p>
                </div>
                <button
                  onClick={() => setIsTemplateModalOpen(false)}
                  className="p-2 text-gray-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 overflow-y-auto custom-scrollbar grid grid-cols-1 md:grid-cols-2 gap-4">
                {MARKET_FUNNEL_TEMPLATES.filter(template => template.category !== 'b2b').map(template => (
                  <div
                    key={template.id}
                    className="p-5 rounded-2xl bg-white/[0.02] hover:bg-white/[0.05] border border-white/10 hover:border-indigo-500/50 transition-all flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                          {template.badge}
                        </span>
                        <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] font-semibold text-slate-400">Modelo editável</span>
                      </div>

                      <h4 className="text-base font-bold text-white group-hover:text-indigo-400 transition-colors mb-2">
                        {template.title}
                      </h4>
                      <p className="text-xs text-gray-400 line-clamp-3 mb-4">
                        {template.description}
                      </p>

                      <div className="flex items-center gap-2 mb-4">
                        <span className="px-2 py-1 bg-black/40 rounded-lg text-[10px] text-gray-400 border border-white/5">
                          {template.nodes.length} Blocos
                        </span>
                        <span className="px-2 py-1 bg-black/40 rounded-lg text-[10px] text-gray-400 border border-white/5">
                          {template.connections.length} Conexões
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleUseTemplate(template)}
                      disabled={creating}
                      className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-indigo-600/30 flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <Rocket className="w-3.5 h-3.5" />
                      Clonar este Template
                    </button>
                  </div>
                ))}
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
