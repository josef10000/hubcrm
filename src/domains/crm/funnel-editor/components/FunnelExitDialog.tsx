import { AlertTriangle, Save, Trash2 } from 'lucide-react';
interface Props { setShowExitModal: (open: boolean) => void; isNew: boolean; handleManualSave: (andExit?: boolean) => Promise<void>; saving: boolean; handleDiscardAndExit: () => Promise<void>; discarding: boolean }
export function FunnelExitDialog({ setShowExitModal, isNew, handleManualSave, saving, handleDiscardAndExit, discarding }: Props) { return (
          <div
            onMouseDown={event => { if (event.target === event.currentTarget) setShowExitModal(false); }}
            className="fixed inset-0 z-[999999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-[#0b1024] border border-white/10 rounded-3xl shadow-2xl p-6 space-y-6 text-white text-center"
            >
              <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-black">Deseja salvar o funil antes de sair?</h3>
                <p className="text-xs text-gray-300 leading-relaxed">
                  Você tem alterações neste funil. Se sair sem salvar, as modificações serão perdidas
                  {isNew && ' e nenhum rascunho em branco ficará na sua lista'}.
                </p>
              </div>
              <div className="space-y-2.5 pt-2">
                <button
                  onClick={() => handleManualSave(true)}
                  disabled={saving}
                  className="w-full py-3.5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>Salvar e Sair</span>
                </button>
                <button
                  onClick={handleDiscardAndExit}
                  disabled={discarding}
                  className="w-full py-3.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{isNew ? 'Descartar e Não Criar Rascunho' : 'Sair sem Salvar'}</span>
                </button>
                <button
                  onClick={() => setShowExitModal(false)}
                  className="w-full py-2.5 text-xs text-gray-400 hover:text-white transition-colors"
                >
                  Continuar Editando
                </button>
              </div>
            </div>
          </div>
);
}
