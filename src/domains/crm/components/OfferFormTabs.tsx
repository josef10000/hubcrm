import React from 'react';
import { Sparkles, Palette, MessageSquare, Zap } from 'lucide-react';
import type { ICP, Offer, OfferTestimonialItem, OrderBump } from '@/types';
import { OfferProductAccessTab } from './OfferProductAccessTab';
import { OfferBumpsTab, OfferBrandingTab, OfferGeneralTab, OfferTestimonialsTab } from './OfferTabSections';


interface OfferFormTabsProps {
  formData: Partial<Offer>;
  setFormData: React.Dispatch<React.SetStateAction<Partial<Offer>>>;
  activeTab: 'general' | 'branding' | 'testimonials' | 'bumps' | 'access';
  setActiveTab: React.Dispatch<React.SetStateAction<'general' | 'branding' | 'testimonials' | 'bumps' | 'access'>>;
  errorMsg: string;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  handleChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  icps: ICP[];
  benefitsInput: string;
  setBenefitsInput: React.Dispatch<React.SetStateAction<string>>;
  uploadingLogo: boolean;
  handleLogoUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  handleAddTestimonial: () => void;
  handleRemoveTestimonial: (id: string) => void;
  handleTestimonialChange: (id: string, field: keyof OfferTestimonialItem, value: unknown) => void;
  uploadingAvatarId: string | null;
  handleAvatarUpload: (id: string, event: React.ChangeEvent<HTMLInputElement>) => void;
  handleAddOrderBump: () => void;
  handleRemoveOrderBump: (id: string) => void;
  handleUpdateOrderBump: (id: string, field: keyof OrderBump, value: unknown) => void;
}

export function OfferFormTabs(props: OfferFormTabsProps) {
  const {
    formData, setFormData, activeTab, setActiveTab, errorMsg, onSubmit, handleChange,
    icps, benefitsInput, setBenefitsInput, uploadingLogo, handleLogoUpload,
    handleAddTestimonial, handleRemoveTestimonial, handleTestimonialChange,
    uploadingAvatarId, handleAvatarUpload, handleAddOrderBump, handleRemoveOrderBump,
    handleUpdateOrderBump,
  } = props;
  return (
    <>
          {/* LADO ESQUERDO: Formulário com Abas */}
          <div className="w-full lg:w-1/2 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col overflow-hidden bg-black/20">
            {/* Navegação de Abas */}
            <div className="flex flex-wrap border-b border-white/10 bg-white/5 p-1 gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('general')}
                className={`flex-1 py-2.5 px-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${activeTab === 'general' ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
              >
                <Sparkles size={14} />
                <span>Geral</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('branding')}
                className={`flex-1 py-2.5 px-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${activeTab === 'branding' ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
              >
                <Palette size={14} />
                <span>Branding</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('testimonials')}
                className={`flex-1 py-2.5 px-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${activeTab === 'testimonials' ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
              >
                <MessageSquare size={14} />
                <span>Depoimentos ({formData.testimonials?.length || 0})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('bumps')}
                className={`flex-1 py-2.5 px-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${activeTab === 'bumps' ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
              >
                <Zap size={14} />
                <span>Order Bumps ({formData.orderBumps?.length || 0})</span>
              </button>
              <button type="button" onClick={() => setActiveTab('access')} className={`flex-1 rounded-xl px-3 py-2.5 text-xs font-semibold whitespace-nowrap ${activeTab === 'access' ? 'bg-primary-500 text-white' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}>Produto e entrega</button>
            </div>

            <form onSubmit={onSubmit} id="offer-form" className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
              {errorMsg && (
                <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-3 rounded-xl text-xs font-medium">
                  {errorMsg}
                </div>
              )}

              {activeTab === 'access' && <OfferProductAccessTab formData={formData} setFormData={setFormData}/>}

              {/* ABA 1: DADOS PRINCIPAIS */}
              <OfferGeneralTab active={activeTab === 'general'} formData={formData} setFormData={setFormData} handleChange={handleChange} icps={icps} />

              {/* ABA 2: BRANDING & CLOUDFLARE R2 */}
              <OfferBrandingTab active={activeTab === 'branding'} formData={formData} setFormData={setFormData} handleChange={handleChange} benefitsInput={benefitsInput} setBenefitsInput={setBenefitsInput} uploadingLogo={uploadingLogo} handleLogoUpload={handleLogoUpload} />

              {/* ABA 3: DEPOIMENTOS / PROVA SOCIAL */}
              <OfferTestimonialsTab active={activeTab === 'testimonials'} formData={formData} handleAddTestimonial={handleAddTestimonial} handleRemoveTestimonial={handleRemoveTestimonial} handleTestimonialChange={handleTestimonialChange} uploadingAvatarId={uploadingAvatarId} handleAvatarUpload={handleAvatarUpload} />

              {/* ABA 4: ORDER BUMPS (OFERTAS COMPLEMENTARES DE 1 CLIQUE) */}
              <OfferBumpsTab active={activeTab === 'bumps'} formData={formData} handleAddOrderBump={handleAddOrderBump} handleRemoveOrderBump={handleRemoveOrderBump} handleUpdateOrderBump={handleUpdateOrderBump} />
            </form>
          </div>
    </>
  );
}
