import React from 'react';
import { Check, Loader2, MessageSquare, Palette, Plus, ShieldCheck, Sparkles, Star, Target, Trash2, Upload, Zap } from 'lucide-react';
import type { ICP, Offer, OfferTestimonialItem, OrderBump } from '@/types';
import { HubSelect } from '@/shared/components/HubSelect';

interface OfferGeneralTabProps {
  active: boolean;
  formData: Partial<Offer>;
  setFormData: React.Dispatch<React.SetStateAction<Partial<Offer>>>;
  handleChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  icps: ICP[];
}
export function OfferGeneralTab({ active, formData, setFormData, handleChange, icps }: OfferGeneralTabProps) {
  return (
    <>
{active && (
                <div className="space-y-4 animate-in fade-in duration-300">
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Nome do Produto / Oferta *</label>
                    <input
                      type="text"
                      name="name"
                      required
                      value={formData.name || ''}
                      onChange={handleChange}
                      className="w-full px-4 py-2.5 bg-black/40 border border-white/10 text-white rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                      placeholder="Ex: SaaS de Cobrança Interna"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-300 mb-1">Tipo de Cobrança *</label>
                      <HubSelect
                        name="type"
                        required
                        value={formData.type || 'SUBSCRIPTION'}
                        onChange={handleChange}
                        className="w-full px-3 py-2.5 bg-black/40 border border-white/10 text-white rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500"
                      >
                        <option value="SUBSCRIPTION">Assinatura Recorrente</option>
                        <option value="SINGLE">Pagamento Único (Avulso)</option>
                      </HubSelect>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-300 mb-1">Contexto de Exibição *</label>
                      <HubSelect
                        name="displayContext"
                        required
                        value={formData.displayContext === 'PORTAL' ? 'INTERNAL' : formData.displayContext || 'INTERNAL'}
                        onChange={handleChange}
                        className="w-full px-3 py-2.5 bg-black/40 border border-white/10 text-white rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500"
                      >
                        <option value="INTERNAL">Apenas CRM (Manual)</option>
                        <option value="CHECKOUT">Apenas Página de Pagamento</option>
                        <option value="BOTH">Ambos (CRM e Página de Pagamento)</option>
                      </HubSelect>
                    </div>
                  </div>

                  {/* VÍNCULO OPCIONAL DE ICP (PERFIL DE CLIENTE IDEAL) */}
                  <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl space-y-2">
                    <div className="flex items-center gap-2">
                      <Target size={16} className="text-amber-400" />
                      <span className="text-xs font-bold text-white">Perfil de Cliente Ideal (ICP Conectado) — Opcional</span>
                    </div>
                    <HubSelect
                      name="icpId"
                      value={formData.icpId || ''}
                      onChange={e => setFormData(prev => ({ ...prev, icpId: e.target.value || undefined }))}
                      className="w-full px-3 py-2 bg-black/60 border border-white/10 text-white rounded-xl text-xs outline-none focus:ring-2 focus:ring-amber-500"
                    >
                      <option value="">Nenhum ICP conectado (Geral)</option>
                      {icps.map(icp => (
                        <option key={icp.id} value={icp.id}>
                          🎯 {icp.name} ({icp.niche || 'Geral'}) — Decisor: {icp.decisionMakerRole || 'Geral'}
                        </option>
                      ))}
                    </HubSelect>
                    {formData.icpId && (
                      <p className="text-[11px] text-amber-300 italic">
                        💡 Este produto será associado ao ICP de {icps.find(i => i.id === formData.icpId)?.name || 'selecionado'}.
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-300 mb-1">Preço (R$) *</label>
                      <input
                        type="number"
                        name="price"
                        required
                        min="0"
                        step="0.01"
                        value={formData.price}
                        onChange={handleChange}
                        className="w-full px-3 py-2.5 bg-black/40 border border-white/10 text-white rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-300 mb-1">Ordem de Exibição *</label>
                      <input
                        type="number"
                        name="order"
                        required
                        value={formData.order}
                        onChange={handleChange}
                        className="w-full px-3 py-2.5 bg-black/40 border border-white/10 text-white rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                  </div>

                  {formData.type === 'SUBSCRIPTION' && (
                    <div>
                      <label className="block text-xs font-medium text-gray-300 mb-1">Taxa de Setup (R$)</label>
                      <input
                        type="number"
                        name="setupPrice"
                        min="0"
                        step="0.01"
                        value={formData.setupPrice}
                        onChange={handleChange}
                        className="w-full px-3 py-2.5 bg-black/40 border border-white/10 text-white rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Descrição Curta *</label>
                    <textarea
                      name="description"
                      required
                      value={formData.description || ''}
                      onChange={handleChange}
                      rows={2}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 text-white rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                      placeholder="Resumo do produto exibido nos cards..."
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <input
                      type="checkbox"
                      id="isMostHired"
                      name="isMostHired"
                      checked={formData.isMostHired || false}
                      onChange={handleChange as any}
                      className="w-4 h-4 rounded border-white/10 text-amber-500 focus:ring-amber-500 bg-black/40"
                    />
                    <label htmlFor="isMostHired" className="text-xs font-medium text-amber-400 flex items-center gap-1.5 cursor-pointer">
                      <Star size={14} fill="currentColor" />
                      Marcar como MAIS CONTRATADO (Destaque em Amarelo)
                    </label>
                  </div>
                </div>
              )}
    </>
  );
}

interface OfferBrandingTabProps {
  active: boolean;
  formData: Partial<Offer>;
  setFormData: React.Dispatch<React.SetStateAction<Partial<Offer>>>;
  handleChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  benefitsInput: string;
  setBenefitsInput: React.Dispatch<React.SetStateAction<string>>;
  uploadingLogo: boolean;
  handleLogoUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
}
export function OfferBrandingTab({ active, formData, setFormData, handleChange, benefitsInput, setBenefitsInput, uploadingLogo, handleLogoUpload }: OfferBrandingTabProps) {
  return (
    <>
{active && (
                <div className="space-y-4 animate-in fade-in duration-300">
                  {/* Upload de Logo para Cloudflare R2 */}
                  <div className="p-4 bg-white/5 border border-white/10 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-white flex items-center gap-1.5">
                        <Upload size={14} className="text-primary-400" />
                        Logo do Produto (Salvo no Cloudflare R2)
                      </label>
                      <span className="text-[10px] bg-primary-500/20 text-primary-300 px-2 py-0.5 rounded-full font-semibold">R2 Storage</span>
                    </div>

                    <div className="flex items-center gap-3">
                      {formData.logoUrl ? (
                        <div className="relative w-14 h-14 bg-black/60 border border-white/20 rounded-xl flex items-center justify-center p-2 group overflow-hidden">
                          <img src={formData.logoUrl} alt="Logo" className="max-w-full max-h-full object-contain" />
                          <button
                            type="button"
                            onClick={() => setFormData(prev => ({ ...prev, logoUrl: '' }))}
                            className="absolute inset-0 bg-black/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-xs font-bold"
                          >
                            Remover
                          </button>
                        </div>
                      ) : null}

                      <label className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-black/40 border border-dashed border-white/20 hover:border-primary-500 rounded-xl cursor-pointer transition-colors text-xs font-medium text-gray-300">
                        {uploadingLogo ? <Loader2 size={16} className="animate-spin text-primary-500" /> : <Upload size={16} />}
                        {uploadingLogo ? 'Enviando para o R2...' : 'Upload da Logo (PNG/SVG Transparente)'}
                        <input type="file" accept="image/png,image/svg+xml,image/webp" onChange={handleLogoUpload} className="hidden" />
                      </label>
                    </div>
                    <p className="text-[11px] text-gray-400">💡 Armazenado com segurança e entregue via CDN do Cloudflare R2.</p>
                  </div>

                  {/* Seletor de Cores Interativo em Tempo Real */}
                  <div className="p-4 bg-white/5 border border-white/10 rounded-2xl space-y-3">
                    <label className="block text-xs font-medium text-gray-300 mb-1">
                      Cor de Destaque da Página (Color Picker ao Vivo)
                    </label>

                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        name="accentColor"
                        value={formData.accentColor || '#f97316'}
                        onChange={handleChange}
                        className="w-12 h-12 rounded-xl border border-white/20 bg-transparent cursor-pointer"
                      />
                      <input
                        type="text"
                        name="accentColor"
                        value={formData.accentColor || '#f97316'}
                        onChange={handleChange}
                        className="flex-1 px-3 py-2 bg-black/40 border border-white/10 text-white rounded-xl text-xs font-mono"
                        placeholder="#f97316"
                      />
                    </div>

                    {/* Paleta Rápida */}
                    <div>
                      <span className="text-[11px] text-gray-400 block mb-1.5">Paleta Rápida 1-Clique:</span>
                      <div className="flex gap-2">
                        {[
                          { name: 'Laranja CRM', hex: '#f97316' },
                          { name: 'Roxo SaaS', hex: '#8b5cf6' },
                          { name: 'Verde Finanças', hex: '#10b981' },
                          { name: 'Azul Tech', hex: '#3b82f6' },
                          { name: 'Rosa Premium', hex: '#ec4899' },
                          { name: 'Grafite Minimal', hex: '#64748b' }
                        ].map((item) => (
                          <button
                            key={item.hex}
                            type="button"
                            onClick={() => setFormData(prev => ({ ...prev, accentColor: item.hex }))}
                            className="w-7 h-7 rounded-full border border-white/20 transition-transform hover:scale-110 flex items-center justify-center"
                            style={{ backgroundColor: item.hex }}
                            title={item.name}
                          >
                            {formData.accentColor === item.hex && <Check size={12} className="text-white drop-shadow" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Benefícios em Bullets */}
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Benefícios em Destaque (1 por linha)</label>
                    <textarea
                      value={benefitsInput}
                      onChange={(e) => setBenefitsInput(e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 text-white rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500 resize-none font-sans"
                      placeholder={"Emissão ilimitada de cobranças Pix\nNotificações automáticas no WhatsApp\nSuporte prioritário com especialista"}
                    />
                  </div>

                  {/* Selo de Garantia */}
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">
                      Selo de Garantia Exibido na Página de Pagamento
                    </label>
                    <input
                      type="text"
                      name="guaranteeText"
                      value={formData.guaranteeText || ''}
                      onChange={handleChange}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 text-white rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500"
                      placeholder="Ex: Garantia Incondicional de 7 Dias"
                    />
                  </div>

                  {/* Contrato Customizado */}
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Contrato / Termos Específicos do Produto</label>
                    <textarea
                      name="customContractText"
                      value={formData.customContractText || ''}
                      onChange={handleChange}
                      rows={2}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 text-white rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500 resize-none font-sans"
                      placeholder="Se preenchido, substitui as cláusulas genéricas no aceite do contrato..."
                    />
                  </div>
                </div>
              )}
    </>
  );
}

interface OfferTestimonialsTabProps {
  active: boolean;
  formData: Partial<Offer>;
  handleAddTestimonial: () => void;
  handleRemoveTestimonial: (id: string) => void;
  handleTestimonialChange: (id: string, field: keyof OfferTestimonialItem, value: unknown) => void;
  uploadingAvatarId: string | null;
  handleAvatarUpload: (id: string, event: React.ChangeEvent<HTMLInputElement>) => void;
}
export function OfferTestimonialsTab({ active, formData, handleAddTestimonial, handleRemoveTestimonial, handleTestimonialChange, uploadingAvatarId, handleAvatarUpload }: OfferTestimonialsTabProps) {
  return (
    <>
{active && (
                <div className="space-y-4 animate-in fade-in duration-300">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-gray-300">Depoimentos de Clientes (Prova Social)</span>
                    <button
                      type="button"
                      onClick={handleAddTestimonial}
                      className="flex items-center gap-1 px-3 py-1.5 bg-primary-500/20 text-primary-300 hover:bg-primary-500/30 rounded-xl text-xs font-semibold transition-all"
                    >
                      <Plus size={14} />
                      Adicionar Depoimento
                    </button>
                  </div>

                  {(!formData.testimonials || formData.testimonials.length === 0) ? (
                    <div className="p-8 text-center bg-white/5 rounded-2xl border border-dashed border-white/10 text-xs text-gray-400">
                      Nenhum depoimento cadastrado. Clique no botão acima para adicionar a avaliação de um cliente!
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {formData.testimonials.map((t, idx) => (
                        <div key={t.id} className="p-4 bg-white/5 border border-white/10 rounded-2xl space-y-3 relative group">
                          <button
                            type="button"
                            onClick={() => handleRemoveTestimonial(t.id)}
                            className="absolute top-3 right-3 text-gray-500 hover:text-red-400 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>

                          <div className="flex items-center gap-3">
                            {/* Avatar R2 Upload */}
                            <div className="relative">
                              <div className="w-10 h-10 rounded-full bg-black/60 border border-white/20 overflow-hidden flex items-center justify-center text-xs font-bold text-gray-300">
                                {t.avatarUrl ? (
                                  <img src={t.avatarUrl} alt={t.name} className="w-full h-full object-cover" />
                                ) : (
                                  t.name.charAt(0)
                                )}
                              </div>
                              <label className="absolute -bottom-1 -right-1 p-1 bg-primary-500 rounded-full text-white cursor-pointer hover:scale-110 transition-transform">
                                {uploadingAvatarId === t.id ? <Loader2 size={10} className="animate-spin" /> : <Upload size={10} />}
                                <input type="file" accept="image/*" onChange={(e) => handleAvatarUpload(t.id, e)} className="hidden" />
                              </label>
                            </div>

                            <div className="flex-1 grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={t.name}
                                onChange={(e) => handleTestimonialChange(t.id, 'name', e.target.value)}
                                className="px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white"
                                placeholder="Nome do Cliente"
                              />
                              <input
                                type="text"
                                value={t.roleCompany || ''}
                                onChange={(e) => handleTestimonialChange(t.id, 'roleCompany', e.target.value)}
                                className="px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white"
                                placeholder="Empresa / Cargo"
                              />
                            </div>
                          </div>

                          <textarea
                            value={t.comment}
                            onChange={(e) => handleTestimonialChange(t.id, 'comment', e.target.value)}
                            rows={2}
                            className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white resize-none"
                            placeholder="Comentário da avaliação..."
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
    </>
  );
}

interface OfferBumpsTabProps {
  active: boolean;
  formData: Partial<Offer>;
  handleAddOrderBump: () => void;
  handleRemoveOrderBump: (id: string) => void;
  handleUpdateOrderBump: (id: string, field: keyof OrderBump, value: unknown) => void;
}
export function OfferBumpsTab({ active, formData, handleAddOrderBump, handleRemoveOrderBump, handleUpdateOrderBump }: OfferBumpsTabProps) {
  return (
    <>
{active && (
                <div className="space-y-4 animate-in fade-in duration-300">
                  <div className="flex justify-between items-center bg-white/5 p-3 rounded-2xl border border-white/10">
                    <div>
                      <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Zap size={14} className="text-amber-400" />
                        Order Bumps (Ofertas Adicionais)
                      </h4>
                      <p className="text-[11px] text-gray-400">Ofertas extras com checkbox de 1 clique exibidas no checkout público</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddOrderBump}
                      className="px-3 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-bold flex items-center gap-1 transition-transform hover:scale-105"
                    >
                      <Plus size={14} />
                      Adicionar Bump
                    </button>
                  </div>

                  {(!formData.orderBumps || formData.orderBumps.length === 0) ? (
                    <div className="p-8 text-center bg-white/5 rounded-2xl border border-dashed border-white/10 text-xs text-gray-400 space-y-2">
                      <Zap size={24} className="mx-auto text-amber-400 opacity-60" />
                      <p>Nenhum Order Bump cadastrado para este produto.</p>
                      <p className="text-[10px] text-gray-500">Adicione ofertas extras para aumentar seu ticket médio durante a compra!</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {formData.orderBumps.map((bump) => (
                        <div key={bump.id} className="p-4 bg-white/5 border border-amber-500/20 rounded-2xl space-y-3 relative group">
                          <button
                            type="button"
                            onClick={() => handleRemoveOrderBump(bump.id)}
                            className="absolute top-3 right-3 text-gray-500 hover:text-red-400 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Título do Bump *</label>
                              <input
                                type="text"
                                value={bump.title}
                                onChange={(e) => handleUpdateOrderBump(bump.id, 'title', e.target.value)}
                                className="w-full px-3 py-1.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white"
                                placeholder="Ex: Suporte VIP 24/7 via WhatsApp"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Valor Adicional R$ *</label>
                              <input
                                type="number"
                                step="0.01"
                                value={bump.price}
                                onChange={(e) => handleUpdateOrderBump(bump.id, 'price', parseFloat(e.target.value) || 0)}
                                className="w-full px-3 py-1.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white"
                                placeholder="47.00"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Tag de Destaque</label>
                              <input
                                type="text"
                                value={bump.highlightTag || ''}
                                onChange={(e) => handleUpdateOrderBump(bump.id, 'highlightTag', e.target.value)}
                                className="w-full px-3 py-1.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white"
                                placeholder="Ex: OFERTA ÚNICA - 50% OFF"
                              />
                            </div>
                            <div className="flex items-center pt-5">
                              <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={bump.active !== false}
                                  onChange={(e) => handleUpdateOrderBump(bump.id, 'active', e.target.checked)}
                                  className="w-4 h-4 rounded border-white/10 text-primary-500 focus:ring-0 bg-black/40"
                                />
                                <span>Bump Ativo na Página</span>
                              </label>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Descrição Curta *</label>
                            <textarea
                              value={bump.description}
                              onChange={(e) => handleUpdateOrderBump(bump.id, 'description', e.target.value)}
                              rows={2}
                              className="w-full px-3 py-1.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white resize-none"
                              placeholder="Explique os benefícios deste produto extra..."
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
    </>
  );
}
