import { ChevronDown, ChevronLeft, ChevronRight, Layers, Plus, Search } from 'lucide-react';
import { FUNNEL_BLOCK_CATALOG, type BlockMeta } from '../../constants/funnelTemplates';
import type { FunnelProductCategory } from '@/types';
import { FunnelNodeIcon } from './FunnelNodeIcon';

const blockCategories = [
  { id: 'journey', label: '🧭 Jornada do Cliente', matches: (block: BlockMeta) => block.type === 'journey' },
  { id: 'icp', label: '🎯 Perfil de Público (ICP)', matches: (block: BlockMeta) => block.type === 'icp' },
  { id: 'note', label: '📝 Anotações & Post-its', matches: (block: BlockMeta) => block.type === 'note' },
  { id: 'partnerships', label: '🤝 Parcerias & Colaborações', matches: (block: BlockMeta) => ['influencer_partner', 'partners', 'partner_onboarding', 'co_marketing_campaign', 'referral_program'].includes(block.subType) },
  { id: 'traffic', label: '🚀 Tráfego & Aquisição', matches: (block: BlockMeta) => block.type === 'traffic' && !['influencer_partner', 'partners', 'co_marketing_campaign'].includes(block.subType) },
  { id: 'page', label: '📄 Páginas & Etapas Web', matches: (block: BlockMeta) => block.type === 'page' },
  { id: 'offer', label: '💰 Ofertas & Monetização', matches: (block: BlockMeta) => block.type === 'offer' && !block.subType.startsWith('affiliate_') },
  { id: 'affiliate', label: '🛍️ Produtos Afiliados', matches: (block: BlockMeta) => block.subType.startsWith('affiliate_') },
  { id: 'content', label: '🎬 Conteúdo & Medição', matches: (block: BlockMeta) => ['content_creation', 'multichannel_distribution', 'utm_tracking', 'conversion_tracking', 'ab_test'].includes(block.subType) },
  { id: 'support', label: '💬 Atendimento & Suporte', matches: (block: BlockMeta) => ['support_ticket', 'live_chat', 'presale_support', 'digital_delivery', 'customer_retention'].includes(block.subType) },
  { id: 'automation', label: '⚡ E-mail & Automações', matches: (block: BlockMeta) => block.type === 'automation' && !['content_creation', 'multichannel_distribution', 'utm_tracking', 'conversion_tracking', 'ab_test', 'presale_support', 'live_chat'].includes(block.subType) },
  { id: 'cs', label: '💎 Pós-venda & Relacionamento', matches: (block: BlockMeta) => block.type === 'cs' && !['support_ticket', 'digital_delivery', 'customer_retention', 'partner_onboarding', 'referral_program'].includes(block.subType) },
];

interface FunnelBlockLibraryProps {
  isOpen: boolean;
  search: string;
  openCategories: Readonly<Record<string, boolean>>;
  onOpenChange(open: boolean): void;
  onSearchChange(search: string): void;
  onToggleCategory(category: string): void;
  onAddBlock(block: BlockMeta, category?: FunnelProductCategory): void;
}

