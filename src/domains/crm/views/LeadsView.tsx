import React, { useState } from 'react';
import { useCRM } from '@crm';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { LeadDirectory19 } from './LeadDirectory19';
import { useAuth } from '@auth';
import { Lead, LeadStatus } from '@/types';
import { Plus, DollarSign, Target, UserPlus, Search, TrendingUp, Users, Kanban, List } from 'lucide-react';
import { useLeads } from '@/hooks/useLeads';
import { LeadCard } from '@crm/components/leads/LeadCard';
import { LeadFormModal } from '@crm/components/leads/LeadFormModal';
import { HubSelect } from '@/shared/components/HubSelect';

const LEAD_COLUMNS: { status: LeadStatus; label: string; color: string; bgColor: string }[] = [
  { status: 'Novo', label: 'Novo', color: 'text-blue-400', bgColor: 'bg-blue-500/10 border-blue-500/20' },
  { status: 'Em Contato', label: 'Em Contato', color: 'text-cyan-400', bgColor: 'bg-cyan-500/10 border-cyan-500/20' },
  { status: 'Negociação', label: 'Negociação', color: 'text-purple-400', bgColor: 'bg-purple-500/10 border-purple-500/20' },
  { status: 'Convertido', label: 'Convertido', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10 border-emerald-500/20' },
  { status: 'Perdido', label: 'Perdido', color: 'text-red-400', bgColor: 'bg-red-500/10 border-red-500/20' },
];

const LEAD_SOURCES = ['Indicação', 'Google Ads', 'Tráfego Orgânico', 'Prospecção Manual', 'Instagram', 'WhatsApp Direto', 'Parceiro'];

const emptyForm = { 
  name: '', whatsapp: '', email: '', leadSource: '', 
  estimatedValue: '', notes: '', plan: '', niche: '', 
  nextFollowUp: '', assignedTo: '',
  tagIds: Array<string>()
};

export default function LeadsView() {
  const { user } = useAuth();
  const {
    leads,
    stats,
    tags,
    teamProfiles,
    userProfile,
    searchTerm,
    setSearchTerm,
    filterSource,
    setFilterSource,
    filterTag,
    setFilterTag,
    leadFilter,
    setLeadFilter,
    handleSaveLead,
    handleMoveLead,
    handleDeleteLead,
    handleCleanup,
    orgRoles
  } = useLeads();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState(emptyForm);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [draggedLead, setDraggedLead] = useState<Lead | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<LeadStatus | null>(null);
  const {effectiveOrgId}=useCRM();
  const scope=JSON.stringify(['crm.list19',effectiveOrgId,user?.uid]);
  const masked=useHubPrivacy();
  const [preferredView,setViewMode]=useState<'kanban'|'list'>(()=>window.matchMedia('(max-width: 760px)').matches?'list':'kanban');
  const viewMode=masked?'list':preferredView;
  const [saveState,setSaveState]=useState('');
  function saveFilters(){
    try{
      localStorage.setItem(scope,JSON.stringify({filterSource,filterTag,leadFilter,preferredView}));
      setSaveState('Filtros salvos neste navegador');
    }catch{setSaveState('Armazenamento indisponível')}
  }
  function restoreFilters(){
    try{
      const data=JSON.parse(localStorage.getItem(scope)||'null');
      if(!data){setSaveState('Nenhum filtro salvo');return}
      setSearchTerm('');
      setFilterSource(LEAD_SOURCES.includes(data.filterSource)?data.filterSource:'all');
      setFilterTag(tags.some(t=>t.id===data.filterTag)?data.filterTag:'all');
      setLeadFilter(data.leadFilter==='mine'?'mine':'all');
      setViewMode(data.preferredView==='kanban'?'kanban':'list');
      setSaveState('Filtros restaurados');
    }catch{setSaveState('Não foi possível recuperar os filtros')}
  }

  const openEditModal = (lead: Lead) => {
    setEditingLead(lead);
    setFormData({
      name: lead.name, whatsapp: lead.whatsapp, email: lead.email || '',
      leadSource: lead.leadSource || '', estimatedValue: lead.estimatedValue?.toString() || '',
      notes: lead.notes || '', plan: lead.plan || '', niche: lead.niche || '',
      nextFollowUp: lead.nextFollowUp ? new Date(lead.nextFollowUp).toISOString().split('T')[0] : '',
      assignedTo: lead.assignedTo || '',
      tagIds: lead.tagIds || []
    });
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    const success = await handleSaveLead(formData, editingLead);
    if (success) {
      setIsModalOpen(false);
      setEditingLead(null);
      setFormData(emptyForm);
    }
  };

  const onDrop = async (status: LeadStatus) => {
    if (draggedLead && draggedLead.status !== status) {
      await handleMoveLead(draggedLead, status);
    }
    setDraggedLead(null);
    setDragOverColumn(null);
  };

  return (
    <div className="h-full min-w-0 flex flex-col overflow-y-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-xl">
              <Target className="w-6 h-6 text-blue-400" />
            </div>
            Pipeline de Vendas
          </h1>
          <p className="text-gray-400 text-sm mt-1">Gerencie seus leads e oportunidades de negócio</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex bg-black/20 p-1 rounded-xl border border-white/5">
            <button 
              onClick={() => setViewMode('kanban')}
              className={`p-2 rounded-lg transition-all ${viewMode === 'kanban' ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}
              disabled={masked} aria-pressed={viewMode==='kanban'} title="Quadro Kanban"
            >
              <Kanban size={18} />
            </button>
            <button 
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}
              aria-pressed={viewMode==='list'} title="Lista Detalhada"
            >
              <List size={18} />
            </button>
          </div>
          <div className="flex bg-white/5 border border-white/10 p-1 rounded-xl">
             <button 
                onClick={() => setLeadFilter('all')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${leadFilter === 'all' ? 'bg-blue-500 text-white shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
             >
                Todos
             </button>
             <button 
                onClick={() => setLeadFilter('mine')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${leadFilter === 'mine' ? 'bg-blue-500 text-white shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
             >
                Minhas Oportunidades
             </button>
          </div>
          <button
            onClick={() => { setFormData(emptyForm); setEditingLead(null); setIsModalOpen(true); }}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white font-medium rounded-xl transition-all shadow-lg"
          >
            <Plus className="w-5 h-5" /> Novo Lead
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="hub-metric-grid grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="hub-metric-tile">
          <div className="flex items-center gap-2 mb-2">
            <span data-hub-metric-icon="true"><Users className="w-4 h-4" /></span>
            <span data-hub-metric-label="true">Leads Ativos</span>
          </div>
          <p data-hub-metric-value="true">{stats.activeCount}</p>
          <button data-hub-metric-note="true" onClick={handleCleanup} className="mt-2 text-[10px] text-blue-400 hover:text-blue-300 underline font-medium">Sincronizar Banco</button>
        </div>
        <div className="hub-metric-tile">
          <div className="flex items-center gap-2 mb-2">
            <span data-hub-metric-icon="true"><TrendingUp className="w-4 h-4" /></span>
            <span data-hub-metric-label="true">Taxa Conversão</span>
          </div>
          <p data-hub-metric-value="true">{stats.conversionRate}%</p>
        </div>
        <div className="hub-metric-tile">
          <div className="flex items-center gap-2 mb-2">
            <span data-hub-metric-icon="true"><DollarSign className="w-4 h-4" /></span>
            <span data-hub-metric-label="true">Valor Pipeline</span>
          </div>
          <p data-hub-metric-value="true">{masked?'••••':'R$ '+stats.totalPipelineValue.toLocaleString('pt-BR')}</p>
        </div>
        <div className="hub-metric-tile">
          <div className="flex items-center gap-2 mb-2">
            <span data-hub-metric-icon="true"><UserPlus className="w-4 h-4" /></span>
            <span data-hub-metric-label="true">Novos (Mês)</span>
          </div>
          <p data-hub-metric-value="true">{stats.thisMonthCount}</p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-wrap gap-3 mb-2 items-center">
        <div className="grow basis-56 min-w-0">
          <div className="w-full">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 z-10" />
              <input
                type="text"
                placeholder="Buscar por nome ou WhatsApp..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white outline-none text-sm focus:ring-2 focus:ring-blue-500/50"
              />
            </div>
          </div>
        </div>

        <HubSelect
          aria-label="Origem do lead" value={filterSource}
          onChange={(e) => setFilterSource(e.target.value || 'all')} 
          className="min-w-[180px] px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 appearance-none cursor-pointer"
        >
          <option value="all" className="bg-neutral-950 text-white">Todas as Origens</option>
          {LEAD_SOURCES.map(s => (
            <option key={s} value={s} className="bg-neutral-950 text-white">{s}</option>
          ))}
        </HubSelect>

        <HubSelect
          aria-label="Etiqueta do lead" value={filterTag}
          onChange={(e) => setFilterTag(e.target.value || 'all')} 
          className="min-w-[180px] px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 appearance-none cursor-pointer"
        >
          <option value="all" className="bg-neutral-950 text-white">Todas as Tags</option>
          {tags.map(tag => (
            <option key={tag.id} value={tag.id} className="bg-neutral-950 text-white">{tag.name}</option>
          ))}
        </HubSelect>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3 text-xs">
        <button onClick={saveFilters} className="py-2 text-primary-400">Salvar filtros</button>
        <button onClick={restoreFilters} className="py-2">Restaurar filtros</button>
        <button onClick={()=>{setSearchTerm('');setLeadFilter('all');setFilterSource('all');setFilterTag('all');setSaveState('')}} className="py-2">Limpar</button>
        <span role="status">{saveState}</span>
      </div>
      {/* Kanban Board or List Table */}
      {viewMode === 'kanban' ? (
        <div className="flex-1 min-h-72 overflow-x-auto pb-4">
          <div className="flex gap-4 min-w-max h-full">
            {LEAD_COLUMNS.map((col) => {
              const columnLeads = leads.filter(l => l.status?.toLowerCase() === col.status.toLowerCase());
              const isOver = dragOverColumn === col.status;
              return (
                <div
                  key={col.status}
                  className={`w-[280px] flex flex-col rounded-2xl border transition-all ${isOver ? 'border-blue-500/50 bg-blue-500/5' : 'border-white/10 bg-white/[0.02]'}`}
                  onDragOver={(e) => { e.preventDefault(); setDragOverColumn(col.status); }}
                  onDragLeave={() => setDragOverColumn(null)}
                  onDrop={(e) => { e.preventDefault(); onDrop(col.status); }}
                >
                  <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
                    <h3 className={`font-semibold text-sm ${col.color}`}>{col.label}</h3>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${col.bgColor} ${col.color}`}>{columnLeads.length}</span>
                  </div>
                  <div className="flex-1 p-3 space-y-3 overflow-y-auto max-h-[max(14rem,calc(100dvh-420px))] custom-scrollbar">
                    {columnLeads.map((lead) => (
                      <LeadCard 
                        key={lead.id} 
                        lead={lead} 
                        isDragged={draggedLead?.id === lead.id}
                        tags={tags}
                        onDragStart={setDraggedLead}
                        onDragEnd={() => { setDraggedLead(null); setDragOverColumn(null); }}
                        onClick={openEditModal}
                      />
                    ))}
                    {columnLeads.length === 0 && <div className="text-center py-8 text-gray-600 text-xs">Nenhum lead</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="pb-4">
          {leads.length > 0 ? (
            <LeadDirectory19 key={JSON.stringify([scope,filterTag,filterSource,leadFilter,searchTerm])}
              masked={masked} leads={leads} onEdit={openEditModal} onDelete={handleDeleteLead}
              owner={lead=>teamProfiles.find(profile=>profile.uid===lead.assignedTo)?.displayName||'Sem atribuição'}
              color={lead=>LEAD_COLUMNS.find(c=>c.status.toLowerCase()===lead.status?.toLowerCase())?.color}
            />
          ) : (
            <div className="py-20 flex flex-col items-center justify-center text-center opacity-65">
              <div className="p-6 bg-black/20 rounded-full mb-4 border border-white/5">
                <Target size={40} className="text-gray-600" />
              </div>
              <h3 className="text-lg font-bold text-white mb-1">Nenhum lead encontrado</h3>
              <p className="text-xs text-gray-500 max-w-sm">Tente redefinir seus filtros ou buscar por outro termo.</p>
            </div>
          )}
        </div>
      )}

      <LeadFormModal 
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingLead(null); }}
        editingLead={editingLead}
        formData={formData}
        setFormData={setFormData}
        tags={tags}
        teamProfiles={teamProfiles}
        userProfile={userProfile}
        user={user}
        effectiveOrgId={(userProfile as any)?.orgId || ''}
        onSave={handleSave}
        orgRoles={orgRoles}
      />
    </div>
  );
}

