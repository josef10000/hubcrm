import type { Dispatch, SetStateAction } from 'react';
import { ArrowRight, Play, X } from 'lucide-react';
import { toast } from 'sonner';
import type { PageQuizSection } from '@/types';

interface PageQuizSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  sections: PageQuizSection[];
  stepIndex: number;
  setStepIndex: Dispatch<SetStateAction<number>>;
  setAnswers: Dispatch<SetStateAction<Record<string, string>>>;
  progress: number;
  leadName: string;
  setLeadName: Dispatch<SetStateAction<string>>;
  leadPhone: string;
  setLeadPhone: Dispatch<SetStateAction<string>>;
}

export function PageQuizSimulatorModal({
  isOpen,
  onClose,
  sections,
  stepIndex,
  setStepIndex,
  setAnswers,
  progress,
  leadName,
  setLeadName,
  leadPhone,
  setLeadPhone,
}: PageQuizSimulatorModalProps) {
  if (!isOpen) return null;

  const currentSection = sections[stepIndex];
  const advance = () => setStepIndex(current => Math.min(current + 1, sections.length - 1));
  const chooseOption = (sectionId: string, optionId: string) => {
    setAnswers(previous => ({ ...previous, [sectionId]: optionId }));
    advance();
  };

  return (
    <div
      onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}
      className="fixed inset-0 z-[99999] bg-black/85 backdrop-blur-lg flex items-center justify-center p-4 animate-in fade-in"
    >
      <div
        onClick={event => event.stopPropagation()}
        className="w-full max-w-sm h-[720px] bg-[#060a16] border border-purple-500/40 rounded-3xl shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="p-3.5 bg-black/80 border-b border-white/10 flex items-center justify-between shrink-0">
          <span className="text-[10px] font-black uppercase bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded-full border border-purple-500/30">
            Simulador Ao Vivo • Passo {stepIndex + 1}/{sections.length}
          </span>
          <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/10" aria-label="Fechar simulador">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-gradient-to-b from-[#090f24] to-[#040711] flex flex-col justify-between">
          {currentSection && (
            <div className="space-y-6 text-center animate-in fade-in slide-in-from-right-4">
              <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 transition-all duration-300"
                  style={{ width: `${Math.round(((stepIndex + 1) / sections.length) * 100)}%` }}
                />
              </div>

              <h3 className="text-base font-black text-white leading-snug">
                {currentSection.headline || currentSection.title}
              </h3>
              {currentSection.subtitle && <p className="text-xs text-gray-300">{currentSection.subtitle}</p>}

              {(currentSection.type === 'quiz_question' || currentSection.type === 'quiz_image_choice') && currentSection.quizQuestion?.options && (
                <div className={`${currentSection.type === 'quiz_image_choice' ? 'grid grid-cols-1 gap-2.5' : 'space-y-2.5'} text-left pt-2`}>
                  {currentSection.quizQuestion.options.map(option => (
                    <button
                      key={option.id}
                      onClick={() => chooseOption(currentSection.id, option.id)}
                      className={currentSection.type === 'quiz_image_choice'
                        ? 'w-full p-3 bg-white/[0.04] hover:bg-cyan-600/30 border border-white/10 hover:border-cyan-500/50 rounded-2xl flex items-center gap-3 group active:scale-[0.98] transition-all'
                        : 'w-full p-3.5 rounded-2xl bg-white/[0.04] hover:bg-purple-600/30 border border-white/10 hover:border-purple-500/50 text-white text-xs font-bold transition-all flex items-center justify-between group active:scale-[0.98]'}
                    >
                      {currentSection.type === 'quiz_image_choice' && (
                        <img src={option.imageUrl} alt={option.label} className="w-12 h-12 rounded-xl object-cover" />
                      )}
                      <span className="text-xs font-bold text-white flex-1">{option.label}</span>
                      <ArrowRight className={currentSection.type === 'quiz_image_choice' ? 'w-3.5 h-3.5 text-gray-500 group-hover:text-cyan-300' : 'w-3.5 h-3.5 text-gray-500 group-hover:text-purple-300'} />
                    </button>
                  ))}
                </div>
              )}

              {(currentSection.type === 'quiz_mini_vsl' || currentSection.type === 'hero_vsl') && (
                <div className="space-y-4">
                  <div className="aspect-video bg-black rounded-2xl border border-white/10 flex items-center justify-center">
                    <Play className="w-10 h-10 text-purple-400 opacity-80" />
                  </div>
                  <button onClick={advance} className="w-full py-3.5 bg-gradient-to-r from-purple-500 to-indigo-600 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-lg shadow-purple-500/25">
                    {currentSection.buttonText || 'CONTINUAR PARA O DIAGNÓSTICO ➔'}
                  </button>
                </div>
              )}

              {currentSection.type === 'quiz_lead_capture' && (
                <div className="space-y-3 pt-2">
                  <input type="text" value={leadName} onChange={event => setLeadName(event.target.value)} placeholder="Digite seu nome completo..." className="w-full p-3 bg-black/60 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
                  <input type="text" value={leadPhone} onChange={event => setLeadPhone(event.target.value)} placeholder="Seu WhatsApp com DDD..." className="w-full p-3 bg-black/60 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
                  <button
                    onClick={() => {
                      if (!leadName.trim() || !leadPhone.trim()) {
                        toast.error('Preencha seu nome e WhatsApp para continuar.');
                        return;
                      }
                      advance();
                    }}
                    className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-lg shadow-emerald-500/25"
                  >
                    {currentSection.leadCaptureData?.submitButtonText || 'LIBERAR DIAGNÓSTICO'}
                  </button>
                </div>
              )}

              {currentSection.type === 'quiz_diagnostic_loading' && (
                <div className="py-8 space-y-4 text-center">
                  <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
                  <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden max-w-xs mx-auto">
                    <div className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-200" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="text-xs text-emerald-300 font-bold">{progress}% concluído</p>
                </div>
              )}

              {(currentSection.type === 'quiz_result_pitch' || currentSection.type === 'pricing_box') && (
                <div className="p-5 bg-gradient-to-b from-purple-950/40 to-black/60 border border-purple-500/40 rounded-3xl space-y-4 text-center my-4">
                  <span className="text-[10px] font-black uppercase tracking-wider text-purple-300 bg-purple-500/20 px-2.5 py-1 rounded-full border border-purple-500/30">
                    {currentSection.badge || 'Diagnóstico Concluído'}
                  </span>
                  <div className="text-2xl font-black text-white">
                    {currentSection.pricingData?.installments || `R$ ${currentSection.pricingData?.offerPrice || 297}`}
                  </div>
                  <button onClick={() => toast.success('Redirecionando para o checkout da oferta personalizada...')} className="w-full py-3.5 bg-gradient-to-r from-purple-500 to-emerald-500 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-lg shadow-purple-500/25">
                    {currentSection.buttonText || 'QUERO MEU ACESSO AGORA'}
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-white/5">
            <button onClick={() => setStepIndex(current => Math.max(0, current - 1))} disabled={stepIndex === 0} className="text-xs text-gray-400 hover:text-white disabled:opacity-20">
              ← Voltar
            </button>
            <button onClick={advance} className="text-xs text-purple-400 hover:text-purple-300 font-bold">Avançar →</button>
          </div>
        </div>
      </div>
    </div>
  );
}