export function FunnelBlockLibrary({
  isOpen, search, openCategories, onOpenChange, onSearchChange, onToggleCategory, onAddBlock,
}: FunnelBlockLibraryProps) {
  return (
    <>
      <div
        inert={!isOpen}
        className={`absolute left-0 top-0 bottom-0 z-20 w-72 max-w-[calc(100vw-1rem)] bg-[#090e1c]/95 border-r border-white/10 backdrop-blur-2xl flex flex-col transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
          <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-400" />
            Biblioteca de Blocos
          </h3>
          <button
            onClick={() => onOpenChange(false)}
            className="p-1 text-gray-400 hover:text-white rounded-lg hover:bg-white/10"
            title="Fechar biblioteca"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Barra de Busca de Blocos */}
        <div className="p-3 border-b border-white/10 bg-white/[0.01]">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar blocos..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Lista de Blocos por Categoria */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4 custom-scrollbar">
          <section className="space-y-2"><h3 className="text-[11px] font-bold uppercase text-teal-200">Produtos cadastrados</h3>
            {([['physical', 'Produto físico'], ['digital', 'Produto digital'], ['affiliate', 'Produto afiliado']] as const).filter(([, label]) => !search || label.toLowerCase().includes(search.toLowerCase())).map(([kind, label]) => {
              const template = FUNNEL_BLOCK_CATALOG.find(block => block.subType === (kind === 'affiliate' ? 'affiliate_product' : 'front_end'))!;
              return <button key={kind} type="button" onClick={() => onAddBlock({...template, name:label}, kind)} className="flex w-full items-center justify-between rounded-xl border border-teal-300/15 bg-teal-300/5 p-3 text-left text-xs text-teal-100">{label}<Plus size={13}/></button>;
            })}
          </section>
          {blockCategories.filter(category => category.id !== 'affiliate').map(category => {
            const blocks = FUNNEL_BLOCK_CATALOG.filter(b => {
              const matchesCat = category.matches(b) && b.subType !== 'front_end';
              const desc = b.strategicGuide?.description || '';
              const matchesSearch = !search ||
                b.name.toLowerCase().includes(search.toLowerCase()) ||
                desc.toLowerCase().includes(search.toLowerCase());
              return matchesCat && matchesSearch;
            });

            if (blocks.length === 0) return null;

            const isOpen = openCategories[category.id] !== false;

            return (
              <div key={category.id} className="rounded-xl border border-white/5 bg-white/[0.01] overflow-hidden transition-all">
                <button
                  onClick={() => onToggleCategory(category.id)}
                  className="w-full flex items-center justify-between p-2 px-2.5 hover:bg-white/[0.04] text-left transition-colors group cursor-pointer"
                >
                  <span className="text-[11px] font-black text-gray-300 group-hover:text-white uppercase tracking-wider flex items-center gap-1.5 truncate">
                    {category.label}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0 ml-1">
                    <span className="text-[9px] font-bold text-gray-500 bg-white/5 px-1.5 py-0.5 rounded-md">
                      {blocks.length}
                    </span>
                    <ChevronDown className={`w-3.5 h-3.5 text-gray-400 group-hover:text-white transition-transform duration-200 ${
                      isOpen ? 'rotate-0' : '-rotate-90'
                    }`} />
                  </div>
                </button>

                {isOpen && (
                  <div className="p-2 pt-0 space-y-1.5">
                    {blocks.map(block => (
                      <button
                        key={block.subType}
                        onClick={() => onAddBlock(block)}
                        className="w-full p-2 rounded-xl bg-white/[0.02] hover:bg-white/[0.07] border border-white/5 hover:border-indigo-500/40 text-left transition-colors group flex items-start gap-2.5"
                      >
                        <div className={`p-1.5 rounded-lg border shrink-0 ${block.badgeColor}`}>
                          <FunnelNodeIcon name={block.iconName} size={14} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="text-xs font-bold text-gray-200 group-hover:text-white block truncate">
                            {block.name}
                          </span>
                          <span className="text-[10px] text-gray-500 block truncate">
                            {block.strategicGuide.description}
                          </span>
                        </div>
                        <Plus className="w-3.5 h-3.5 text-gray-500 group-hover:text-indigo-400 mt-1 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Botão flutuante para reabrir a Biblioteca caso esteja fechada */}
      {!isOpen && (
        <button
          onClick={() => onOpenChange(true)}
          className="absolute left-4 top-4 z-20 px-3 py-2 bg-[#090e1c]/90 border border-white/10 rounded-xl text-xs font-bold text-gray-300 hover:text-white hover:bg-indigo-600 transition-all shadow-xl flex items-center gap-2 backdrop-blur-xl"
        >
          <Layers className="w-4 h-4 text-indigo-400" />
          <span>Biblioteca</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      )}
    </>
  );
}
