import { FunnelVisitors } from './FunnelVisitors';
import type { Dispatch, SetStateAction } from 'react';
import { Check, CheckCircle2, ExternalLink, Eye, GitFork, Layers, Plus, Save, Smile, Sparkles, Target, Trash2, Video, X } from 'lucide-react';
import { toast } from 'sonner';
import type { FunnelDataSource, FunnelBlueprint, FunnelChecklistItem, FunnelNode, ICP } from '@/types';
import { FUNNEL_BLOCK_CATALOG, type BlockMeta } from '../../constants/funnelTemplates';
import { EMOTION_MAP } from './appearance';
import { FunnelDataBindingEditor } from './FunnelDataBindingEditor';
import { resolveFunnelNode } from '../data/resolveFunnelData';
import type { useFunnelDataCatalog } from '../hooks/useFunnelDataCatalog';
import { FunnelNodeIcon } from './FunnelNodeIcon';
import { HubSelect } from '@/shared/components/HubSelect';

export type FunnelInspectorTab = 'data' | 'config' | 'guide' | 'checklist';

interface FunnelNodeInspectorProps {
  activeNode: FunnelNode | null;
  dataCatalog?: ReturnType<typeof useFunnelDataCatalog>;
  loadedSources?: ReadonlySet<FunnelDataSource>;
  availableFunnels: readonly FunnelBlueprint[];
  icps: readonly ICP[];
  isOpen: boolean;
  tab: FunnelInspectorTab;
  newChecklistText: string;
  onChecklistTextChange(text: string): void;
  onTabChange(tab: FunnelInspectorTab): void;
  onDraftChange: Dispatch<SetStateAction<FunnelNode | null>>;
  onUpdateField<Field extends keyof FunnelNode>(field: Field, value: FunnelNode[Field]): void;
  onInspectSubFunnel(funnelId?: string): void;
  onSave(): void;
  onCancel(): void;
}

