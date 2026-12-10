import React from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { usePageQuizEditorController } from '../hooks/usePageQuizEditorController';
import { 
  ArrowLeft, Save, Plus, Trash2, Smartphone, Monitor, Play, 
  Sparkles, Eye, ChevronUp, ChevronDown, CheckCircle2, 
  HelpCircle, MessageCircle, DollarSign, ShieldCheck, Video, 
  Image as ImageIcon, Layers, RefreshCw, X, ArrowRight, Star,
  Columns, LayoutGrid, AlignCenter, FileText, Check, Copy,
  Quote, Zap, MoveUp, MoveDown, Pencil, Download, Code,
  Clock, Shield, CreditCard, Lock, CheckCheck, XCircle,
  AlertTriangle, User, Phone, Mail
} from 'lucide-react';
import { useAuth } from '@auth';
import { PageQuizSimulatorModal } from '../page-quiz/components/PageQuizSimulatorModal';
import { SalesPagePreviewModal } from '../page-quiz/components/SalesPagePreviewModal';
import { PageQuizSectionCatalog } from '../page-quiz/components/PageQuizSectionCatalog';
import { PageQuizCanvas } from '../page-quiz/components/PageQuizCanvas';

export default function PageQuizEditorView() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const isNew = searchParams.get('isNew') === 'true';
  const navigate = useNavigate();
  const { userProfile } = useAuth();
  const orgId = userProfile?.orgId;

  const {
    blueprint,
    setBlueprint,
    loading,
    setLoading,
    saving,
    setSaving,
    isDirty,
    setIsDirty,
    showExitModal,
    setShowExitModal,
    discarding,
    setDiscarding,
    mode,
    setMode,
    sections,
    setSections,
    deviceView,
    setDeviceView,
    activeSectionId,
    setActiveSectionId,
    isOnlinePreviewOpen,
    setIsOnlinePreviewOpen,
    onlinePreviewDevice,
    setOnlinePreviewDevice,
    isQuizSimulatorOpen,
    setIsQuizSimulatorOpen,
    quizSimulatorStepIndex,
    setQuizSimulatorStepIndex,
    quizSimulatorAnswers,
    setQuizSimulatorAnswers,
    quizSimulatorProgress,
    setQuizSimulatorProgress,
    simulatorLeadName,
    setSimulatorLeadName,
    simulatorLeadPhone,
    setSimulatorLeadPhone,
    loadData,
    handleAddSection,
    handleUpdateSection,
    handleMoveSection,
    handleDuplicateSection,
    handleDeleteSection,
    handleAddQuizOption,
    handleUpdateQuizOption,
    handleDeleteQuizOption,
    handleSave,
    handleBackNavigation,
    handleDiscardAndExit,
    generateInstructionsText,
    handleCopyInstructions
  } = usePageQuizEditorController({ id, isNew, orgId, navigate });

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#050914] text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-400">Carregando Estúdio...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-[#050914] text-white overflow-hidden">
      
      {/* ── CABEÇALHO DO ESTÚDIO ────────────────────────────────────────────── */}
      <header className="h-16 bg-[#080e21]/95 border-b border-white/10 px-6 flex items-center justify-between z-30 shrink-0 backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <button
            onClick={handleBackNavigation}
            className="p-2 text-gray-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors"
            title="Voltar para Fluxos"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div>
            <div className="flex items-center gap-2">
              <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${
                mode === 'quiz_funnel'
                  ? 'bg-purple-500/10 text-purple-300 border-purple-500/30'
                  : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
              }`}>
                {mode === 'quiz_funnel' ? '🧠 Construtor de Quiz' : '📄 Construtor de Páginas'}
              </span>
              <span className="text-xs text-gray-500">•</span>
              <input
                type="text"
                value={blueprint?.title || ''}
                onChange={(e) => {
                  setIsDirty(true);
                  setBlueprint(prev => prev ? { ...prev, title: e.target.value } : null);
                }}
                className="bg-transparent font-black text-sm lg:text-base text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded px-1"
                placeholder="Título do Ativo..."
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Alternador de Dispositivo */}
          <div className="hidden sm:flex items-center bg-black/40 border border-white/10 p-1 rounded-xl text-xs">
            <button
              onClick={() => setDeviceView('desktop')}
              className={`p-1.5 px-2.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                deviceView === 'desktop' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Desktop</span>
            </button>
            <button
              onClick={() => setDeviceView('mobile')}
              className={`p-1.5 px-2.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                deviceView === 'mobile' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobile</span>
            </button>
          </div>

          {/* Botão de Simulação */}
          {mode === 'sales_page' ? (
            <button
              onClick={() => setIsOnlinePreviewOpen(true)}
              className="px-3.5 py-2 bg-indigo-600/30 hover:bg-indigo-600 text-indigo-200 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border border-indigo-500/40 shadow-sm"
            >
              <Eye className="w-3.5 h-3.5 text-indigo-300" />
              <span>Visualizar Online</span>
            </button>
          ) : (
            <button
              onClick={() => {
                setQuizSimulatorStepIndex(0);
                setQuizSimulatorAnswers({});
                setSimulatorLeadName('');
                setSimulatorLeadPhone('');
                setIsQuizSimulatorOpen(true);
              }}
              className="px-3.5 py-2 bg-purple-600/30 hover:bg-purple-600 text-purple-200 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border border-purple-500/40 shadow-sm"
            >
              <Play className="w-3.5 h-3.5 text-purple-300" />
              <span>Simulador de Quiz</span>
            </button>
          )}

          <button
            onClick={handleCopyInstructions}
            className="px-3 py-2 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border border-white/10"
            title="Copiar todas as instruções"
          >
            <Copy className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Copiar Instruções</span>
          </button>

          <button
            onClick={() => handleSave(false)}
            disabled={saving}
            className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-500/25 flex items-center gap-1.5 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Salvando...' : 'Salvar'}</span>
          </button>
        </div>
      </header>

      {/* ── CORPO PRINCIPAL: CANVAS VISUAL DA PÁGINA ────────────────────────── */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        
        <PageQuizSectionCatalog mode={mode} onAddSection={handleAddSection} />

        {/* ── ÁREA CENTRAL: WIREFRAME VISUAL COM EDIÇÃO COMPLETA ─────────────── */}
        <PageQuizCanvas
          mode={mode}
          deviceView={deviceView}
          sections={sections}
          activeSectionId={activeSectionId}
          onSelectSection={setActiveSectionId}
          onMoveSection={handleMoveSection}
          onDuplicateSection={handleDuplicateSection}
          onDeleteSection={handleDeleteSection}
          onUpdateSection={handleUpdateSection}
          onAddQuizOption={handleAddQuizOption}
          onUpdateQuizOption={handleUpdateQuizOption}
          onDeleteQuizOption={handleDeleteQuizOption}
          onAddSection={handleAddSection}
        />

      </div>

      <PageQuizSimulatorModal
        isOpen={isQuizSimulatorOpen}
        onClose={() => setIsQuizSimulatorOpen(false)}
        sections={sections}
        stepIndex={quizSimulatorStepIndex}
        setStepIndex={setQuizSimulatorStepIndex}
        setAnswers={setQuizSimulatorAnswers}
        progress={quizSimulatorProgress}
        leadName={simulatorLeadName}
        setLeadName={setSimulatorLeadName}
        leadPhone={simulatorLeadPhone}
        setLeadPhone={setSimulatorLeadPhone}
      />
      <SalesPagePreviewModal
        isOpen={isOnlinePreviewOpen}
        onClose={() => setIsOnlinePreviewOpen(false)}
        sections={sections}
        device={onlinePreviewDevice}
        onDeviceChange={setOnlinePreviewDevice}
      />

      {/* ── 💾 MODAL DE CONFIRMAÇÃO PARA SALVAR RASCUNHO AO SAIR ────────────── */}
      {showExitModal && (
        <div 
          onMouseDown={event => { if (event.target === event.currentTarget) setShowExitModal(false); }}
          className="fixed inset-0 z-[999999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#0b1024] border border-white/10 rounded-3xl shadow-2xl p-6 space-y-6 text-white text-center"
          >
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto shadow-lg">
              <AlertTriangle className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-black text-white">
                Deseja salvar o rascunho antes de sair?
              </h3>
              <p className="text-xs text-gray-300 leading-relaxed">
                Você tem alterações neste ativo. Se optar por sair sem salvar, as modificações recentes serão descartadas {isNew && 'e nenhum rascunho indesejado será criado na sua lista'}.
              </p>
            </div>

            <div className="space-y-2.5 pt-2">
              <button
                onClick={() => handleSave(true)}
                disabled={saving}
                className="w-full py-3.5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>Salvar e Sair</span>
              </button>

              <button
                onClick={handleDiscardAndExit}
                disabled={discarding}
                className="w-full py-3.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2"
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
      )}

    </div>
  );
}
