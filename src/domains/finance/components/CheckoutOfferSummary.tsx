import React from 'react';
import { Award, Check, Lock, QrCode, ShieldCheck, Sparkles, Star } from 'lucide-react';
import type { Offer } from '@/types';

interface CheckoutOfferSummaryProps {
  offer: Offer;
  checkoutTitle?: string;
  checkoutDescription?: string;
  accentColor: string;
  selectedBumpIds: string[];
  totalPrice: number;
  onToggleBump: (bumpId: string) => void;
}

export function CheckoutOfferSummary({
  offer,
  checkoutTitle,
  checkoutDescription,
  accentColor,
  selectedBumpIds,
  totalPrice,
  onToggleBump,
}: CheckoutOfferSummaryProps) {
  const activeBumps = offer.orderBumps?.filter(bump => bump.active !== false) || [];

  return (
    <aside className="lg:col-span-5 space-y-6">
      <div className="bg-[#0b0f19]/80 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl space-y-6">
        <div>
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest mb-3 border shadow-sm"
            style={{ backgroundColor: `${accentColor}20`, borderColor: `${accentColor}50`, color: accentColor }}
          >
            <Sparkles size={12} />
            {offer.type === 'SUBSCRIPTION' ? 'Plano de Assinatura' : 'Pagamento Único'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">{offer.name || checkoutTitle || 'Abertura de Demanda'}</h1>
          <p className="text-gray-400 text-xs sm:text-sm mt-2 leading-relaxed">
            {offer.description || checkoutDescription || 'Preencha os dados ao lado para concluir o pagamento de forma rápida e segura.'}
          </p>
        </div>

        <div className="p-5 rounded-2xl border backdrop-blur-xl flex items-baseline justify-between transition-all" style={{ backgroundColor: `${accentColor}10`, borderColor: `${accentColor}30` }}>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-0.5">
              {selectedBumpIds.length > 0 ? 'Valor Total do Pedido (com Bumps)' : 'Valor do Investimento'}
            </span>
            <div className="flex items-baseline gap-1">
              <span className="text-xs text-gray-400 font-medium">R$</span>
              <span className="text-3xl font-extrabold text-white tracking-tight">{totalPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              {offer.type === 'SUBSCRIPTION' && <span className="text-xs text-gray-400 font-medium">{offer.productConfig?.billingInterval === 'yearly' ? '/ano' : '/mês'}</span>}
            </div>
          </div>
          {offer.setupPrice && offer.setupPrice > 0 && (
            <div className="text-right">
              <span className="text-[10px] text-gray-400 block font-medium">Taxa de Setup</span>
              <span className="text-sm font-bold text-gray-200">+ R$ {offer.setupPrice.toLocaleString('pt-BR')}</span>
            </div>
          )}
        </div>

        {activeBumps.length > 0 && (
          <div className="space-y-3 pt-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5"><Sparkles size={14} />Oferta Especial Complementar:</h4>
            <div className="space-y-2.5">
              {activeBumps.map(bump => {
                const isSelected = selectedBumpIds.includes(bump.id);
                return (
                  <div key={bump.id} onClick={() => onToggleBump(bump.id)} className={`p-4 rounded-2xl border transition-all cursor-pointer relative overflow-hidden select-none ${isSelected ? 'bg-amber-500/15 border-amber-500/80 shadow-lg shadow-amber-500/10' : 'bg-black/40 border-white/10 hover:border-white/20'}`}>
                    <div className="flex items-start gap-3">
                      <input type="checkbox" checked={isSelected} onChange={() => {}} className="mt-1 w-4 h-4 rounded border-white/20 text-amber-500 focus:ring-0 cursor-pointer" />
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-white flex items-center gap-1.5">SIM! Quero adicionar {bump.title}</span>
                          <span className="text-xs font-bold text-amber-400 shrink-0">+ R$ {(bump.price || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <p className="text-[11px] text-gray-300 leading-relaxed">{bump.description}</p>
                        {bump.highlightTag && <span className="inline-block text-[9px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 mt-1">{bump.highlightTag}</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {offer.benefits && offer.benefits.length > 0 && (
          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center gap-2"><ShieldCheck size={14} style={{ color: accentColor }} />O que está incluso:</h4>
            <div className="space-y-2">
              {offer.benefits.map((benefit, index) => (
                <div key={index} className="flex items-start gap-2.5 text-xs text-gray-200">
                  <div className="mt-0.5 rounded-full p-0.5 flex-shrink-0" style={{ backgroundColor: `${accentColor}30`, color: accentColor }}><Check size={12} /></div>
                  <span className="leading-snug">{benefit}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {offer.guaranteeText && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl flex-shrink-0"><Award size={20} /></div>
            <div><h5 className="text-[10px] font-extrabold text-amber-300 uppercase tracking-wider">Garantia Assegurada</h5><p className="text-xs text-gray-200 mt-0.5">{offer.guaranteeText}</p></div>
          </div>
        )}

        {offer.testimonials && offer.testimonials.length > 0 && (
          <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-primary-500/20 text-primary-300 border border-white/10 flex items-center justify-center font-bold text-xs overflow-hidden flex-shrink-0">
                {offer.testimonials[0].avatarUrl ? <img src={offer.testimonials[0].avatarUrl} alt={offer.testimonials[0].name} className="w-full h-full object-cover" /> : offer.testimonials[0].name.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between"><span className="text-xs font-bold text-white truncate">{offer.testimonials[0].name}</span><div className="flex text-amber-400"><Star size={10} fill="currentColor" /></div></div>
                <span className="text-[10px] text-gray-400 block truncate">{offer.testimonials[0].roleCompany}</span>
              </div>
            </div>
            <p className="text-[11px] text-gray-300 italic">"{offer.testimonials[0].comment}"</p>
          </div>
        )}

        <div className="pt-4 border-t border-white/10 flex items-center justify-between text-[10px] text-gray-400">
          <span className="flex items-center gap-1"><Lock size={12} className="text-emerald-400" />SSL 256-bit</span>
          <span className="flex items-center gap-1"><QrCode size={12} className="text-emerald-400" />Pix / Cartão</span>
          <span className="flex items-center gap-1"><ShieldCheck size={12} className="text-primary-400" />Asaas</span>
        </div>
      </div>
    </aside>
  );
}