export function FunnelNodeInspector({
  activeNode, dataCatalog, loadedSources, availableFunnels, icps, isOpen, tab, newChecklistText, onChecklistTextChange, onTabChange,
  onDraftChange, onUpdateField, onInspectSubFunnel, onSave, onCancel,
}: FunnelNodeInspectorProps) {
  if (!activeNode) return null;
  const projection = resolveFunnelNode(activeNode, dataCatalog?.records || [], loadedSources);
  const displayed = dataCatalog ? projection.node : activeNode;
  const bound = projection.bindingState !== 'unbound';
  const activeNodeMeta = FUNNEL_BLOCK_CATALOG.find(block => block.subType === activeNode.subType);

  const handleAddChecklistItem = () => {
    if (!newChecklistText.trim()) return;
    const newItem: FunnelChecklistItem = {
      id: `chk-${Date.now()}`,
      text: newChecklistText.trim(),
      done: false
    };
    const currentList = activeNode.checklist || [];
    onUpdateField('checklist', [...currentList, newItem]);
    onChecklistTextChange('');
  };

  const handleToggleChecklistItem = (id: string, done: boolean) => {
    const currentList = activeNode.checklist || [];
    const updated = currentList.map(item => item.id === id ? { ...item, done } : item);
    onUpdateField('checklist', updated);
  };

  const handleDeleteChecklistItem = (id: string) => {
    const currentList = activeNode.checklist || [];
    const updated = currentList.filter(item => item.id !== id);
    onUpdateField('checklist', updated);
  };

  const handleLoadTemplateChecklist = (activeNodeMeta?: BlockMeta) => {
    if (!activeNodeMeta?.checklist) return;
    const templateItems: FunnelChecklistItem[] = activeNodeMeta.checklist.map((task, i) => ({
      id: `chk-${Date.now()}-${i}`,
      text: task,
      done: false
    }));
    onUpdateField('checklist', templateItems);
    toast.success('Checklist padrão carregado com sucesso!');
  };

  return (
    <div inert={!isOpen} className={`absolute right-0 top-0 bottom-0 z-20 w-80 lg:w-96 max-w-[calc(100vw-1rem)] bg-[#090e1c]/95 border-l border-white/10 backdrop-blur-2xl flex flex-col transition-transform duration-300 ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>
      {/* Cabeçalho do Inspetor */}
      <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded-lg border ${activeNodeMeta?.badgeColor || 'bg-white/5 text-white'}`}>
            <FunnelNodeIcon name={activeNodeMeta?.iconName || 'Layers'} size={16} />
          </div>
          <div>
            <h3 className="text-xs font-black text-white uppercase tracking-wider">Configuração da Etapa</h3>
            <span className="text-[10px] text-gray-400">{activeNode.type}</span>
          </div>
        </div>
        <button onClick={onCancel} className="p-1 text-gray-400 hover:text-white rounded-lg hover:bg-white/10">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Abas do Inspetor */}
      <div className="flex border-b border-white/10 bg-black/40 text-xs">
        {dataCatalog && <button type="button" onClick={() => onTabChange('data')} className={`flex-1 py-2.5 font-bold transition-colors ${tab === 'data' ? 'border-b-2 border-teal-400 bg-white/[0.02] text-teal-200' : 'text-gray-400 hover:text-white'}`}>Dados vinculados</button>}
        <button
          onClick={() => onTabChange('config')}
          className={`flex-1 py-2.5 font-bold transition-colors ${tab === 'config' ? 'text-indigo-400 border-b-2 border-indigo-500 bg-white/[0.02]' : 'text-gray-400 hover:text-white'}`}
        >
          Configuração
        </button>
        <button
          onClick={() => onTabChange('checklist')}
          className={`flex-1 py-2.5 font-bold transition-colors ${tab === 'checklist' ? 'text-indigo-400 border-b-2 border-indigo-500 bg-white/[0.02]' : 'text-gray-400 hover:text-white'}`}
        >
          Tarefas ({activeNode.checklist?.filter(c => c.done).length || 0}/{activeNode.checklist?.length || 0})
        </button>
        <button
          onClick={() => onTabChange('guide')}
          className={`flex-1 py-2.5 font-bold transition-colors ${tab === 'guide' ? 'text-indigo-400 border-b-2 border-indigo-500 bg-white/[0.02]' : 'text-gray-400 hover:text-white'}`}
        >
          Guia Tático
        </button>
      </div>

      {projection.record && <div className="flex items-center gap-3 border-b border-white/10 bg-teal-300/[0.03] px-4 py-3">
        {projection.record.imageUrl && <img src={projection.record.imageUrl} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" onError={event=>{event.currentTarget.hidden=true;}}/>}
        <div className="min-w-0"><p className="truncate text-xs font-semibold text-white">{projection.record.title}</p><p className="truncate text-[10px] text-teal-300">{projection.record.planLabel || 'Cadastro vinculado'}</p></div>
      </div>}
      {/* Conteúdo do Inspetor */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">

        {tab === 'data' && projection.bindingState==='linked' && activeNode.dataBinding?.source==='offers' && <FunnelVisitors productId={activeNode.dataBinding.id}/>}
        {tab === 'data' && dataCatalog && <FunnelDataBindingEditor node={activeNode} records={dataCatalog.records} loadedSources={loadedSources || new Set()} errors={dataCatalog.errors} truncatedSources={dataCatalog.truncatedSources} onDraftChange={onDraftChange} onInspectSubFunnel={onInspectSubFunnel}/>}
        {tab === 'config' && (
          <>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-gray-400 uppercase">Nome da Etapa</label>
              <input
                type="text"
                value={displayed.label}
                readOnly={bound}
                onChange={(e) => onUpdateField('label', e.target.value)}
                className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-gray-400 uppercase">Objetivo da Etapa</label>
              <input
                type="text"
                value={displayed.subtitle || ''}
                readOnly={bound}
                onChange={(e) => onUpdateField('subtitle', e.target.value)}
                placeholder="Ex: Qualificar lead ou ofertar bump"
                className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {(activeNode.type === 'traffic' || activeNode.type === 'page' || activeNode.type === 'offer') && <div className="rounded-2xl border border-indigo-500/15 bg-indigo-500/[0.04] p-3 space-y-3">
              <p className="text-[10px] font-black uppercase tracking-wider text-indigo-200">Parâmetros da projeção</p>
              <label className="block space-y-1"><span className="text-[10px] text-gray-400">{activeNode.type === 'traffic' ? 'Taxa estimada de clique para o próximo passo (%)' : activeNode.type === 'offer' ? 'Conversão esperada da oferta (%)' : 'Conversão esperada da página (%)'}</span><input type="number" min="0" max="100" step="0.1" value={activeNode.conversionRate ?? ''} onChange={event => onUpdateField('conversionRate', event.target.value === '' ? undefined : Math.min(100, Math.max(0, Number(event.target.value) || 0)))} placeholder="A definir" className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white placeholder:text-slate-600"/></label>
              {activeNode.type === 'traffic' && <label className="block space-y-1"><span className="text-[10px] text-gray-400">Custo por clique (R$) · deixe 0 para orgânico</span><input type="number" min="0" step="0.01" value={activeNode.costPerClick ?? ''} onChange={event => onUpdateField('costPerClick', event.target.value === '' ? undefined : Math.max(0, Number(event.target.value) || 0))} placeholder="0,00" className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white placeholder:text-slate-600"/></label>}
              {activeNode.type === 'offer' && <>
                <label className="block space-y-1"><span className="text-[10px] text-gray-400">Preço do produto / oferta (R$)</span><input type="number" min="0" step="0.01" readOnly={bound} value={displayed.price ?? ''} onChange={event => onUpdateField('price', event.target.value === '' ? undefined : Math.max(0, Number(event.target.value) || 0))} placeholder="Informe o preço" className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white placeholder:text-slate-600"/></label>
                {(activeNode.subType.startsWith('affiliate_') || activeNode.productCategory === 'affiliate') && <><label className="block space-y-1"><span className="text-[10px] text-gray-400">Comissão do afiliado (%)</span><input type="number" min="0" max="100" step="0.1" readOnly={bound} value={displayed.commissionRate ?? ''} onChange={event => onUpdateField('commissionRate', event.target.value === '' ? undefined : Math.min(100, Math.max(0, Number(event.target.value) || 0)))} placeholder="A definir" className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white placeholder:text-slate-600"/></label><label className="block space-y-1"><span className="text-[10px] text-gray-400">Link de afiliado</span><input type="url" readOnly={bound} value={displayed.affiliateLink || ''} onChange={event => onUpdateField('affiliateLink', event.target.value)} placeholder="https://…" className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white placeholder:text-slate-600"/></label></>}
              </>}
              <p className="text-[9px] text-slate-500">As projeções dependem desses valores e continuam separadas dos dados observados.</p>
            </div>}

            {!dataCatalog && activeNode.subType === 'icp_persona' && (
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl space-y-3">
                <label className="text-[11px] font-black text-amber-300 uppercase flex items-center gap-1.5">
                  <Target size={14} /> Selecionar ICP do CRM
                </label>
                <HubSelect
                  value={activeNode.icpId || ''}
                  onChange={(e) => {
                    const icpId = e.target.value;
                    const targetICP = icps.find(i => i.id === icpId);
                    onDraftChange(prev => prev ? {
                      ...prev,
                      icpId,
                      label: targetICP ? targetICP.name : 'Perfil ICP',
                      subtitle: targetICP ? `${targetICP.targetType || 'B2C'} • ${targetICP.niche || 'Geral'}` : ''
                    } : null);
                  }}
                  className="w-full px-3 py-2 bg-black/60 border border-amber-500/30 rounded-xl text-xs text-amber-200 focus:outline-none focus:border-amber-400"
                >
                  <option value="">-- Escolha um Perfil ICP --</option>
                  {icps.map(icp => (
                    <option key={icp.id} value={icp.id}>
                      {icp.name} ({icp.targetType || 'B2C'} - {icp.niche || 'Geral'})
                    </option>
                  ))}
                </HubSelect>
              </div>
            )}

            {!dataCatalog && activeNode.subType === 'linked_funnel' && (
              <div className="p-3 bg-indigo-500/10 border border-indigo-500/30 rounded-2xl space-y-3">
                <label className="text-[11px] font-black text-indigo-300 uppercase flex items-center gap-1.5">
                  <GitFork size={14} /> Vincular Funil Operacional do CRM
                </label>
                <HubSelect
                  value={activeNode.linkedFunnelId || ''}
                  onChange={(e) => {
                    const fId = e.target.value;
                    const targetFunnel = availableFunnels.find(f => f.id === fId);
                    onDraftChange(prev => prev ? {
                      ...prev,
                      linkedFunnelId: fId,
                      label: targetFunnel ? `Funil: ${targetFunnel.title}` : prev.label,
                      linkedFunnelTitle: targetFunnel ? targetFunnel.title : '',
                      subtitle: targetFunnel ? (targetFunnel.description || `${targetFunnel.nodes.length} etapas`) : prev.subtitle
                    } : null);
                  }}
                  className="w-full px-3 py-2 bg-black/60 border border-indigo-500/30 rounded-xl text-xs text-indigo-200 focus:outline-none focus:border-indigo-400"
                >
                  <option value="">-- Escolha um Funil do CRM --</option>
                  {availableFunnels.map(f => (
                    <option key={f.id} value={f.id}>
                      {f.title} ({f.nodes?.length || 0} etapas - {f.category})
                    </option>
                  ))}
                </HubSelect>

                {activeNode.linkedFunnelId && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onInspectSubFunnel(activeNode.linkedFunnelId)}
                      className="flex-1 px-3 py-2 bg-indigo-600/40 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Raio-X do Funil</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => window.open(`/funnels/${activeNode.linkedFunnelId}`, '_blank', 'noopener,noreferrer')}
                      className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                      title="Abrir no editor em nova aba"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeNode.subType === 'vsl_page' && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-2xl space-y-2">
                <label className="text-[11px] font-black text-rose-300 uppercase flex items-center gap-1.5">
                  <Video size={14} /> Estúdio de Roteiro de VSL
                </label>
                <p className="text-[10px] text-gray-300">
                  Estruture a narrativa persuasiva, minutagem WPM, hooks A/B e ponto de delay do botão.
                </p>
                <button
                  type="button"
                  onClick={() => window.open(`/funnels`, '_blank', 'noopener,noreferrer')}
                  className="w-full py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-md shadow-rose-600/20"
                >
                  <span>Acessar Estúdio de VSL</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {(activeNode.subType === 'sales_page' || activeNode.subType === 'quiz_page') && (
              <div className="p-3 bg-indigo-500/10 border border-indigo-500/30 rounded-2xl space-y-2">
                <label className="text-[11px] font-black text-indigo-300 uppercase flex items-center gap-1.5">
                  <Layers size={14} /> {activeNode.subType === 'quiz_page' ? 'Construtor de Quiz Interativo' : 'Construtor de Página de Vendas'}
                </label>
                <p className="text-[10px] text-gray-300">
                  {activeNode.subType === 'quiz_page'
                    ? 'Configure as perguntas, mini-VSLs, telas de análise e teste no simulador ao vivo.'
                    : 'Monte as dobras verticais, provas sociais, box de oferta e FAQ.'}
                </p>
                <button
                  type="button"
                  onClick={() => window.open(`/funnels`, '_blank', 'noopener,noreferrer')}
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/20"
                >
                  <span>{activeNode.subType === 'quiz_page' ? 'Acessar Construtor de Quiz' : 'Acessar Construtor de Página'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {activeNode.subType === 'customer_emotion' && (
              <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-2xl space-y-3">
                <label className="text-[11px] font-black text-cyan-300 uppercase flex items-center gap-1.5">
                  <Smile size={14} /> Selecionar Sentimento do Cliente
                </label>
                <div className="grid grid-cols-1 gap-1.5">
                  {Object.entries(EMOTION_MAP).map(([key, info]) => {
                    const isSelectedEmotion = (activeNode.emotionLevel || 'happy') === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onUpdateField('emotionLevel', key as FunnelNode['emotionLevel'])}
                        className={`flex items-center justify-between p-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                          isSelectedEmotion
                            ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 ring-2 ring-cyan-500/30'
                            : 'bg-black/40 border-white/10 text-gray-400 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-base">{info.emoji}</span>
                          <span>{info.label}</span>
                        </div>
                        {isSelectedEmotion && <Check className="w-3.5 h-3.5 text-cyan-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeNode.type === 'journey' && (
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-gray-400 uppercase">Responsável pelo Ponto de Contato</label>
                <input
                  type="text"
                  value={activeNode.touchpointOwner || ''}
                  onChange={(e) => onUpdateField('touchpointOwner', e.target.value)}
                  placeholder="Ex: Closer WhatsApp, Suporte VIP, Tráfego, Automação"
                  className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}

            {activeNode.subType !== 'sticky_note' && activeNode.subType !== 'icp_persona' && activeNode.subType !== 'linked_funnel' && activeNode.subType !== 'customer_emotion' && (
              <>
                {(activeNode.type === 'page' || activeNode.type === 'traffic') && (
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-gray-400 uppercase">URL do destino</label>
                    <input
                      type="url"
                      readOnly={bound} value={displayed.url || ''}
                      onChange={(e) => onUpdateField('url', e.target.value)}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                )}
              </>
            )}
          </>
        )}

        {tab === 'checklist' && (
          <div className="space-y-4">
            {/* Barra de Progresso do Checklist */}
            {(() => {
              const total = activeNode.checklist?.length || 0;
              const doneCount = activeNode.checklist?.filter(c => c.done).length || 0;
              const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
              return (
                <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-gray-300">Progresso da Etapa</span>
                    <span className="text-indigo-400">{doneCount}/{total} concluídas ({pct}%)</span>
                  </div>
                  <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })()}

            {/* Input de Adicionar Nova Tarefa */}
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Adicionar tarefa desta etapa..."
                value={newChecklistText}
                onChange={(e) => onChecklistTextChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddChecklistItem();
                  }
                }}
                className="flex-1 px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={handleAddChecklistItem}
                disabled={!newChecklistText.trim()}
                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:hover:bg-indigo-600 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar</span>
              </button>
            </div>

            {/* Lista de Tarefas */}
            <div className="space-y-1.5">
              {(activeNode.checklist || []).length === 0 ? (
                <div className="p-6 text-center rounded-2xl border border-dashed border-white/10 space-y-3 bg-white/[0.01]">
                  <CheckCircle2 className="w-8 h-8 text-gray-600 mx-auto" />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-gray-300">Nenhuma tarefa cadastrada</p>
                    <p className="text-[10px] text-gray-500">Crie tarefas customizadas acima ou carregue o modelo padrão.</p>
                  </div>
                  {activeNodeMeta?.checklist && activeNodeMeta.checklist.length > 0 && (
                    <button
                      onClick={() => handleLoadTemplateChecklist(activeNodeMeta)}
                      className="px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 hover:text-white border border-indigo-500/30 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Carregar Checklist Padrão ({activeNodeMeta.checklist.length} tarefas)</span>
                    </button>
                  )}
                </div>
              ) : (
                (activeNode.checklist || []).map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                      item.done
                        ? 'bg-emerald-500/5 border-emerald-500/20 text-gray-400'
                        : 'bg-white/[0.02] hover:bg-white/[0.05] border-white/5 text-gray-200'
                    }`}
                  >
                    <label className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={(e) => handleToggleChecklistItem(item.id, e.target.checked)}
                        className="w-4 h-4 rounded border-white/20 bg-black/40 text-indigo-600 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                      />
                      <span className={`text-xs select-none truncate ${item.done ? 'line-through text-gray-500' : ''}`}>
                        {item.text}
                      </span>
                    </label>
                    <button
                      onClick={() => handleDeleteChecklistItem(item.id)}
                      className="p-1 text-gray-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors ml-2 shrink-0"
                      title="Excluir tarefa"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'guide' && activeNodeMeta && (
          <div className="space-y-3 text-xs text-gray-300 bg-white/5 p-3 rounded-xl border border-white/10">
            <h4 className="font-bold text-indigo-400">{activeNodeMeta.strategicGuide.title}</h4>
            <p>{activeNodeMeta.strategicGuide.description}</p>
          </div>
        )}

      </div>

      {/* Rodapé de Ações: Salvar / Cancelar */}
      <div className="p-4 border-t border-white/10 bg-black/40 flex items-center justify-end gap-2">
        <button
          onClick={onCancel}
          className="px-3.5 py-2 bg-white/5 hover:bg-white/10 text-gray-300 rounded-xl text-xs font-bold transition-colors"
        >
          Cancelar
        </button>
        <button
          onClick={onSave}
          className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-500/20 flex items-center gap-1.5"
        >
          <Save className="w-3.5 h-3.5" />
          Salvar Alterações
        </button>
      </div>
    </div>
  );
}
