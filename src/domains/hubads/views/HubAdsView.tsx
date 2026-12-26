import {useProductContext} from '@/shared/context26';
import { attributedLeads } from '../attribution';
import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Megaphone,
  Plus,
  Search,
  Filter,
  RefreshCw,
  Layers,
  HelpCircle,
  AlertCircle,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import { useCreatives } from '../hooks/useCreatives';
import { useLeads } from '@/hooks/queries/useClients';
import { useAuth } from '@auth';
import { useCRMStore } from '@/store/useCRMStore';
import { useCRM } from '@crm';
import { hubadsService } from '../services/hubads.service';
import { CreativeEntity } from '../entities/creative.entity';
import { CreativePreview } from '../components/CreativePreview';
import { HubAdsStats } from '../components/HubAdsStats';
import { CreativeCard } from '../components/CreativeCard';
import { CreativeModal } from '../components/CreativeModal';
import { HubSelect } from '@/shared/components/HubSelect';

export default function HubAdsView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const orgId = useCRMStore((state) => state.effectiveOrgId);
  const { offers: products = [] } = useCRM();
  const { user } = useAuth();

  // Real-time Queries
  const {data:allCreatives,isLoading:loadingCreatives}=useCreatives();
  const {productId,brandId,brandProductIds}=useProductContext();
  const creatives=useMemo(()=>(allCreatives??[]).filter(c=>productId?c.productId===productId:!brandId||brandProductIds.includes(c.productId||'')),[allCreatives,productId,brandId,brandProductIds]);
  const { data: leads = [], isLoading: loadingLeads } = useLeads();
  const [view, mode] = useState('gallery');
  const [compare, choose] = useState<string[]>([]);
  const [preview, show] = useState<string[]>([]);
  const [tag, selectTag] = useState('');
  const shown = preview.map((id) => creatives.find((c) => c.id === id)).filter((c): c is CreativeEntity => !!c);
  async function duplicate(c: CreativeEntity) {
    if (!orgId || !user) throw Error();
    const created = await hubadsService.createCreative(
      orgId,
      {
        ...c,
        title: c.title + ' · variação',
        tags: [...new Set([...c.tags, 'Versões ' + c.trackingCode])],
        status: 'draft',
        score: 'pending',
        investment: 0,
        impressions: 0,
        conversions: 0,
        clicks: 0,
        revenue: 0,
      },
      user.uid,
    );
    setSelectedCreative(created);
    setIsModalOpen(true);
  }

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCreative, setSelectedCreative] = useState<CreativeEntity | null>(null);

  useEffect(() => {
    const creativeId = searchParams.get('creativeId');
    const match = creativeId
      ? creatives.find((item) => item.id === creativeId && item.origin === 'own')
      : undefined;
    if (!match) return;
    setActiveCollection('campaigns');
    setSelectedCreative(match);
    setIsModalOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('creativeId');
    setSearchParams(next, { replace: true });
  }, [creatives, searchParams, setSearchParams]);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPlatform, setFilterPlatform] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterOrigin, setFilterOrigin] = useState<string>('all');
  const [filterScore, setFilterScore] = useState<string>('all');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [activeCollection, setActiveCollection] = useState<'swipes' | 'campaigns'>('swipes');
  const [filterNiche, setFilterNiche] = useState('all');
  const [filterGender, setFilterGender] = useState('all');
  const [filterMarket, setFilterMarket] = useState('all');
  const [filterProductType, setFilterProductType] = useState('all');

  // Mapeamento de contadores reais por trackingCode
  const stats = useMemo(() => attributedLeads(creatives, leads), [creatives, leads]);

  // Filtragem dos criativos
  const filteredCreatives = useMemo(() => {
    const collectionCreatives = creatives.filter((c) =>
      activeCollection === 'swipes' ? c.origin !== 'own' : c.origin === 'own',
    );
    return collectionCreatives.filter((c) => {
      // Busca textual (título, headline, copy, tags)
      const textMatch =
        searchQuery.trim() === '' ||
        c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.headline || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.copyText || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase())) ||
        c.trackingCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.productName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.niche || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.audienceGender || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.market || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.sourceUrl || '').toLowerCase().includes(searchQuery.toLowerCase());

      // Filtro de plataforma
      const platformMatch = filterPlatform === 'all' || c.platform.includes(filterPlatform);

      // Filtro de status
      const statusMatch = filterStatus === 'all' || c.status === filterStatus;

      // Filtro de categoria
      const categoryMatch = filterCategory === 'all' || c.category === filterCategory;

      // Filtro de origem
      const originMatch = filterOrigin === 'all' || c.origin === filterOrigin;

      // Filtro de score
      const scoreMatch = filterScore === 'all' || c.score === filterScore;
      const nicheMatch = filterNiche === 'all' || c.niche === filterNiche;
      const genderMatch = filterGender === 'all' || c.audienceGender === filterGender;
      const marketMatch = filterMarket === 'all' || c.market === filterMarket;
      const productTypeMatch =
        filterProductType === 'all' || (c.productType || 'unlinked') === filterProductType;

      return (
        (!tag || c.tags.includes(tag)) &&
        textMatch &&
        platformMatch &&
        statusMatch &&
        categoryMatch &&
        originMatch &&
        scoreMatch &&
        nicheMatch &&
        genderMatch &&
        marketMatch &&
        productTypeMatch
      );
    });
  }, [
    tag,
    creatives,
    activeCollection,
    searchQuery,
    filterPlatform,
    filterStatus,
    filterCategory,
    filterOrigin,
    filterScore,
    filterNiche,
    filterGender,
    filterMarket,
    filterProductType,
  ]);

  const collectionCreatives = useMemo(
    () => creatives.filter((c) => (activeCollection === 'swipes' ? c.origin !== 'own' : c.origin === 'own')),
    [creatives, activeCollection],
  );
  const uniqueValues = (key: 'niche' | 'audienceGender' | 'market') =>
    [
      ...new Set(
        collectionCreatives.map((c) => c[key]?.trim()).filter((value): value is string => Boolean(value)),
      ),
    ].sort((a, b) => a.localeCompare(b));

  const handleOpenNew = () => {
    setSelectedCreative(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (creative: CreativeEntity) => {
    setSelectedCreative(creative);
    setIsModalOpen(true);
  };

  const handleSave = async (data: any) => {
    if (!orgId || !user) return;

    if (selectedCreative) {
      // Edição
      await hubadsService.updateCreative(orgId, selectedCreative.id, data);
    } else {
      // Criação
      await hubadsService.createCreative(orgId, data, user.uid);
    }
  };

  const handleDelete = async () => {
    if (!orgId || !selectedCreative) return;
    await hubadsService.deleteCreative(orgId, selectedCreative.id);
  };

  const clearFilters = () => {
    selectTag('');
    setSearchQuery('');
    setFilterPlatform('all');
    setFilterStatus('all');
    setFilterCategory('all');
    setFilterOrigin('all');
    setFilterScore('all');
    setFilterNiche('all');
    setFilterGender('all');
    setFilterMarket('all');
    setFilterProductType('all');
  };

  const count =
    [
      filterPlatform,
      filterStatus,
      filterOrigin,
      filterCategory,
      filterNiche,
      filterMarket,
      filterScore,
      filterGender,
      filterProductType,
    ].filter((x) => x !== 'all').length + Number(!!tag);
  const hasActiveFilters =
    !!tag ||
    searchQuery !== '' ||
    filterPlatform !== 'all' ||
    filterStatus !== 'all' ||
    filterCategory !== 'all' ||
    filterOrigin !== 'all' ||
    filterScore !== 'all' ||
    filterNiche !== 'all' ||
    filterGender !== 'all' ||
    filterMarket !== 'all' ||
    filterProductType !== 'all';

  const isLoading = loadingCreatives || loadingLeads;

  return (
    <div className="flex-1 p-6 space-y-6 max-w-7xl mx-auto w-full text-left">
      {/* Header da View */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary-500/10 border border-primary-500/20 text-primary-400 rounded-xl">
              <Megaphone className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Criativos</h1>
              <p className="text-sm text-gray-400">
                Referências pesquisáveis e criativos da operação, conectados aos produtos.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={handleOpenNew}
          className="px-5 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold flex items-center gap-2 transition-all duration-200 shadow-lg shadow-primary-500/20 hover:scale-[1.02]"
        >
          <Plus className="w-5 h-5" />
          {activeCollection === 'swipes' ? 'Guardar referência' : 'Novo anúncio'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-white/10">
        <button
          type="button"
          onClick={() => {
            clearFilters();
            setActiveCollection('swipes');
          }}
          className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors ${activeCollection === 'swipes' ? 'border-primary-400 text-primary-300' : 'border-transparent text-gray-400 hover:text-white'}`}
        >
          Referências{' '}
          <span className="ml-1 text-xs opacity-70">
            ({creatives.filter((c) => c.origin !== 'own').length})
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            clearFilters();
            setActiveCollection('campaigns');
          }}
          className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors ${activeCollection === 'campaigns' ? 'border-primary-400 text-primary-300' : 'border-transparent text-gray-400 hover:text-white'}`}
        >
          Anúncios da operação{' '}
          <span className="ml-1 text-xs opacity-70">
            ({creatives.filter((c) => c.origin === 'own').length})
          </span>
        </button>
      </div>

      {/* Estatísticas Globais */}
      {activeCollection === 'campaigns' && <HubAdsStats creatives={collectionCreatives} stats={stats} />}

      {/* Barra de Filtros */}
      <div className="bg-[#0b0e14]/40 border border-white/10 rounded-2xl p-4 space-y-3 shadow-md">
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Busca textual */}
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeCollection === 'swipes'
                  ? 'Buscar por texto, produto, nicho, público, mercado, tags ou link...'
                  : 'Buscar por título, headline, copy, produto, tags ou código...'
              }
              className="w-full pl-11 pr-4 py-2.5 bg-[#0d1117]/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-primary-500/50 transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Alternador de filtros avançados */}
            <button
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`p-2.5 border rounded-xl transition-colors ${
                showAdvancedFilters || filterOrigin !== 'all' || filterScore !== 'all'
                  ? 'border-primary-500/40 bg-primary-500/10 text-primary-400'
                  : 'border-white/10 bg-[#0d1117]/60 text-gray-400 hover:text-white hover:border-white/20'
              }`}
              aria-expanded={showAdvancedFilters}
              title="Filtros Avançados"
            >
              <SlidersHorizontal className="inline w-4 h-4" /> Filtros {count > 0 && count}
            </button>

            {/* Limpar filtros */}
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="px-3 py-2.5 bg-rose-500/10 border border-rose-500/20 hover:border-rose-500/40 text-rose-400 hover:text-white rounded-xl text-xs font-semibold transition-all"
              >
                Limpar Filtros
              </button>
            )}
          </div>
        </div>

        {/* Filtros Avançados (Expansível) */}
        {showAdvancedFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-3 border-t border-white/5 flex-wrap">
            {/* Seletor de plataforma */}
            <HubSelect
              value={filterPlatform}
              onChange={(e) => setFilterPlatform(e.target.value)}
              className="px-3 py-2.5 bg-[#0d1117]/60 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-primary-500/50 transition-colors"
            >
              <option value="all">Todas Plataformas</option>
              <option value="Meta">Meta Ads</option>
              <option value="Google">Google Ads</option>
              <option value="TikTok">TikTok Ads</option>
              <option value="LinkedIn">LinkedIn Ads</option>
            </HubSelect>

            {/* Seletor de status */}
            <HubSelect
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2.5 bg-[#0d1117]/60 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-primary-500/50 transition-colors"
            >
              <option value="all">Todos Status</option>
              <option value="draft">Rascunho</option>
              <option value="approved">Aprovado</option>
              <option value="active">Ativo (Rodando)</option>
              <option value="paused">Pausado</option>
              <option value="archived">Arquivado</option>
            </HubSelect>

            {/* Seletor de categoria */}
            <HubSelect
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-3 py-2.5 bg-[#0d1117]/60 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-primary-500/50 transition-colors"
            >
              <option value="all">Todas Peças</option>
              <option value="full_ad">Anúncio Completo</option>
              <option value="visual">Visual</option>
              <option value="headline">Headline</option>
              <option value="copy">Copy</option>
              <option value="cta">CTA</option>
              <option value="landing_page">Landing Page</option>
            </HubSelect>

            {activeCollection === 'swipes' && (
              <>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                  Nicho
                  <HubSelect
                    value={filterNiche}
                    onChange={(event) => setFilterNiche(event.target.value)}
                    className="mt-1.5 w-full px-3 py-2 bg-[#0d1117]/60 border border-white/10 rounded-xl text-xs text-white"
                  >
                    <option value="all">Todos os nichos</option>
                    {uniqueValues('niche').map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </HubSelect>
                </label>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                  Gênero / público
                  <HubSelect
                    value={filterGender}
                    onChange={(event) => setFilterGender(event.target.value)}
                    className="mt-1.5 w-full px-3 py-2 bg-[#0d1117]/60 border border-white/10 rounded-xl text-xs text-white"
                  >
                    <option value="all">Todos os públicos</option>
                    {uniqueValues('audienceGender').map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </HubSelect>
                </label>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                  Mercado
                  <HubSelect
                    value={filterMarket}
                    onChange={(event) => setFilterMarket(event.target.value)}
                    className="mt-1.5 w-full px-3 py-2 bg-[#0d1117]/60 border border-white/10 rounded-xl text-xs text-white"
                  >
                    <option value="all">Todos os mercados</option>
                    {uniqueValues('market').map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </HubSelect>
                </label>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                  Tipo de produto
                  <HubSelect
                    value={filterProductType}
                    onChange={(event) => setFilterProductType(event.target.value)}
                    className="mt-1.5 w-full px-3 py-2 bg-[#0d1117]/60 border border-white/10 rounded-xl text-xs text-white"
                  >
                    <option value="all">Todos os tipos</option>
                    <option value="own">Próprio</option>
                    <option value="affiliate">Afiliado</option>
                    <option value="unlinked">Referência geral</option>
                  </HubSelect>
                </label>
              </>
            )}
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                Origem da Peça
              </label>
              <HubSelect
                value={filterOrigin}
                onChange={(e) => setFilterOrigin(e.target.value)}
                className="w-full px-3 py-2 bg-[#0d1117]/60 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-primary-500/50"
              >
                <option value="all">Todas as Origens</option>
                <option value="own">Produção Própria</option>
                <option value="competitor">Referência de Concorrente</option>
                <option value="inspiration">Inspiração Externa</option>
              </HubSelect>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                Classificação / Performance
              </label>
              <HubSelect
                value={filterScore}
                onChange={(e) => setFilterScore(e.target.value)}
                className="w-full px-3 py-2 bg-[#0d1117]/60 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-primary-500/50"
              >
                <option value="all">Todas as Classificações</option>
                <option value="pending">Pendente de Avaliação</option>
                <option value="success">Criativo Vencedor (🟢)</option>
                <option value="average">Criativo Mediano (🟡)</option>
                <option value="failure">Criativo Ruim (🔴)</option>
              </HubSelect>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        {['Galeria', 'Lista'].map((label, i) => (
          <button
            className="rounded-xl px-3 py-2 aria-pressed:bg-primary-500/15 aria-pressed:text-primary-400"
            aria-pressed={view === (i ? 'list' : 'gallery')}
            key={label}
            onClick={() => mode(i ? 'list' : 'gallery')}
          >
            {label}
          </button>
        ))}
        <HubSelect aria-label="Coleções por etiqueta" value={tag} onChange={(e) => selectTag(e.target.value)}>
          <option value="">Todas as coleções</option>
          {[...new Set(collectionCreatives.flatMap((c) => c.tags))]
            .filter(Boolean)
            .sort()
            .map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
        </HubSelect>
        <span className="text-text-muted">Use etiquetas para agrupar peças.</span>
        {!!compare.length && (
          <>
            <button className="text-primary-400" disabled={compare.length !== 2} onClick={() => show(compare)}>
              Comparar {compare.length}/2
            </button>
            <button onClick={() => choose([])}>Limpar seleção</button>
          </>
        )}
      </div>
      {!!shown.length && <CreativePreview items={shown} close={() => show([])} version={duplicate} />}
      {/* Grid de Criativos ou State Vazio */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <RefreshCw className="w-8 h-8 text-primary-400 animate-spin" />
          <p className="text-sm text-gray-400">Carregando banco de criativos...</p>
        </div>
      ) : filteredCreatives.length > 0 ? (
        <div
          className={view === 'list' ? 'space-y-2' : 'columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4'}
        >
          {filteredCreatives.map((c) => {
            return (
              <section key={c.id} className="hub-panel break-inside-avoid mb-4 p-2">
                <div className="flex flex-wrap gap-3 text-sm items-center p-2">
                  <label>
                    <input
                      type="checkbox"
                      disabled={compare.length === 2 && !compare.includes(c.id)}
                      checked={compare.includes(c.id)}
                      onChange={(e) =>
                        choose(e.target.checked ? [...compare, c.id] : compare.filter((v) => v !== c.id))
                      }
                    />{' '}
                    Comparar
                  </label>
                  <button className="text-primary-400" onClick={() => show([c.id])}>
                    Prévia
                  </button>
                  <button onClick={() => handleOpenEdit(c)}>Editar</button>
                </div>
                {view === 'list' ? (
                  <button className="w-full text-left p-2 break-words" onClick={() => handleOpenEdit(c)}>
                    {c.title} · {c.platform.join(' / ')} · {c.productName || 'Sem produto'}
                  </button>
                ) : (
                  <CreativeCard
                    key={c.id}
                    creative={c}
                    realLeadsCount={stats.byId.get(c.id) ?? 0}

                    onClick={() => handleOpenEdit(c)}
                  />
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="border border-white/10 rounded-2xl bg-[#0b0e14]/20 p-12 text-center flex flex-col items-center justify-center max-w-xl mx-auto mt-8">
          <AlertCircle className="w-12 h-12 text-gray-600 mb-4" />
          <h3 className="text-lg font-bold text-white mb-2">Nenhum Criativo Encontrado</h3>
          <p className="text-sm text-gray-400 mb-6">
            {hasActiveFilters
              ? 'Tente ajustar ou limpar os filtros de busca para encontrar o que procura.'
              : activeCollection === 'swipes'
                ? 'Guarde referências de qualquer canal e classifique-as por produto, nicho, público e mercado.'
                : 'Cadastre anúncios da operação e acompanhe os criativos ativos e pausados.'}
          </p>
          {hasActiveFilters ? (
            <button
              onClick={clearFilters}
              className="px-4 py-2 bg-white/5 border border-white/10 hover:bg-white/10 rounded-xl text-xs font-semibold text-white transition-colors"
            >
              Limpar Todos os Filtros
            </button>
          ) : (
            <button
              onClick={handleOpenNew}
              className="px-5 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold flex items-center gap-2 transition-colors shadow-lg"
            >
              <Plus className="w-4 h-4" />
              {activeCollection === 'swipes' ? 'Guardar primeira referência' : 'Criar primeiro anúncio'}
            </button>
          )}
        </div>
      )}

      {/* Modal Criar/Editar */}
      <CreativeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        onDelete={handleDelete}
        creative={selectedCreative}
        defaultOrigin={activeCollection === 'swipes' ? 'inspiration' : 'own'}
        products={products.map((product) => ({ id: product.id, name: product.name }))}
      />
    </div>
  );
}
