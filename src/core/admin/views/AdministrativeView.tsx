import React from 'react';
import { 
  Shield, CheckCircle, Trash2, Plus, FileText, Image as ImageIcon, 
  Copy, Globe, Star, BookOpen, Settings, Calculator, Megaphone,
  Activity, RefreshCw
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useCRM } from '@crm';
import { db } from '@/lib/firebase';
import { authFetch } from '@/lib/authFetch';
import { doc, setDoc, onSnapshot } from 'firebase/firestore';
import { toast } from 'sonner';
import { OnboardingQuestion } from '@/types';
import { usePermissions } from '@auth';
import { useAuth } from '@auth';
import { useDialog } from '@auth';
import TagManager from '@admin/components/TagManager';
import CFOSimulator from '@admin/components/CFOSimulator';
import AnnouncementManager from '@admin/components/AnnouncementManager';


const formatExecutionDate = (value: any): string => {
  if (!value) return 'Não executado';
  
  // Se for um número ou string numérica (timestamp)
  if (typeof value === 'number' || (!isNaN(Number(value)) && !isNaN(parseFloat(value)))) {
    const date = new Date(Number(value));
    const now = new Date();
    
    const isToday = date.getDate() === now.getDate() &&
                    date.getMonth() === now.getMonth() &&
                    date.getFullYear() === now.getFullYear();
                    
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday = date.getDate() === yesterday.getDate() &&
                        date.getMonth() === yesterday.getMonth() &&
                        date.getFullYear() === yesterday.getFullYear();
                        
    const timeStr = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    
    if (isToday) return `Hoje, ${timeStr}`;
    if (isYesterday) return `Ontem, ${timeStr}`;
    
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }) + `, ${timeStr}`;
  }
  
  return String(value);
};

