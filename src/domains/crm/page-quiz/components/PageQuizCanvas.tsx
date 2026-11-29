import type { PageQuizSection, PageQuizSectionType, QuizOptionItem } from '@/types';
import { Copy, MoveDown, MoveUp, Phone, Play, Plus, Trash2, User } from 'lucide-react';

interface PageQuizCanvasProps {
  mode: 'sales_page' | 'quiz_funnel';
  deviceView: 'desktop' | 'mobile';
  sections: PageQuizSection[];
  activeSectionId: string | null;
  onSelectSection: (sectionId: string) => void;
  onMoveSection: (index: number, direction: 'up' | 'down') => void;
  onDuplicateSection: (index: number) => void;
  onDeleteSection: (sectionId: string) => void;
  onUpdateSection: (sectionId: string, updates: Partial<PageQuizSection>) => void;
  onAddQuizOption: (sectionId: string) => void;
  onUpdateQuizOption: (sectionId: string, optionId: string, updates: Partial<QuizOptionItem>) => void;
  onDeleteQuizOption: (sectionId: string, optionId: string) => void;
  onAddSection: (type: PageQuizSectionType, layout?: '1_col_center' | '2_col_split' | '2_col_reverse' | '3_col_grid' | 'tsl_letter', atIndex?: number) => void;
}

