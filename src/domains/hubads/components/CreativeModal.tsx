import React from 'react';
import { CreativePerformanceTab } from './CreativePerformanceTab';
import { CreativeModalTabs } from './CreativeModalTabs';
import { 
  X, Upload, Trash2, Globe, FileText, Image as ImageIcon, 
  Layers, Play, Link, Check, ArrowRight, AlertCircle, AlertTriangle
} from 'lucide-react';
import type { CreativeEntity } from '../entities/creative.entity';

import type { CreativeModalProps } from './creativeModalTypes';
import { useCreativeModalController } from '../hooks/useCreativeModalController';
import { uploadToCloudinary } from '@/lib/cloudinary';
import { HubSelect } from '@/shared/components/HubSelect';

export function CreativeModal({ isOpen, onClose, onSave, onDelete, creative, defaultOrigin = 'own', products = [] }: CreativeModalProps) {
  const {
    confirm,
    activeTab,
    setActiveTab,
    loading,
    setLoading,
    uploadingMedia,
    setUploadingMedia,
    errorMsg,
    setErrorMsg,
    title,
    setTitle,
    type,
    setType,
    category,
    setCategory,
    platform,
    setPlatform,
    status,
    setStatus,
    origin,
    setOrigin,
    mediaUrls,
    setMediaUrls,
    mediaInput,
    setMediaInput,
    headline,
    setHeadline,
    copyText,
    setCopyText,
    ctaText,
    setCtaText,
    tagsInput,
    setTagsInput,
    campaignName,
    setCampaignName,
    productId,
    setProductId,
    productName,
    setProductName,
    productType,
    setProductType,
    niche,
    setNiche,
    audienceGender,
    setAudienceGender,
    market,
    setMarket,
    sourceUrl,
    setSourceUrl,
    investment,
    setInvestment,
    impressions,
    setImpressions,
    clicks,
    setClicks,
    conversions,
    setConversions,
    revenue,
    setRevenue,
    score,
    setScore,
    notes,
    setNotes
  } = useCreativeModalController({ isOpen, onClose, onSave, onDelete, creative, defaultOrigin, products });

  if (!isOpen) return null;

  // Cálculos automáticos de métricas em tempo real
  const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
  const cpc = clicks > 0 ? investment / clicks : 0;
  const cpl = conversions > 0 ? investment / conversions : 0;
  const roas = investment > 0 ? revenue / investment : 0;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingMedia(true);
    setErrorMsg(null);
    try {
      const secureUrl = await uploadToCloudinary(file);
      setMediaUrls(prev => [...prev, secureUrl]);
    } catch (err: any) {
      console.error(err);
      setErrorMsg('Falha ao subir imagem. Verifique o tamanho do arquivo ou tente novamente.');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleAddMediaUrl = () => {
    if (mediaInput.trim() !== '') {
      setMediaUrls(prev => [...prev, mediaInput.trim()]);
      setMediaInput('');
    }
  };

  const handleRemoveMediaUrl = (index: number) => {
    setMediaUrls(prev => prev.filter((_, i) => i !== index));
  };

  const handleTogglePlatform = (plat: string) => {
    setPlatform(prev => 
      prev.includes(plat) ? prev.filter(p => p !== plat) : [...prev, plat]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('O título do criativo é obrigatório.');
      setActiveTab('creative');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    const tags = tagsInput
      ? tagsInput.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0)
      : [];

    const data = {
      title,
      type,
      category,
      platform,
      status,
      origin,
      mediaUrls,
      headline,
      copyText,
      ctaText,
      tags,
      campaignName,
      productId,
      productName,
      productType,
      niche,
      audienceGender,
      market,
      sourceUrl,
      investment: Number(investment) || 0,
      impressions: Number(impressions) || 0,
      clicks: Number(clicks) || 0,
      conversions: Number(conversions) || 0,
      revenue: Number(revenue) || 0,
      score,
      notes,
    };

    try {
      await onSave(data);
      onClose();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Erro ao salvar criativo. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = async () => {
    if (!onDelete) return;

    const ok = await confirm({
      title: 'Excluir Criativo',
      message: 'Deseja realmente excluir este criativo? Esta ação não pode ser desfeita.',
      confirmText: 'Sim, Excluir',
      cancelText: 'Cancelar'
    });
    if (!ok) return;

    setLoading(true);
    try {
      await onDelete();
      onClose();
    } catch (err: any) {
      console.error(err);
      setErrorMsg('Erro ao excluir criativo.');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(val);
  };

  return (
    <div onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
      {/* Modal Card */}
      <div 
        className="w-full max-w-4xl bg-[#080b10] border border-white/10 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-white/10 flex justify-between items-center bg-[#0d1117]">
          <div>
            <h3 className="text-xl font-bold text-white">
              {creative ? creative.origin === 'own' ? 'Editar Anúncio' : 'Editar Referência' : defaultOrigin === 'own' ? 'Novo Anúncio' : 'Guardar referência'}
            </h3>
            <p className="text-xs text-gray-400 mt-1">
              {creative 
                ? creative.origin === 'own' ? `Código de Rastreamento: ${creative.trackingCode}` : 'Organize esta referência para encontrá-la quando precisar.'
                : defaultOrigin === 'own' ? 'Defina mídias, campanhas e resultados financeiros' : 'Guarde e classifique esta referência para encontrar depois.'
              }
            </p>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 hover:bg-white/5 rounded-lg text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <CreativeModalTabs activeTab={activeTab} origin={origin} onSelect={setActiveTab} />

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {errorMsg && (
            <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl flex items-start gap-3">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="text-sm font-medium">{errorMsg}</div>
            </div>
          )}

          {/* ABA 1 — CRIATIVO */}
          {activeTab === 'creative' && (
            <div className="space-y-6">
              {/* Título & Tipos */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Título do Criativo *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: Carrossel Promocional Black Friday"
                    className="w-full px-4 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white focus:outline-none focus:border-primary-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Formato de Mídia</label>
                  <HubSelect
                    value={type}
                    onChange={(e: any) => setType(e.target.value)}
                    className="w-full px-4 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white focus:outline-none focus:border-primary-500 transition-colors"
                  >
                    <option value="image">Imagem</option>
                    <option value="video">Vídeo</option>
                    <option value="carousel">Carrossel</option>
                    <option value="text">Apenas Texto (Copy)</option>
                    <option value="reference">Referência Externa</option>
                  </HubSelect>
                </div>
              </div>

              {/* Categorias & Mídia */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Categoria da Peça</label>
                  <HubSelect
                    value={category}
                    onChange={(e: any) => setCategory(e.target.value)}
                    className="w-full px-4 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white focus:outline-none focus:border-primary-500 transition-colors"
                  >
                    <option value="full_ad">Anúncio Completo (Ad)</option>
                    <option value="visual">Visual / Criativo Imagem</option>
                    <option value="headline">Headline</option>
                    <option value="copy">Texto da Copy</option>
                    <option value="cta">Call to Action (CTA)</option>
                    <option value="landing_page">Landing Page</option>
                  </HubSelect>
                </div>

                {/* Upload e Inserção de Mídias */}
                <div className="md:col-span-2 space-y-4">
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Upload ou Links de Mídia</label>
                  
                  {/* Upload via Cloudinary */}
                  <div className="flex gap-3">
                    <label className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-white/10 hover:border-primary-500/50 bg-[#0d1117] rounded-xl p-4 cursor-pointer hover:bg-primary-500/5 transition-all">
                      <input 
                        type="file" 
                        accept="image/*,video/*" 
                        className="hidden" 
                        onChange={handleFileUpload} 
                        disabled={uploadingMedia}
                      />
                      <Upload className={`w-5 h-5 mb-2 ${uploadingMedia ? 'animate-bounce text-primary-400' : 'text-gray-400'}`} />
                      <span className="text-xs text-gray-400 text-center font-medium">
                        {uploadingMedia ? 'Subindo arquivo...' : 'Upload de Imagem/Vídeo'}
                      </span>
                    </label>

                    {/* URL Direta */}
                    <div className="flex-1 flex flex-col gap-2">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={mediaInput}
                          onChange={(e) => setMediaInput(e.target.value)}
                          placeholder="Ou cole a URL direta da mídia"
                          className="flex-1 px-3 py-2 bg-[#0d1117] border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-primary-500"
                        />
                        <button
                          type="button"
                          onClick={handleAddMediaUrl}
                          className="px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl text-xs transition-colors"
                        >
                          Adicionar
                        </button>
                      </div>
                      <p className="text-[10px] text-gray-500">Mídias do Cloudinary ou links externos públicos de anúncios e criativos.</p>
                    </div>
                  </div>

                  {/* Lista de mídias cadastradas */}
                  {mediaUrls.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-2 border-t border-white/5">
                      {mediaUrls.map((url, idx) => (
                        <div key={idx} className="relative aspect-video rounded-lg overflow-hidden border border-white/10 bg-slate-950 group">
                          {type === 'video' ? (
                            <video src={url} className="w-full h-full object-cover opacity-80" muted />
                          ) : (
                            <img src={url} alt="Midia" className="w-full h-full object-cover" />
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveMediaUrl(idx)}
                            className="absolute top-1 right-1 p-1 bg-red-500 hover:bg-red-600 rounded text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Textos: Headline, Copy, CTA */}
              <div className="space-y-4 pt-4 border-t border-white/5">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Headline do Anúncio</label>
                  <input
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="Ex: 🚀 Fature 5x mais usando nosso sistema exclusivo"
                    className="w-full px-4 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white focus:outline-none focus:border-primary-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Copywriting / Corpo do Anúncio</label>
                  <textarea
                    value={copyText}
                    onChange={(e) => setCopyText(e.target.value)}
                    rows={4}
                    placeholder="Escreva a copy completa do criativo..."
                    className="w-full px-4 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white focus:outline-none focus:border-primary-500 transition-colors resize-y font-sans"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Call to Action (CTA)</label>
                  <input
                    type="text"
                    value={ctaText}
                    onChange={(e) => setCtaText(e.target.value)}
                    placeholder="Ex: Saiba Mais / Cadastre-se / Falar no WhatsApp"
                    className="w-full px-4 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white focus:outline-none focus:border-primary-500 transition-colors"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ABA 2 — CAMPANHA */}
          {activeTab === 'campaign' && (
            <div className="space-y-6">
              <section className="rounded-2xl border border-white/10 bg-[#0b1017] p-5 space-y-4">
                <div>
                  <h4 className="text-sm font-bold text-white">Organização do Swipe File</h4>
                  <p className="text-xs text-gray-500 mt-1">Esses campos ajudam a encontrar esta referência por produto, público e mercado.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <label className="text-xs font-semibold text-gray-400">Tipo de produto
                    <HubSelect value={productType} onChange={event => { const value = event.target.value as typeof productType; setProductType(value); if (value !== 'own') setProductId(''); }} className="mt-2 w-full px-3 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white">
                      <option value="unlinked">Referência geral</option><option value="own">Produto próprio</option><option value="affiliate">Produto afiliado</option>
                    </HubSelect>
                  </label>
                  <label className="text-xs font-semibold text-gray-400">Vincular ao catálogo (opcional)
                    <HubSelect value={productId} onChange={event => { const id = event.target.value; setProductId(id); if (id) { setProductType('own'); setProductName(products.find(product => product.id === id)?.name ?? productName); } }} className="mt-2 w-full px-3 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white">
                      <option value="">Sem vínculo no catálogo</option>{products.map(product => <option key={product.id} value={product.id}>{product.name}</option>)}
                    </HubSelect>
                  </label>
                  <label className="text-xs font-semibold text-gray-400">Nome do produto
                    <input value={productName} onChange={event => setProductName(event.target.value)} placeholder={productType === 'affiliate' ? 'Nome do produto afiliado' : 'Produto relacionado'} className="mt-2 w-full px-3 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white" />
                  </label>
                  <label className="text-xs font-semibold text-gray-400">Nicho
                    <input value={niche} onChange={event => setNiche(event.target.value)} placeholder="Ex.: finanças pessoais" className="mt-2 w-full px-3 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white" />
                  </label>
                  <label className="text-xs font-semibold text-gray-400">Gênero / perfil de público
                    <input value={audienceGender} onChange={event => setAudienceGender(event.target.value)} placeholder="Ex.: feminino, masculino, unissex" className="mt-2 w-full px-3 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white" />
                  </label>
                  <label className="text-xs font-semibold text-gray-400">Mercado ou região
                    <input value={market} onChange={event => setMarket(event.target.value)} placeholder="Ex.: Brasil, Portugal, LATAM" className="mt-2 w-full px-3 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white" />
                  </label>
                  <label className="md:col-span-3 text-xs font-semibold text-gray-400">Link da referência
                    <input type="url" value={sourceUrl} onChange={event => setSourceUrl(event.target.value)} placeholder="Cole o link do anúncio, publicação ou página original" className="mt-2 w-full px-3 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white" />
                  </label>
                </div>
              </section>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Plataformas */}
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Plataformas de Anúncio</label>
                  <div className="grid grid-cols-2 gap-3">
                    {['Meta', 'Google', 'TikTok', 'LinkedIn'].map(plat => {
                      const isActive = platform.includes(plat);
                      return (
                        <button
                          key={plat}
                          type="button"
                          onClick={() => handleTogglePlatform(plat)}
                          className={`p-3 border rounded-xl font-bold transition-all text-sm ${
                            isActive
                              ? 'bg-primary-500/10 text-primary-400 border-primary-500'
                              : 'bg-[#0d1117] text-gray-400 border-white/10 hover:border-white/20'
                          }`}
                        >
                          {plat}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Nome da Campanha */}
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Nome da Campanha</label>
                  <input
                    type="text"
                    value={campaignName}
                    onChange={(e) => setCampaignName(e.target.value)}
                    placeholder="Ex: Campanha Tráfego Frio - Junho 2026"
                    className="w-full px-4 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white focus:outline-none focus:border-primary-500 transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-white/5">
                {/* Status */}
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Status do Criativo</label>
                  <HubSelect
                    value={status}
                    onChange={(e: any) => setStatus(e.target.value)}
                    className="w-full px-4 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white focus:outline-none focus:border-primary-500 transition-colors"
                  >
                    <option value="draft">Rascunho (Draft)</option>
                    <option value="approved">Aprovado (Ready)</option>
                    <option value="active">Veiculando Ativo (Active)</option>
                    <option value="paused">Pausado (Paused)</option>
                    <option value="archived">Arquivado (Archived)</option>
                  </HubSelect>
                </div>

                {/* Origem */}
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Origem da Peça</label>
                  <HubSelect
                    value={origin}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setOrigin(e.target.value as typeof origin)}
                    className="w-full px-4 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white focus:outline-none focus:border-primary-500 transition-colors"
                  >
                    <option value="own">Produção Própria</option>
                    <option value="competitor">Referência de Concorrente</option>
                    <option value="inspiration">Inpiração Externa / Outros</option>
                  </HubSelect>
                </div>

                {/* Tags */}
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Tags (Separadas por vírgula)</label>
                  <input
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="Ex: blackfriday, frio, urgencia"
                    className="w-full px-4 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white focus:outline-none focus:border-primary-500 transition-colors"
                  />
                </div>
              </div>

              {/* Informação sobre o Código de Rastreamento */}
              {origin === 'own' && <div className="p-4 bg-slate-900/60 border border-white/5 rounded-2xl flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="text-xs text-gray-400 leading-relaxed">
                  <span className="font-semibold text-white block mb-1">Uso do Código de Rastreamento:</span>
                  O código sequencial gerado pelo sistema (ex: <span className="font-mono text-white">HUBADS-002</span>) deve ser utilizado como a origem de leads (URL UTM ou entrada no cadastro de Leads no CRM). Ao fazer isso, o faturamento e leads vinculados a este criativo serão contabilizados em tempo real no dashboard.
                </div>
              </div>}
            </div>
          )}

          {/* ABA 3 — PERFORMANCE */}
          {activeTab === 'performance' && (
            <CreativePerformanceTab
              investment={investment} setInvestment={setInvestment}
              impressions={impressions} setImpressions={setImpressions}
              clicks={clicks} setClicks={setClicks}
              conversions={conversions} setConversions={setConversions}
              revenue={revenue} setRevenue={setRevenue}
              ctr={ctr} cpc={cpc} cpl={cpl} roas={roas}
              formatCurrency={formatCurrency}
              score={score} setScore={setScore}
              notes={notes} setNotes={setNotes}
            />
          )}
          </div>
 
          {/* Rodapé Fixo Unificado */}
          <div className="p-5 border-t border-white/10 bg-[#070a0f] flex justify-between items-center z-10 shrink-0">
            <div>
              {creative && onDelete && (
                <button
                  type="button"
                  onClick={handleDeleteClick}
                  disabled={loading}
                  className="px-4 py-2.5 bg-red-600/10 hover:bg-red-600 border border-red-600/20 hover:border-red-600/40 text-red-500 hover:text-white rounded-xl font-semibold transition-all flex items-center gap-1.5 text-xs"
                >
                  <Trash2 className="w-4 h-4" />
                  {creative.origin === 'own' ? 'Excluir anúncio' : 'Excluir referência'}
                </button>
              )}
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl font-semibold transition-colors text-xs"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 bg-primary-500 hover:bg-primary-600 disabled:bg-primary-500/50 text-white rounded-xl font-semibold flex items-center gap-1.5 transition-colors shadow-lg shadow-primary-500/20 text-xs"
              >
                {loading ? 'Salvando...' : origin === 'own' ? 'Salvar anúncio' : 'Salvar referência'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
