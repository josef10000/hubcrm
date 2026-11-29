import type { PageQuizSectionType } from '@/types';
import { AlignCenter, CheckCheck, CheckCircle2, Columns, DollarSign, HelpCircle, Image as ImageIcon, LayoutGrid, Plus, RefreshCw, Sparkles, Video, Zap } from 'lucide-react';

interface PageQuizSectionCatalogProps {
  mode: 'sales_page' | 'quiz_funnel';
  onAddSection: (type: PageQuizSectionType, layout?: '1_col_center' | '2_col_split' | '2_col_reverse' | '3_col_grid' | 'tsl_letter', atIndex?: number) => void;
}

export function PageQuizSectionCatalog({ mode, onAddSection }: PageQuizSectionCatalogProps) {
  return (
        <div className="w-72 bg-[#080d1e] border-r border-white/10 p-4 flex flex-col gap-3 shrink-0 overflow-y-auto custom-scrollbar">
          <div>
            <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              {mode === 'quiz_funnel' ? 'Passos do Quiz' : 'Blocos da Página'}
            </h4>
            <p className="text-[10px] text-gray-400 mt-0.5">
              Clique para adicionar na estrutura:
            </p>
          </div>

          <div className="space-y-2">
            {mode === 'quiz_funnel' ? (
              /* CATÁLOGO DE PASSOS DO QUIZ */
              <>
                <button
                  onClick={() => onAddSection('quiz_question', '1_col_center')}
                  className="w-full p-2.5 rounded-xl bg-white/[0.02] hover:bg-purple-600/20 border border-white/5 hover:border-purple-500/40 text-left transition-all group flex items-center justify-between"
                >
                  <div>
                    <h5 className="text-xs font-bold text-gray-200 group-hover:text-white flex items-center gap-1.5">
                      <HelpCircle className="w-3.5 h-3.5 text-purple-400" />
                      Pergunta de Escolha Simples
                    </h5>
                    <p className="text-[10px] text-gray-400">Alternativas com pontuação</p>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-gray-500 group-hover:text-white" />
                </button>

                <button
                  onClick={() => onAddSection('quiz_image_choice', '1_col_center')}
                  className="w-full p-2.5 rounded-xl bg-white/[0.02] hover:bg-purple-600/20 border border-white/5 hover:border-purple-500/40 text-left transition-all group flex items-center justify-between"
                >
                  <div>
                    <h5 className="text-xs font-bold text-gray-200 group-hover:text-white flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                      Cards Visuais com Imagem
                    </h5>
                    <p className="text-[10px] text-gray-400">Escolha com fotos/ícones</p>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-gray-500 group-hover:text-white" />
                </button>

                <button
                  onClick={() => onAddSection('quiz_mini_vsl', '1_col_center')}
                  className="w-full p-2.5 rounded-xl bg-white/[0.02] hover:bg-purple-600/20 border border-white/5 hover:border-purple-500/40 text-left transition-all group flex items-center justify-between"
                >
                  <div>
                    <h5 className="text-xs font-bold text-gray-200 group-hover:text-white flex items-center gap-1.5">
                      <Video className="w-3.5 h-3.5 text-rose-400" />
                      Mini-VSL de Transição
                    </h5>
                    <p className="text-[10px] text-gray-400">Vídeo curto de aquecimento</p>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-gray-500 group-hover:text-white" />
                </button>

                <button
                  onClick={() => onAddSection('quiz_lead_capture', '1_col_center')}
                  className="w-full p-2.5 rounded-xl bg-white/[0.02] hover:bg-purple-600/20 border border-white/5 hover:border-purple-500/40 text-left transition-all group flex items-center justify-between"
                >
                  <div>
                    <h5 className="text-xs font-bold text-gray-200 group-hover:text-white flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      Captura de Lead (WhatsApp)
                    </h5>
                    <p className="text-[10px] text-gray-400">Nome e número antes do resultado</p>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-gray-500 group-hover:text-white" />
                </button>

                <button
                  onClick={() => onAddSection('quiz_diagnostic_loading', '1_col_center')}
                  className="w-full p-2.5 rounded-xl bg-white/[0.02] hover:bg-purple-600/20 border border-white/5 hover:border-purple-500/40 text-left transition-all group flex items-center justify-between"
                >
                  <div>
                    <h5 className="text-xs font-bold text-gray-200 group-hover:text-white flex items-center gap-1.5">
                      <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
                      Carregamento Psicológico
                    </h5>
                    <p className="text-[10px] text-gray-400">Barra de 0 a 100%</p>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-gray-500 group-hover:text-white" />
                </button>

                <button
                  onClick={() => onAddSection('quiz_result_pitch', '1_col_center')}
                  className="w-full p-2.5 rounded-xl bg-white/[0.02] hover:bg-purple-600/20 border border-white/5 hover:border-purple-500/40 text-left transition-all group flex items-center justify-between"
                >
                  <div>
                    <h5 className="text-xs font-bold text-gray-200 group-hover:text-white flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                      Resultado & Oferta Final
                    </h5>
                    <p className="text-[10px] text-gray-400">Pitch do produto recomendado</p>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-gray-500 group-hover:text-white" />
                </button>
              </>
            ) : (
              /* CATÁLOGO DE DOBRAS DA PÁGINA DE VENDAS */
              <>
                <button
                  onClick={() => onAddSection('hero_vsl', '1_col_center')}
                  className="w-full p-2.5 rounded-xl bg-white/[0.02] hover:bg-indigo-600/20 border border-white/5 hover:border-indigo-500/40 text-left transition-all group flex items-center justify-between"
                >
                  <div>
                    <h5 className="text-xs font-bold text-gray-200 group-hover:text-white flex items-center gap-1.5">
                      <AlignCenter className="w-3.5 h-3.5 text-indigo-400" />
                      Hero com VSL (1 Coluna)
                    </h5>
                    <p className="text-[10px] text-gray-400">Headline + Vídeo + Botão</p>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-gray-500 group-hover:text-white" />
                </button>

                <button
                  onClick={() => onAddSection('pain_mirror', '2_col_split')}
                  className="w-full p-2.5 rounded-xl bg-white/[0.02] hover:bg-indigo-600/20 border border-white/5 hover:border-indigo-500/40 text-left transition-all group flex items-center justify-between"
                >
                  <div>
                    <h5 className="text-xs font-bold text-gray-200 group-hover:text-white flex items-center gap-1.5">
                      <Columns className="w-3.5 h-3.5 text-rose-400" />
                      Split: Texto + Mídia (50/50)
                    </h5>
                    <p className="text-[10px] text-gray-400">Copy + Bullets na esq.</p>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-gray-500 group-hover:text-white" />
                </button>

                <button
                  onClick={() => onAddSection('image_banner', '1_col_center')}
                  className="w-full p-2.5 rounded-xl bg-white/[0.02] hover:bg-indigo-600/20 border border-white/5 hover:border-indigo-500/40 text-left transition-all group flex items-center justify-between"
                >
                  <div>
                    <h5 className="text-xs font-bold text-gray-200 group-hover:text-white flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
                      Imagem / Banner Full-Width
                    </h5>
                    <p className="text-[10px] text-gray-400">Mockup ou foto do produto</p>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-gray-500 group-hover:text-white" />
                </button>

                <button
                  onClick={() => onAddSection('image_social_proof', '3_col_grid')}
                  className="w-full p-2.5 rounded-xl bg-white/[0.02] hover:bg-indigo-600/20 border border-white/5 hover:border-indigo-500/40 text-left transition-all group flex items-center justify-between"
                >
                  <div>
                    <h5 className="text-xs font-bold text-gray-200 group-hover:text-white flex items-center gap-1.5">
                      <LayoutGrid className="w-3.5 h-3.5 text-cyan-400" />
                      Mural de Prints & Provas
                    </h5>
                    <p className="text-[10px] text-gray-400">Grade de prints de WhatsApp</p>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-gray-500 group-hover:text-white" />
                </button>

                <button
                  onClick={() => onAddSection('cta_button_block', '1_col_center')}
                  className="w-full p-2.5 rounded-xl bg-white/[0.02] hover:bg-indigo-600/20 border border-white/5 hover:border-indigo-500/40 text-left transition-all group flex items-center justify-between"
                >
                  <div>
                    <h5 className="text-xs font-bold text-gray-200 group-hover:text-white flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-400" />
                      Botão de CTA & Oferta
                    </h5>
                    <p className="text-[10px] text-gray-400">Botão pulsante com selos</p>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-gray-500 group-hover:text-white" />
                </button>

                <button
                  onClick={() => onAddSection('comparison_table', '1_col_center')}
                  className="w-full p-2.5 rounded-xl bg-white/[0.02] hover:bg-indigo-600/20 border border-white/5 hover:border-indigo-500/40 text-left transition-all group flex items-center justify-between"
                >
                  <div>
                    <h5 className="text-xs font-bold text-gray-200 group-hover:text-white flex items-center gap-1.5">
                      <CheckCheck className="w-3.5 h-3.5 text-teal-400" />
                      Tabela Comparativa
                    </h5>
                    <p className="text-[10px] text-gray-400">Nosso Método vs Outros</p>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-gray-500 group-hover:text-white" />
                </button>

                <button
                  onClick={() => onAddSection('pricing_box', '1_col_center')}
                  className="w-full p-2.5 rounded-xl bg-white/[0.02] hover:bg-indigo-600/20 border border-white/5 hover:border-indigo-500/40 text-left transition-all group flex items-center justify-between"
                >
                  <div>
                    <h5 className="text-xs font-bold text-gray-200 group-hover:text-white flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                      Box de Oferta & Checkout
                    </h5>
                    <p className="text-[10px] text-gray-400">Preço, parcelas e bônus</p>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-gray-500 group-hover:text-white" />
                </button>

                <button
                  onClick={() => onAddSection('faq_accordion', '1_col_center')}
                  className="w-full p-2.5 rounded-xl bg-white/[0.02] hover:bg-indigo-600/20 border border-white/5 hover:border-indigo-500/40 text-left transition-all group flex items-center justify-between"
                >
                  <div>
                    <h5 className="text-xs font-bold text-gray-200 group-hover:text-white flex items-center gap-1.5">
                      <HelpCircle className="w-3.5 h-3.5 text-amber-300" />
                      FAQ em Acordeão
                    </h5>
                    <p className="text-[10px] text-gray-400">Perguntas frequentes</p>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-gray-500 group-hover:text-white" />
                </button>
              </>
            )}
          </div>
        </div>

  );
}
