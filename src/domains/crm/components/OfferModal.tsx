import React, { useState, useEffect } from 'react';
import { 
  X, Star, Upload, Palette, Check, Sparkles, Loader2, 
  ShieldCheck, Lock, CreditCard, QrCode, Plus, Trash2,
  Eye, MessageSquare, Award, Zap, Target
} from 'lucide-react';
import { Offer, OfferTestimonialItem, OrderBump } from '@/types';
import { uploadToR2 } from '@/lib/r2';
import { toast } from 'sonner';
import { useICPs } from '../hooks/useICPs';
import { normalizeProductConfiguration } from '@/shared/products/productConfiguration';
import { OfferFormTabs } from './OfferFormTabs';

export default function OfferModal({ isOpen, onClose, onSave, onDelete, initialData }: { isOpen: boolean, onClose: () => void, onSave: (data: Partial<Offer>) => void, onDelete?: (id: string) => void, initialData: Partial<Offer> | null }) {
  const [formData, setFormData] = useState<Partial<Offer>>({
    name: '',
    type: 'SUBSCRIPTION',
    displayContext: 'INTERNAL',
    price: 0,
    setupPrice: 0,
    maxInstallments: 12,
    order: 0,
    description: '',
    active: true,
    commissionValue: 0,
    logoUrl: '',
    accentColor: '#f97316',
    benefits: [],
    customContractText: '',
    guaranteeText: 'Garantia Incondicional de 7 Dias',
    testimonials: [],
    orderBumps: []
  });
  const [errorMsg, setErrorMsg] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [benefitsInput, setBenefitsInput] = useState('');
  const [activeTab, setActiveTab] = useState<'general' | 'branding' | 'testimonials' | 'bumps' | 'access'>('general');
  const [uploadingAvatarId, setUploadingAvatarId] = useState<string | null>(null);
  const { icps } = useICPs();

  useEffect(() => {
    setErrorMsg('');
    if (initialData) {
      setFormData({
        ...initialData,
        commissionValue: initialData.commissionValue || 0,
        logoUrl: initialData.logoUrl || '',
        accentColor: initialData.accentColor || '#f97316',
        benefits: initialData.benefits || [],
        customContractText: initialData.customContractText || '',
        guaranteeText: initialData.guaranteeText || 'Garantia Incondicional de 7 Dias',
        testimonials: initialData.testimonials || [],
        orderBumps: initialData.orderBumps || []
      });
      setBenefitsInput(initialData.benefits ? initialData.benefits.join('\n') : '');
    } else {
      setFormData({
        name: '',
        type: 'SUBSCRIPTION',
        displayContext: 'INTERNAL',
        price: 0,
        setupPrice: 0,
        maxInstallments: 12,
        order: 0,
        description: '',
        active: true,
        commissionValue: 0,
        logoUrl: '',
        accentColor: '#f97316',
        benefits: [],
        customContractText: '',
        guaranteeText: 'Garantia Incondicional de 7 Dias',
        testimonials: [],
        orderBumps: []
      });
      setBenefitsInput('');
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleAddOrderBump = () => {
    const newBump: OrderBump = {
      id: `bump_${Date.now()}`,
      title: '',
      description: '',
      price: 0,
      highlightTag: 'OFERTA ESPECIAL',
      active: true
    };
    setFormData(prev => ({
      ...prev,
      orderBumps: [...(prev.orderBumps || []), newBump]
    }));
  };

  const handleRemoveOrderBump = (bumpId: string) => {
    setFormData(prev => ({
      ...prev,
      orderBumps: (prev.orderBumps || []).filter(b => b.id !== bumpId)
    }));
  };

  const handleUpdateOrderBump = (bumpId: string, field: keyof OrderBump, value: any) => {
    setFormData(prev => ({
      ...prev,
      orderBumps: (prev.orderBumps || []).map(b => b.id === bumpId ? { ...b, [field]: value } : b)
    }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setErrorMsg('');
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? (value === '' ? 0 : Number(value)) : type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingLogo(true);
    try {
      const url = await uploadToR2(file, 'checkout_logos');
      setFormData(prev => ({ ...prev, logoUrl: url }));
      toast.success('Logo enviada e salva no Cloudflare R2!');
    } catch (err: any) {
      toast.error('Erro ao enviar imagem da logo para o Cloudflare R2.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleAddTestimonial = () => {
    const newTestimonial: OfferTestimonialItem = {
      id: `t_${Date.now()}`,
      name: 'Cliente Satisfeito',
      roleCompany: 'CEO / Empresário',
      rating: 5,
      comment: 'Excelente solução! Otimizou nossa operação em poucos dias.'
    };
    setFormData(prev => ({
      ...prev,
      testimonials: [...(prev.testimonials || []), newTestimonial]
    }));
  };

  const handleRemoveTestimonial = (id: string) => {
    setFormData(prev => ({
      ...prev,
      testimonials: (prev.testimonials || []).filter(t => t.id !== id)
    }));
  };

  const handleTestimonialChange = (id: string, field: keyof OfferTestimonialItem, value: any) => {
    setFormData(prev => ({
      ...prev,
      testimonials: (prev.testimonials || []).map(t => t.id === id ? { ...t, [field]: value } : t)
    }));
  };

  const handleAvatarUpload = async (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAvatarId(id);
    try {
      const url = await uploadToR2(file, 'checkout_testimonials');
      handleTestimonialChange(id, 'avatarUrl', url);
      toast.success('Foto do depoimento salva no Cloudflare R2!');
    } catch (err) {
      toast.error('Erro ao subir foto do depoimento para o R2.');
    } finally {
      setUploadingAvatarId(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validação de campos obrigatórios
    if (!formData.name?.trim()) return setErrorMsg('Nome é obrigatório.');
    if (!formData.description?.trim()) return setErrorMsg('Descrição é obrigatória.');
    if (formData.price === undefined || formData.price === null) return setErrorMsg('Preço é obrigatório.');
    if (formData.order === undefined || formData.order === null) return setErrorMsg('Ordem de exibição é obrigatória.');
    
    const parsedBenefits = benefitsInput
      .split('\n')
      .map(b => b.trim())
      .filter(Boolean);

    let productConfig = formData.productConfig;
    try {
      if (productConfig) productConfig = normalizeProductConfiguration(productConfig);
    } catch (error) {
      setActiveTab('access');
      return setErrorMsg(error instanceof Error ? error.message : 'Configuração do produto inválida.');
    }
    onSave({
      ...formData,
      ...(productConfig ? { productConfig } : {}),
      displayContext: formData.displayContext === 'PORTAL' ? 'INTERNAL' : formData.displayContext,
      benefits: parsedBenefits
    });
  };

  return (
    <div data-dock-suppress="true" className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-3 sm:p-6" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="bg-[#0b0f19] text-white w-full max-w-6xl rounded-3xl shadow-2xl border border-white/10 overflow-hidden flex flex-col max-h-[92vh]" onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-white/10 flex justify-between items-center bg-white/5">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-primary-500/20 text-primary-400">
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">
                {initialData?.id ? 'Editar Produto & Página de Pagamento' : 'Novo Produto & Página de Pagamento'}
              </h2>
              <p className="text-xs text-gray-400">Configure o produto, identidade visual R2 e veja o preview em tempo real</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-white transition-colors rounded-lg hover:bg-white/5"><X size={20} /></button>
        </div>

        {/* Modal Body - 2 Columns (Split-View) */}
        <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
          <OfferFormTabs
            formData={formData}
            setFormData={setFormData}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            errorMsg={errorMsg}
            onSubmit={handleSubmit}
            handleChange={handleChange}
            icps={icps}
            benefitsInput={benefitsInput}
            setBenefitsInput={setBenefitsInput}
            uploadingLogo={uploadingLogo}
            handleLogoUpload={handleLogoUpload}
            handleAddTestimonial={handleAddTestimonial}
            handleRemoveTestimonial={handleRemoveTestimonial}
            handleTestimonialChange={handleTestimonialChange}
            uploadingAvatarId={uploadingAvatarId}
            handleAvatarUpload={handleAvatarUpload}
            handleAddOrderBump={handleAddOrderBump}
            handleRemoveOrderBump={handleRemoveOrderBump}
            handleUpdateOrderBump={handleUpdateOrderBump}
          />

          {/* LADO DIREITO: SIMULADOR LIVE PREVIEW EM TEMPO REAL */}
          <div className="w-full lg:w-1/2 bg-[#030712] p-6 flex flex-col justify-between overflow-y-auto custom-scrollbar relative">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-white/10">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                <Eye size={14} className="text-primary-400" />
                <span>Live Preview em Tempo Real</span>
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold">
                Ao Vivo
              </span>
            </div>

            {/* Container do Mini-Checkout */}
            <div className="flex-1 bg-white/5 border border-white/10 rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between shadow-2xl">
              {/* Background Glow do Produto */}
              <div 
                className="absolute top-0 right-0 w-64 h-64 rounded-full blur-[80px] pointer-events-none opacity-25 transition-all duration-500"
                style={{ backgroundColor: formData.accentColor || '#f97316' }}
              />

              <div className="space-y-4 relative z-10">
                {/* Cabeçalho do Preview */}
                <div className="text-center space-y-2">
                  <div className="flex justify-center">
                    <div className="h-12 px-3 py-1 bg-black/60 border border-white/10 rounded-xl flex items-center justify-center">
                      <img 
                        src={formData.logoUrl || '/hub-central.svg'}
                        alt="Logo Preview" 
                        className="h-8 w-auto object-contain"
                      />
                    </div>
                  </div>

                  <span 
                    className="inline-block px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border"
                    style={{ 
                      backgroundColor: `${formData.accentColor || '#f97316'}20`,
                      borderColor: `${formData.accentColor || '#f97316'}50`,
                      color: formData.accentColor || '#f97316'
                    }}
                  >
                    {formData.name || 'Nome do Produto'}
                  </span>

                  <h3 className="text-lg font-extrabold text-white">
                    {formData.name || 'Nome do Produto'}
                  </h3>

                  <div className="flex items-baseline justify-center gap-1">
                    <span className="text-2xl font-black text-white">
                      R$ {(formData.price || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-xs text-gray-400">
                      {formData.type === 'SUBSCRIPTION' ? '/mês' : ' (À vista)'}
                    </span>
                  </div>
                </div>

                {/* Banner de Benefícios */}
                {benefitsInput.trim() && (
                  <div 
                    className="p-3 rounded-xl border text-xs space-y-1.5"
                    style={{ 
                      backgroundColor: `${formData.accentColor || '#f97316'}10`,
                      borderColor: `${formData.accentColor || '#f97316'}30`
                    }}
                  >
                    <span className="font-bold text-[11px] block uppercase" style={{ color: formData.accentColor || '#f97316' }}>
                      Incluso neste plano:
                    </span>
                    {benefitsInput.split('\n').filter(Boolean).map((b, i) => (
                      <div key={i} className="flex items-center gap-1.5 text-[11px] text-gray-200">
                        <Check size={12} style={{ color: formData.accentColor || '#f97316' }} />
                        <span>{b}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* SIMULADOR DE ORDER BUMP NO LIVE PREVIEW */}
                {formData.orderBumps && formData.orderBumps.length > 0 && (
                  <div 
                    className="p-3 rounded-xl border border-dashed space-y-1.5 relative overflow-hidden"
                    style={{ 
                      backgroundColor: `${formData.accentColor || '#f97316'}15`,
                      borderColor: `${formData.accentColor || '#f97316'}60`
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        {formData.orderBumps[0].highlightTag || 'OFERTA ESPECIAL'}
                      </span>
                      <span className="text-xs font-bold text-white">
                        + R$ {(formData.orderBumps[0].price || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    <label className="flex items-start gap-2 cursor-pointer mt-1">
                      <input type="checkbox" defaultChecked className="mt-0.5 rounded text-amber-500 focus:ring-0" />
                      <div>
                        <span className="text-[11px] font-bold text-white block">
                          SIM! Quero adicionar {formData.orderBumps[0].title || 'o produto extra'}
                        </span>
                        <p className="text-[10px] text-gray-300 leading-tight">
                          {formData.orderBumps[0].description || 'Descrição do benefício complementar.'}
                        </p>
                      </div>
                    </label>
                  </div>
                )}

                {/* Preview de Depoimento (se cadastrado) */}
                {formData.testimonials && formData.testimonials.length > 0 && (
                  <div className="p-3 bg-black/40 border border-white/10 rounded-xl space-y-1.5">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-primary-500/20 text-primary-300 flex items-center justify-center text-[10px] font-bold overflow-hidden">
                        {formData.testimonials[0].avatarUrl ? (
                          <img src={formData.testimonials[0].avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                        ) : (
                          formData.testimonials[0].name.charAt(0)
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-[11px] font-bold text-white block truncate">{formData.testimonials[0].name}</span>
                        <div className="flex text-amber-400"><Star size={10} fill="currentColor" /></div>
                      </div>
                    </div>
                    <p className="text-[10px] text-gray-300 italic line-clamp-2">"{formData.testimonials[0].comment}"</p>
                  </div>
                )}

                {/* Botão de Ação Estilizado */}
                <button
                  type="button"
                  style={{ backgroundColor: formData.accentColor || '#f97316' }}
                  className="w-full py-2.5 rounded-xl font-bold text-xs text-white shadow-lg transition-transform hover:scale-[1.02] flex items-center justify-center gap-2"
                >
                  <span>Finalizar Pedido com Segurança</span>
                  <Check size={14} />
                </button>
              </div>

              {/* Rodapé do Preview */}
              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[10px] text-gray-400">
                <span className="flex items-center gap-1"><Lock size={10} className="text-emerald-400" /> SSL 256-bit</span>
                <span className="flex items-center gap-1"><QrCode size={10} className="text-emerald-400" /> Pix / Cartão</span>
                <span className="flex items-center gap-1"><ShieldCheck size={10} className="text-primary-400" /> Asaas</span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-white/10 bg-white/5 flex justify-between items-center">
          {initialData?.id && onDelete ? (
            <button 
              type="button" 
              onClick={() => { onDelete(initialData.id!); onClose(); }} 
              className="text-red-400 hover:text-red-300 text-xs font-medium px-3 py-2 hover:bg-red-500/10 rounded-xl transition-colors"
            >
              Excluir Produto
            </button>
          ) : <div></div>}
          <div className="flex space-x-3">
            <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl border border-white/10 text-gray-300 hover:bg-white/5 text-xs font-medium transition-colors">Cancelar</button>
            <button 
              type="submit" 
              form="offer-form"
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-orange-600 text-white text-xs font-bold shadow-lg shadow-primary-500/20 transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
            >
              <Check size={16} />
              Salvar Produto & Página de Pagamento
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