export default function AdministrativeView() {
  const {
    defaultStages,
    setDefaultStages,
    onboardingQuestions,
    setOnboardingQuestions,
    checkoutTitle,
    setCheckoutTitle,
    checkoutDescription,
    setCheckoutDescription,
    csatTitle,
    setCsatTitle,
    csatQuestion,
    setCsatQuestion,
    beginnerGuideArticleId,
    setBeginnerGuideArticleId,
    effectiveOrgId,
  } = useCRM();

  // Fallbacks para evitar erro de .map() em undefined
  const stages = defaultStages || [];
  const questions = onboardingQuestions || [];
  
  const { userProfile } = useAuth();
  const { hasPermission } = usePermissions();
  const { confirm, alert } = useDialog();
  type AdminTab = 'workflows' | 'sales' | 'cfo' | 'announcements' | 'operations';
  const [activeAdminTab, setActiveAdminTab] = React.useState<AdminTab>('workflows');

  const [usageData, setUsageData] = React.useState<{ lastBillingScan: unknown; lastCfoSync: unknown }>({
    lastBillingScan: null,
    lastCfoSync: null
  });

  React.useEffect(() => {
    if (!effectiveOrgId) return;
    const docRef = doc(db, 'organizations', effectiveOrgId, 'settings', 'usage');
    const unsub = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setUsageData({
          lastBillingScan: data.lastBillingScan ?? null,
          lastCfoSync: data.lastCfoSync ?? null
        });
      }
    }, (error) => {
      console.error("Erro ao escutar execução das rotinas:", error);
    });
    return () => unsub();
  }, [effectiveOrgId]);

  const handleForceTaskExecution = async (taskKey: string, taskName: string) => {
    const toastId = toast.loading(`Iniciando execução da rotina: ${taskName}...`);
    try {
      const response = await authFetch('/api/system_handler?action=force-task', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ taskKey })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Erro HTTP ${response.status}`);
      }

      toast.dismiss(toastId);
      toast.success(`Rotina "${taskName}" executada e sincronizada com sucesso!`);
    } catch (e: any) {
      toast.dismiss(toastId);
      toast.error(`Erro ao executar rotina "${taskName}": ${e.message}`);
    }
  };

  if (!hasPermission('MANAGE_SETTINGS')) {
    return (
      <div className="flex-1 flex items-center justify-center p-12">
        <div className="text-center">
          <Shield size={48} className="mx-auto text-gray-400 mb-4" />
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Acesso Restrito</h2>
          <p className="text-gray-500">Apenas administradores podem acessar esta área.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-transparent custom-scrollbar relative z-10">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-primary-500/10 rounded-2xl text-primary-500 shadow-inner">
              <Shield size={32} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Painel Administrativo</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">Configure processos, canais de vendas e planejamento financeiro da organização.</p>
            </div>
          </div>
        </div>

        {/* Navegação por Abas Premium em Glassmorphism sem scrollbar feia */}
        <div className="flex gap-2 pt-1.5 px-1.5 pb-2.5 bg-black/20 backdrop-blur-xl border border-gray-200 dark:border-white/10 rounded-2xl mb-8 overflow-x-auto custom-scrollbar shrink-0 max-w-4xl shadow-xl">
          <button
            onClick={() => setActiveAdminTab('workflows')}
            className={`relative flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors duration-300 ${
              activeAdminTab === 'workflows'
                ? 'text-white'
                : 'text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {activeAdminTab === 'workflows' && (
              <motion.div
                layoutId="activeAdminTab"
                className="absolute inset-0 bg-primary-500 rounded-xl shadow-lg shadow-primary-500/20"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              <Settings size={16} />
              <span>Processos & Fluxos</span>
            </span>
          </button>
          <button
            onClick={() => setActiveAdminTab('sales')}
            className={`relative flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors duration-300 ${
              activeAdminTab === 'sales'
                ? 'text-white'
                : 'text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {activeAdminTab === 'workflows' && <div className="mt-8"><TagManager /></div>}

          {activeAdminTab === 'sales' && (
              <motion.div
                layoutId="activeAdminTab"
                className="absolute inset-0 bg-primary-500 rounded-xl shadow-lg shadow-primary-500/20"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              <Globe size={16} />
              <span>Vendas & Satisfação</span>
            </span>
          </button>
          <button
            onClick={() => setActiveAdminTab('cfo')}
            className={`relative flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors duration-300 ${
              activeAdminTab === 'cfo'
                ? 'text-white'
                : 'text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {activeAdminTab === 'cfo' && (
              <motion.div
                layoutId="activeAdminTab"
                className="absolute inset-0 bg-primary-500 rounded-xl shadow-lg shadow-primary-500/20"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              <Calculator size={16} />
              <span>Planejamento & CFO</span>
            </span>
          </button>
          <button
            onClick={() => setActiveAdminTab('announcements')}
            className={`relative flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors duration-300 ${
              activeAdminTab === 'announcements'
                ? 'text-white'
                : 'text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {activeAdminTab === 'announcements' && (
              <motion.div
                layoutId="activeAdminTab"
                className="absolute inset-0 bg-primary-500 rounded-xl shadow-lg shadow-primary-500/20"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              <Megaphone size={16} />
              <span>Mural de Avisos</span>
            </span>
          </button>
          <button
            onClick={() => setActiveAdminTab('operations')}
            className={`relative flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors duration-300 ${
              activeAdminTab === 'operations'
                ? 'text-white'
                : 'text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {activeAdminTab === 'operations' && (
              <motion.div
                layoutId="activeAdminTab"
                className="absolute inset-0 bg-primary-500 rounded-xl shadow-lg shadow-primary-500/20"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              <Activity size={16} />
              <span>Rotinas</span>
            </span>
          </button>
        </div>

        {/* Conteúdo com animação suave de entrada */}
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
          {activeAdminTab === 'workflows' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-black/40 backdrop-blur-xl border border-gray-200 dark:border-white/10 rounded-3xl p-8 shadow-lg text-left">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6 flex items-center">
                  <CheckCircle className="mr-2 text-primary-500" size={20} />
                  Etapas do Projeto (Fluxo Padrão)
                </h3>
                <div className="space-y-4">
                  {stages.map((stage: any, index: number) => (
                    <div key={stage.id} className="flex items-center gap-3">
                      <span className="w-6 h-6 flex items-center justify-center bg-primary-500/10 border border-primary-500/20 text-primary-500 rounded-full text-xs font-bold font-mono">
                        {index + 1}
                      </span>
                      <input
                        type="text"
                        value={stage.name}
                        onChange={(e) => {
                          const newStages = [...stages];
                          newStages[index].name = e.target.value;
                          setDefaultStages(newStages);
                        }}
                        className="flex-1 px-4 py-2 bg-black/40 border border-gray-300 dark:border-white/10 text-gray-900 dark:text-white rounded-xl outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 transition-all"
                      />
                      <button 
                        onClick={async () => {
                          const ok = await confirm({
                            title: 'Excluir Etapa',
                            message: 'Deseja remover esta etapa do fluxo padrão?',
                            confirmText: 'Excluir',
                            variant: 'danger'
                          });
                          if (ok) {
                            setDefaultStages(stages.filter((s: any) => s.id !== stage.id));
                          }
                        }} 
                        className="text-gray-400 hover:text-red-500 transition-colors p-2 hover:bg-white/5 rounded-lg"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))}

                  <button
                    onClick={() => setDefaultStages([...stages, { id: Math.random().toString(36).substring(7), name: 'Nova Etapa', completed: false }])}
                    className="w-full py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs text-gray-400 hover:text-white font-bold transition-all"
                  >
                    + Adicionar Etapa
                  </button>
                  <button
                    onClick={async () => {
                      await setDoc(doc(db, 'organizations', effectiveOrgId, 'settings', 'preferences'), { defaultStages: stages }, { merge: true });
                      toast.success('Etapas salvas com sucesso!');
                    }}
                    className="w-full py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-bold active:scale-95 transition-all shadow-lg shadow-primary-500/20"
                  >
                    Salvar Etapas
                  </button>
                </div>
              </div>


            </div>
          )}

          {activeAdminTab === 'sales' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-black/40 backdrop-blur-xl border border-gray-200 dark:border-white/10 rounded-3xl p-8 shadow-lg text-left">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6 flex items-center">
                  <Globe className="mr-2 text-primary-500" size={20} />
                  Checkout & Vendas
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2 ml-1">Título do Checkout</label>
                    <input
                      type="text"
                      value={checkoutTitle}
                      onChange={(e) => setCheckoutTitle(e.target.value)}
                      className="w-full px-4 py-2.5 bg-black/40 border border-white/10 rounded-xl outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 transition-all text-sm text-gray-900 dark:text-white"
                      placeholder="Ex: Assinatura Mensal HubCRM"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2 ml-1">Descrição</label>
                    <textarea
                      value={checkoutDescription}
                      onChange={(e) => setCheckoutDescription(e.target.value)}
                      className="w-full h-28 px-4 py-2.5 bg-black/40 border border-white/10 rounded-xl resize-none outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 transition-all text-sm text-gray-900 dark:text-white"
                      placeholder="Descreva as vantagens ou condições do serviço..."
                    />
                  </div>
                  <button
                    onClick={async () => {
                      await setDoc(doc(db, 'organizations', effectiveOrgId, 'settings', 'preferences'), { 
                        checkoutTitle, 
                        checkoutDescription 
                      }, { merge: true });
                      toast.success('Configurações de checkout salvas!');
                    }}
                    className="w-full py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-bold active:scale-95 transition-all shadow-lg shadow-primary-500/20"
                  >
                    Salvar Checkout
                  </button>
                  <div className="p-4 bg-primary-500/5 border border-primary-500/20 rounded-2xl mt-2 animate-in fade-in duration-300">
                    <label className="block text-[10px] font-black text-primary-500 uppercase mb-2 tracking-wider">Link de Contratação Pública</label>
                    <div className="flex gap-2 items-center bg-black/20 p-2.5 rounded-xl border border-white/5">
                      <input 
                        readOnly 
                        value={`${window.location.origin}/checkout/${effectiveOrgId}`}
                        className="flex-1 bg-transparent text-xs text-gray-400 outline-none font-mono font-medium truncate" 
                      />
                      <button 
                        onClick={() => { 
                          navigator.clipboard.writeText(`${window.location.origin}/checkout/${effectiveOrgId}`);
                          toast.success('Link copiado com sucesso!'); 
                        }} 
                        className="text-primary-500 hover:text-primary-400 p-1.5 hover:bg-white/5 rounded-lg transition-all"
                      >
                        <Copy size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-black/40 backdrop-blur-xl border border-gray-200 dark:border-white/10 rounded-3xl p-8 shadow-lg text-left">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6 flex items-center">
                  <Star className="mr-2 text-primary-500" size={20} />
                  Satisfação (CSAT)
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2 ml-1">Título da Pesquisa</label>
                    <input
                      type="text"
                      value={csatTitle}
                      onChange={(e) => setCsatTitle(e.target.value)}
                      className="w-full px-4 py-2.5 bg-black/40 border border-white/10 rounded-xl outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 transition-all text-sm text-gray-900 dark:text-white"
                      placeholder="Ex: Como foi seu atendimento?"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2 ml-1">Pergunta Principal</label>
                    <textarea
                      value={csatQuestion}
                      onChange={(e) => setCsatQuestion(e.target.value)}
                      className="w-full h-28 px-4 py-2.5 bg-black/40 border border-white/10 rounded-xl resize-none outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 transition-all text-sm text-gray-900 dark:text-white"
                      placeholder="Ex: De 0 a 10, qual nota você daria para o suporte recebido?"
                    />
                  </div>
                  <button
                    onClick={async () => {
                      await setDoc(doc(db, 'organizations', effectiveOrgId, 'settings', 'preferences'), { 
                        csatTitle, 
                        csatQuestion 
                      }, { merge: true });
                      toast.success('Configurações de CSAT salvas!');
                    }}
                    className="w-full py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-bold active:scale-95 transition-all shadow-lg shadow-primary-500/20"
                  >
                    Salvar CSAT
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeAdminTab === 'cfo' && (
            <CFOSimulator effectiveOrgId={effectiveOrgId} />
          )}

          {activeAdminTab === 'announcements' && (
            <AnnouncementManager effectiveOrgId={effectiveOrgId} />
          )}
          {activeAdminTab === 'operations' && (
            <div className="bg-black/40 backdrop-blur-xl border border-gray-200 dark:border-white/10 rounded-3xl p-8 shadow-lg text-left space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                  <Activity className="text-primary-500" size={20} />
                  Rotinas operacionais
                </h3>
                <p className="text-xs text-gray-400">Consulte a última execução registrada e dispare manualmente as rotinas de reconciliação e sincronização financeira.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-black/20 border border-white/5 rounded-2xl p-5 flex items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <h4 className="font-bold text-white text-sm">Reconciliação de cobranças</h4>
                    <p className="text-xs text-gray-400">Última execução: <span className="text-gray-200 font-medium font-mono">{formatExecutionDate(usageData.lastBillingScan)}</span></p>
                  </div>
                  <button onClick={() => handleForceTaskExecution('lastBillingScan', 'Reconciliação de cobranças')} className="p-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white rounded-xl transition-all cursor-pointer active:scale-90 flex items-center justify-center" title="Executar reconciliação agora">
                    <RefreshCw size={14} />
                  </button>
                </div>
                <div className="bg-black/20 border border-white/5 rounded-2xl p-5 flex items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <h4 className="font-bold text-white text-sm">Sincronização financeira</h4>
                    <p className="text-xs text-gray-400">Última execução: <span className="text-gray-200 font-medium font-mono">{formatExecutionDate(usageData.lastCfoSync)}</span></p>
                  </div>
                  <button onClick={() => handleForceTaskExecution('lastCfoSync', 'Sincronização financeira')} className="p-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white rounded-xl transition-all cursor-pointer active:scale-90 flex items-center justify-center" title="Executar sincronização agora">
                    <RefreshCw size={14} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