export function PageQuizCanvas(props: PageQuizCanvasProps) {
  const {
    mode, deviceView, sections, activeSectionId, onSelectSection, onMoveSection,
    onDuplicateSection, onDeleteSection, onUpdateSection, onAddQuizOption,
    onUpdateQuizOption, onDeleteQuizOption, onAddSection,
  } = props;

  return (
        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-4 lg:p-8 bg-[#040712] flex justify-center">

          <div
            className={`transition-all duration-300 bg-[#090e1f] border border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col h-fit mb-32 ${
              deviceView === 'mobile' ? 'w-full max-w-[390px] min-h-[750px]' : 'w-full max-w-5xl min-h-[600px]'
            }`}
          >
            {/* Top Bar da Janela Simulada */}
            <div className="px-4 py-2.5 bg-black/60 border-b border-white/10 flex items-center justify-between text-xs text-gray-400">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80 inline-block" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block" />
                <span className="text-[11px] font-mono text-gray-500 ml-2">https://seusite.com.br/{mode === 'quiz_funnel' ? 'diagnostico' : 'oferta'}</span>
              </div>
              <span className="text-[10px] font-bold text-gray-500">
                {sections.length} etapas • {deviceView.toUpperCase()}
              </span>
            </div>

            {/* Conteúdo Renderizado da Página de Vendas / Quiz */}
            <div className="divide-y divide-white/5">
              {sections.map((sec, index) => {
                const isSelected = activeSectionId === sec.id;

                return (
                  <div
                    key={sec.id}
                    onClick={() => onSelectSection(sec.id)}
                    className={`relative p-6 lg:p-10 transition-all group ${
                      isSelected ? 'bg-indigo-950/20 ring-1 ring-indigo-500/50' : 'hover:bg-white/[0.01]'
                    }`}
                  >
                    {/* Barra Flutuante de Ferramentas da Dobra */}
                    <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity z-20 flex items-center gap-1.5 bg-black/90 border border-white/10 p-1.5 rounded-xl shadow-xl backdrop-blur-md">
                      <button
                        onClick={(e) => { e.stopPropagation(); onMoveSection(index, 'up'); }}
                        disabled={index === 0}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-white disabled:opacity-20"
                        title="Mover para Cima"
                      >
                        <MoveUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); onMoveSection(index, 'down'); }}
                        disabled={index === sections.length - 1}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-white disabled:opacity-20"
                        title="Mover para Baixo"
                      >
                        <MoveDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); onDuplicateSection(index); }}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-white"
                        title="Duplicar Dobra"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); onDeleteSection(sec.id); }}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400"
                        title="Excluir Dobra"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* ── 1. BLOCO DE QUIZ: PERGUNTA DE ESCOLHA SIMPLES COM ALTERNATIVAS ── */}
                    {sec.type === 'quiz_question' && (
                      <div className="space-y-6 max-w-2xl mx-auto">
                        <div className="text-center space-y-2">
                          <span className="text-[10px] font-black uppercase text-purple-400 bg-purple-500/20 px-3 py-1 rounded-full border border-purple-500/30 inline-block">
                            Passo {index + 1}: Pergunta de Diagnóstico
                          </span>
                          <textarea
                            rows={2}
                            value={sec.headline || ''}
                            onChange={(e) => onUpdateSection(sec.id, { headline: e.target.value })}
                            placeholder="Digite a pergunta do quiz..."
                            className="w-full bg-transparent font-black text-xl lg:text-2xl text-white text-center leading-tight focus:outline-none rounded p-1 resize-none"
                          />
                          <input
                            type="text"
                            value={sec.subtitle || ''}
                            onChange={(e) => onUpdateSection(sec.id, { subtitle: e.target.value })}
                            placeholder="Subtítulo de apoio da pergunta..."
                            className="w-full bg-transparent text-xs text-gray-400 text-center focus:outline-none"
                          />
                        </div>

                        {/* Lista de Alternativas com Edição e Exclusão */}
                        <div className="space-y-2.5 pt-2">
                          {sec.quizQuestion?.options.map((opt, oIdx) => (
                            <div
                              key={opt.id}
                              className="p-3 bg-black/40 border border-white/10 hover:border-purple-500/40 rounded-2xl flex items-center justify-between gap-3 group/opt transition-all"
                            >
                              <div className="flex items-center gap-3 flex-1">
                                <span className="w-6 h-6 rounded-lg bg-purple-500/20 text-purple-300 text-xs font-black flex items-center justify-center shrink-0">
                                  {String.fromCharCode(65 + oIdx)}
                                </span>
                                <input
                                  type="text"
                                  value={opt.label}
                                  onChange={(e) => onUpdateQuizOption(sec.id, opt.id, { label: e.target.value })}
                                  className="w-full bg-transparent text-xs font-bold text-white focus:outline-none"
                                  placeholder="Texto da alternativa..."
                                />
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <div className="flex items-center gap-1 bg-white/5 px-2 py-1 rounded-lg text-[10px] text-gray-400">
                                  <span>Pts:</span>
                                  <input
                                    type="number"
                                    value={opt.score || 0}
                                    onChange={(e) => onUpdateQuizOption(sec.id, opt.id, { score: Number(e.target.value) })}
                                    className="w-10 bg-transparent text-purple-300 font-bold text-right focus:outline-none"
                                  />
                                </div>

                                <button
                                  onClick={() => onDeleteQuizOption(sec.id, opt.id)}
                                  className="p-1 text-gray-500 hover:text-rose-400 opacity-60 group-hover/opt:opacity-100 transition-opacity"
                                  title="Excluir Alternativa"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}

                          <button
                            onClick={() => onAddQuizOption(sec.id)}
                            className="w-full py-2.5 border border-dashed border-purple-500/30 hover:border-purple-500/60 text-purple-300 hover:text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all bg-purple-500/5 hover:bg-purple-500/10"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Adicionar Alternativa</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* ── 2. BLOCO DE QUIZ: CARDS VISUAIS COM IMAGEM ── */}
                    {sec.type === 'quiz_image_choice' && (
                      <div className="space-y-6 max-w-3xl mx-auto">
                        <div className="text-center space-y-2">
                          <span className="text-[10px] font-black uppercase text-cyan-400 bg-cyan-500/20 px-3 py-1 rounded-full border border-cyan-500/30 inline-block">
                            Passo {index + 1}: Escolha com Imagens
                          </span>
                          <textarea
                            rows={2}
                            value={sec.headline || ''}
                            onChange={(e) => onUpdateSection(sec.id, { headline: e.target.value })}
                            placeholder="Pergunta visual..."
                            className="w-full bg-transparent font-black text-xl lg:text-2xl text-white text-center leading-tight focus:outline-none rounded p-1 resize-none"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          {sec.quizQuestion?.options.map((opt, oIdx) => (
                            <div key={opt.id} className="p-3 bg-black/40 border border-white/10 rounded-2xl space-y-2 group/card text-left">
                              <div className="aspect-[4/3] bg-black/60 rounded-xl overflow-hidden relative">
                                <img src={opt.imageUrl} alt={opt.label} className="w-full h-full object-cover" />
                              </div>
                              <input
                                type="text"
                                value={opt.label}
                                onChange={(e) => onUpdateQuizOption(sec.id, opt.id, { label: e.target.value })}
                                className="w-full bg-transparent font-bold text-xs text-white focus:outline-none"
                                placeholder="Título do Card..."
                              />
                              <div className="flex items-center justify-between text-[10px] text-gray-400 pt-1 border-t border-white/5">
                                <span>Pts: {opt.score || 0}</span>
                                <button
                                  onClick={() => onDeleteQuizOption(sec.id, opt.id)}
                                  className="text-gray-500 hover:text-rose-400"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>

                        <button
                          onClick={() => onAddQuizOption(sec.id)}
                          className="w-full py-2 border border-dashed border-cyan-500/30 text-cyan-300 hover:text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1 bg-cyan-500/5 hover:bg-cyan-500/10"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Adicionar Card de Imagem</span>
                        </button>
                      </div>
                    )}

                    {/* ── 3. BLOCO DE QUIZ: MINI-VSL DE TRANSIÇÃO ── */}
                    {sec.type === 'quiz_mini_vsl' && (
                      <div className="space-y-4 max-w-2xl mx-auto text-center">
                        <span className="text-[10px] font-black uppercase text-rose-400 bg-rose-500/20 px-3 py-1 rounded-full border border-rose-500/30 inline-block">
                          Passo {index + 1}: Mini-VSL de Aquecimento
                        </span>
                        <textarea
                          rows={2}
                          value={sec.headline || ''}
                          onChange={(e) => onUpdateSection(sec.id, { headline: e.target.value })}
                          className="w-full bg-transparent font-black text-xl text-white text-center leading-tight focus:outline-none resize-none"
                        />
                        <div className="aspect-video bg-black rounded-2xl border border-white/10 flex flex-col items-center justify-center shadow-xl my-3">
                          <Play className="w-10 h-10 text-rose-400 mb-1" />
                          <span className="text-xs text-gray-400">🎬 Player do Vídeo</span>
                        </div>
                        <input
                          type="text"
                          value={sec.buttonText || ''}
                          onChange={(e) => onUpdateSection(sec.id, { buttonText: e.target.value })}
                          className="px-6 py-3 bg-rose-600 text-white font-bold text-xs uppercase rounded-xl inline-block text-center"
                        />
                      </div>
                    )}

                    {/* ── 4. BLOCO DE QUIZ: CAPTURA DE LEAD (WHATSAPP) ── */}
                    {sec.type === 'quiz_lead_capture' && (
                      <div className="space-y-5 max-w-md mx-auto text-center p-6 bg-emerald-950/20 border border-emerald-500/40 rounded-3xl shadow-xl">
                        <span className="text-[10px] font-black uppercase text-emerald-400 bg-emerald-500/20 px-3 py-1 rounded-full border border-emerald-500/30 inline-block">
                          Passo {index + 1}: Captura do Lead
                        </span>
                        <textarea
                          rows={2}
                          value={sec.headline || ''}
                          onChange={(e) => onUpdateSection(sec.id, { headline: e.target.value })}
                          className="w-full bg-transparent font-black text-lg text-white text-center leading-tight focus:outline-none resize-none"
                        />
                        <div className="space-y-3 text-left">
                          <div className="p-3 bg-black/60 border border-white/10 rounded-xl flex items-center gap-2 text-xs text-gray-400">
                            <User className="w-4 h-4 text-emerald-400" />
                            <span>Campo de Nome Completo</span>
                          </div>
                          <div className="p-3 bg-black/60 border border-white/10 rounded-xl flex items-center gap-2 text-xs text-gray-400">
                            <Phone className="w-4 h-4 text-emerald-400" />
                            <span>Campo de WhatsApp (DDD + Número)</span>
                          </div>
                        </div>
                        <input
                          type="text"
                          value={sec.leadCaptureData?.submitButtonText || 'LIBERAR RESULTADO'}
                          onChange={(e) => onUpdateSection(sec.id, {
                            leadCaptureData: {
                              ...sec.leadCaptureData,
                              submitButtonText: e.target.value,
                              requireName: true,
                              requirePhone: true
                            }
                          })}
                          className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-black text-xs uppercase rounded-xl shadow-lg shadow-emerald-500/25 text-center cursor-pointer"
                        />
                      </div>
                    )}

                    {/* ── 5. BLOCO DE QUIZ: CARREGAMENTO PSICOLÓGICO ── */}
                    {sec.type === 'quiz_diagnostic_loading' && (
                      <div className="py-8 space-y-4 text-center max-w-md mx-auto">
                        <span className="text-[10px] font-black uppercase text-amber-400 bg-amber-500/20 px-3 py-1 rounded-full border border-amber-500/30 inline-block">
                          Passo {index + 1}: Carregamento Psicológico
                        </span>
                        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto my-4" />
                        <textarea
                          rows={2}
                          value={sec.headline || ''}
                          onChange={(e) => onUpdateSection(sec.id, { headline: e.target.value })}
                          className="w-full bg-transparent font-black text-lg text-white text-center leading-tight focus:outline-none resize-none"
                        />
                        <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 w-3/4 animate-pulse" />
                        </div>
                      </div>
                    )}

                    {/* ── 6. BLOCO DE QUIZ: RESULTADO & OFERTA PERSONALIZADA ── */}
                    {sec.type === 'quiz_result_pitch' && (
                      <div className="p-6 bg-gradient-to-b from-[#0e1738] to-[#080d21] border-2 border-purple-500/40 rounded-3xl space-y-5 text-center max-w-2xl mx-auto shadow-2xl shadow-purple-500/10">
                        <span className="text-xs font-black uppercase text-purple-400 bg-purple-500/20 px-4 py-1.5 rounded-full border border-purple-500/30 inline-block">
                          {sec.badge || '🏆 Diagnóstico Concluído'}
                        </span>
                        <textarea
                          rows={2}
                          value={sec.headline || ''}
                          onChange={(e) => onUpdateSection(sec.id, { headline: e.target.value })}
                          className="w-full bg-transparent font-black text-2xl text-white text-center leading-tight focus:outline-none resize-none"
                        />
                        <div className="text-3xl font-black text-white">
                          {sec.pricingData?.installments || `R$ ${sec.pricingData?.offerPrice}`}
                        </div>
                        <input
                          type="text"
                          value={sec.buttonText || 'QUERO MEU ACESSO AGORA'}
                          onChange={(e) => onUpdateSection(sec.id, { buttonText: e.target.value })}
                          className="w-full py-4 bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-black text-xs uppercase rounded-2xl shadow-xl shadow-purple-500/25 text-center cursor-pointer"
                        />
                      </div>
                    )}

                    {/* ── 7. BLOCOS DE PÁGINA DE VENDAS ── */}
                    {sec.type === 'image_banner' && (
                      <div className="space-y-4 text-center max-w-4xl mx-auto">
                        <textarea
                          rows={2}
                          value={sec.headline || ''}
                          onChange={(e) => onUpdateSection(sec.id, { headline: e.target.value })}
                          className="w-full bg-transparent font-black text-xl lg:text-2xl text-white text-center leading-tight focus:outline-none rounded p-1 resize-none"
                        />
                        <div className="rounded-2xl border border-white/10 overflow-hidden shadow-2xl bg-black/60 aspect-[16/9] max-h-96 flex items-center justify-center">
                          <img src={sec.imageUrl} alt="Banner" className="w-full h-full object-cover" />
                        </div>
                      </div>
                    )}

                    {sec.type === 'image_social_proof' && (
                      <div className="space-y-6 text-center">
                        <textarea
                          rows={2}
                          value={sec.headline || ''}
                          onChange={(e) => onUpdateSection(sec.id, { headline: e.target.value })}
                          className="w-full bg-transparent font-black text-xl lg:text-2xl text-white text-center leading-tight focus:outline-none rounded p-1 resize-none"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          {sec.imageGallery?.map((item, gIdx) => (
                            <div key={item.id} className="p-3 bg-black/40 border border-white/10 rounded-2xl space-y-2 text-left">
                              <img src={item.imageUrl} alt={item.title} className="w-full aspect-[4/3] object-cover rounded-xl" />
                              <h5 className="text-xs font-bold text-white">{item.title}</h5>
                              <p className="text-[10px] text-gray-400">{item.caption}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {sec.type === 'cta_button_block' && (
                      <div className="text-center max-w-2xl mx-auto space-y-5 p-6 bg-gradient-to-b from-[#0e1738] to-[#080d21] border border-emerald-500/40 rounded-3xl shadow-xl">
                        <textarea
                          rows={2}
                          value={sec.headline || ''}
                          onChange={(e) => onUpdateSection(sec.id, { headline: e.target.value })}
                          className="w-full bg-transparent font-black text-xl lg:text-2xl text-white text-center leading-tight focus:outline-none resize-none"
                        />
                        <input
                          type="text"
                          value={sec.buttonText || ''}
                          onChange={(e) => onUpdateSection(sec.id, { buttonText: e.target.value })}
                          className="px-8 py-4 bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-600 text-white text-xs sm:text-sm font-black uppercase rounded-2xl shadow-xl text-center focus:outline-none cursor-pointer inline-block"
                        />
                      </div>
                    )}

                    {sec.type === 'hero_vsl' && (
                      <div className="space-y-5 text-center max-w-3xl mx-auto">
                        <textarea
                          rows={2}
                          value={sec.headline || ''}
                          onChange={(e) => onUpdateSection(sec.id, { headline: e.target.value })}
                          className="w-full bg-transparent font-black text-xl sm:text-2xl lg:text-3xl text-white text-center leading-tight focus:outline-none rounded p-1 resize-none"
                        />
                        <div className="aspect-video bg-black/80 rounded-2xl border border-white/10 flex flex-col items-center justify-center p-4 relative shadow-2xl my-4">
                          <Play className="w-12 h-12 text-indigo-300 opacity-80" />
                        </div>
                      </div>
                    )}

                    {/* Inserir Bloco Entre Seções */}
                    <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 opacity-0 hover:opacity-100 transition-opacity z-10">
                      <button
                        onClick={() => onAddSection(mode === 'quiz_funnel' ? 'quiz_question' : 'cta_button_block', '1_col_center', index)}
                        className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-lg shadow-indigo-600/50"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Inserir Bloco Aqui</span>
                      </button>
                    </div>

                  </div>
                );
              })}
            </div>

          </div>

        </div>
  );
}
