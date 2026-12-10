import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, Plus, DollarSign, CheckCircle, Clock, MapPin, Phone, Tag, Building2, FileText, Briefcase, AlignLeft,
  Paperclip, Copy, MessageCircle, Trash2, Snowflake, Globe, Image as ImageIcon, Sparkles, Wand2, Star, Zap,
  RefreshCw, Link as LinkIcon, AlertTriangle, TrendingDown, Eye, EyeOff, Edit2, Loader2, Download, FileSignature, FileUp, Mail, Bell, BellOff, Key, Shield
} from 'lucide-react';
import { auth, db, storage } from '@/lib/firebase';
import { collection, doc, setDoc, onSnapshot, deleteDoc, addDoc, updateDoc } from 'firebase/firestore';
import { User } from 'firebase/auth';
import { toast } from 'sonner';
import { authFetch } from '@/lib/authFetch';
import { Client, ClientLog, ClientCredential, ClientStage, OnboardingQuestion, Offer, SiteStatus, ClientContract } from '@/types';
import { getPlanPrice, getSetupPrice } from '@/helpers';
import { useCRM } from '@crm';
import { useAuth } from '@auth';
import { usePermissions } from '@auth';
import { Tag as LucideTag } from 'lucide-react';
import { timestampToDate } from '@shared/timestamps';
// Elementos de formulários nativos são usados para evitar problemas de tipos do HeroUI


// ── Tab Components ──
import HistoryTab from './client-modal/HistoryTab';
import StagesTab from './client-modal/StagesTab';
import CredentialsTab from './client-modal/CredentialsTab';
import OnboardingTab from './client-modal/OnboardingTab';
import ReferralsTab from './client-modal/ReferralsTab';
import PlansTab from './client-modal/PlansTab';
import PurchasesTab from './client-modal/PurchasesTab';
import { ClientDetailsTab } from './client-modal/ClientDetailsTab';

export default
function ClientModal({ 
  isOpen, onClose, onSave, onDelete, initialData, onboardingQuestions, user, offers,
  teamProfiles = [], orgRoles = []
}: { 
  isOpen: boolean, onClose: () => void, onSave: (data: Partial<Client>) => void, 
  onDelete?: (id: string) => void, initialData: Client | null, 
  onboardingQuestions: OnboardingQuestion[], user: User, offers: Offer[],
  teamProfiles?: any[], orgRoles?: any[]
}) {
  const { userProfile } = useAuth();
  const { hasPermission } = usePermissions();
  const { effectiveOrgId, tags } = useCRM();
  const activeOffers = offers.filter(o => o.active);
  const defaultOffer = activeOffers.length > 0 ? activeOffers[0] : null;

  const availableSellers = useMemo(() => {
    const list = [...teamProfiles];
    if (userProfile && !list.find(p => p.uid === userProfile.uid)) {
      list.push({
        uid: userProfile.uid,
        displayName: userProfile.displayName || userProfile.email,
        role: userProfile.role || 'Admin',
        roleId: userProfile.roleId
      });
    }
    return list.filter(p => {
      if (p.uid === userProfile?.uid) return true;
      const role = orgRoles.find(r => r.id === p.roleId || r.name === p.role);
      return role?.permissions?.includes('MANAGE_LEADS') || p.role === 'Vendedor';
    });
  }, [teamProfiles, userProfile, orgRoles]);

  const [formData, setFormData] = useState<Partial<Client>>({ 
    plan: defaultOffer?.name || 'Essencial',
    offerId: defaultOffer?.id,
    planPrice: defaultOffer?.price ?? 397,
    setupPrice: defaultOffer?.setupPrice ?? 2500,
    status: 'Em Desenvolvimento',
    isCombo: false,
    maxInstallments: defaultOffer?.maxInstallments ?? 12,
    billingType: undefined,
    productType: 'digital_product'
  });
  const [isCheckingPayment, setIsCheckingPayment] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'history' | 'stages' | 'credentials' | 'onboarding' | 'referrals' | 'emails' | 'plans' | 'purchases'>('details');
  const [cepLoading, setCepLoading] = useState(false);
  const [cpfCnpjStatus, setCpfCnpjStatus] = useState<'idle' | 'valid' | 'invalid' | 'loading'>('idle');
  const [newLogText, setNewLogText] = useState('');

  const selectedOffer = useMemo(() => {
    return offers.find(o => o.id === formData.offerId) || offers.find(o => o.name === formData.plan);
  }, [offers, formData.offerId, formData.plan]);

  const getNextPaymentDateText = () => {
    if (!formData.recurringPaymentDay) return null;
    const firstPaymentDate = formData.firstPaymentDate || new Date().toISOString().split('T')[0];
    const firstDateObj = new Date(firstPaymentDate + 'T12:00:00Z');
    let nextSubDate = new Date(firstDateObj.getFullYear(), firstDateObj.getMonth(), formData.recurringPaymentDay, 12, 0, 0);
    if (nextSubDate.getTime() <= firstDateObj.getTime()) nextSubDate.setMonth(nextSubDate.getMonth() + 1);
    const diffTime = nextSubDate.getTime() - firstDateObj.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
    if (diffDays < 15) nextSubDate.setMonth(nextSubDate.getMonth() + 1);
    return `A 2ª cobrança será em: ${nextSubDate.toLocaleDateString('pt-BR')}`;
  };

  useEffect(() => {
    if (initialData) {
      setFormData({
        ...initialData,
        productType: initialData.productType === 'portal_hub' ? 'digital_product' : initialData.productType || 'digital_product'
      });
      if (initialData.asaasSubscriptionId && initialData.status !== 'Cancelado' && isOpen) {
        checkPaymentStatus(initialData.asaasSubscriptionId);
      }
    } else {
      setFormData({ 
        plan: defaultOffer?.name || 'Essencial',
        offerId: defaultOffer?.id,
        planPrice: defaultOffer?.price ?? 397,
        setupPrice: defaultOffer?.setupPrice ?? 2500,
        status: 'Em Desenvolvimento',
        isCombo: false,
        maxInstallments: defaultOffer?.maxInstallments ?? 12,
        billingType: 'CREDIT_CARD',
        productType: 'digital_product'
      });
    }
    setShowCancelConfirm(false);
    setActiveTab('details');
  }, [initialData, isOpen, defaultOffer?.id]);

  const checkPaymentStatus = async (subscriptionId: string) => {
    setIsCheckingPayment(true);
    try {
      const res = await authFetch(`/api/asaas/subscriptions/${subscriptionId}`);
      if (res.ok) {
        const data = await res.json();
        const payments = data.payments || [];
        const subscription = data.subscription;
        if (payments.length > 0) {
          const latestPayment = payments[0];
          const status = latestPayment.status;
          let newPaymentStatus: 'PENDING' | 'RECEIVED' | 'OVERDUE' | 'N/A' = 'PENDING';
          let newSiteStatus: SiteStatus = formData.status || 'Em Desenvolvimento';
          if (status === 'RECEIVED' || status === 'CONFIRMED') { newPaymentStatus = 'RECEIVED'; newSiteStatus = 'Ativo'; }
          else if (status === 'OVERDUE') { newPaymentStatus = 'OVERDUE'; newSiteStatus = 'Inadimplente'; }
          const nextDueDate = subscription?.nextDueDate || formData.nextDueDate;
          setFormData(prev => ({ ...prev, paymentStatus: newPaymentStatus, status: newSiteStatus, nextDueDate: nextDueDate, invoiceUrl: latestPayment.invoiceUrl || prev.invoiceUrl }));
        }
      }
    } catch (error) {
      console.error("Error checking payment status:", error);
    } finally {
      setIsCheckingPayment(false);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.isCourtesy && !formData.offerId && !formData.plan) {
      toast.error("Por favor, selecione uma Oferta / Produto.");
      return;
    }
    onSave(formData);
    onClose();
  };

  const handleCancelSubscription = () => {
    setFormData(prev => ({ ...prev, status: 'Cancelado' }));
    onSave({ ...formData, status: 'Cancelado' });
  };

  const fetchCep = async (cep: string) => {
    const digits = cep.replace(/\D/g, '');
    if (digits.length !== 8) return;
    setCepLoading(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      const data = await res.json();
      if (!data.erro) {
        setFormData(prev => ({ ...prev, endereco: data.logradouro || prev.endereco || '', bairro: data.bairro || prev.bairro || '', cidade: data.localidade || prev.cidade || '', estado: data.uf || prev.estado || '' }));
        toast.success('Endereço preenchido automaticamente!');
      } else { toast.error('CEP não encontrado.'); }
    } catch { toast.error('Erro ao buscar CEP.'); }
    finally { setCepLoading(false); }
  };

  const validateCpf = (cpf: string): boolean => {
    const d = cpf.replace(/\D/g, '');
    if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += parseInt(d[i]) * (10 - i);
    let check = 11 - (sum % 11);
    if (check >= 10) check = 0;
    if (parseInt(d[9]) !== check) return false;
    sum = 0;
    for (let i = 0; i < 10; i++) sum += parseInt(d[i]) * (11 - i);
    check = 11 - (sum % 11);
    if (check >= 10) check = 0;
    return parseInt(d[10]) === check;
  };

  const handleCpfCnpjBlur = async () => {
    const raw = (formData.cpfCnpj || '').replace(/\D/g, '');
    if (!raw) { setCpfCnpjStatus('idle'); return; }
    if (raw.length === 11) {
      setCpfCnpjStatus(validateCpf(raw) ? 'valid' : 'invalid');
    } else if (raw.length === 14) {
      setCpfCnpjStatus('loading');
      try {
        const res = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${raw}`);
        if (res.ok) {
          const data = await res.json();
          setCpfCnpjStatus('valid');
          if (data.razao_social && !formData.name) {
            setFormData(prev => ({ ...prev, name: data.razao_social }));
            toast.success(`Razão social preenchida: ${data.razao_social}`);
          }
        } else { setCpfCnpjStatus('invalid'); }
      } catch { setCpfCnpjStatus('invalid'); }
    } else { setCpfCnpjStatus('invalid'); }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name === 'whatsapp') {
      let v = value.replace(/\D/g, '');
      if (v.length > 11) v = v.substring(0, 11);
      if (v.length > 2) v = `(${v.substring(0, 2)}) ${v.substring(2)}`;
      if (v.length > 10) v = `${v.substring(0, 10)}-${v.substring(10)}`;
      setFormData(prev => ({ ...prev, [name]: v }));
    } else if (name === 'cpfCnpj') {
      let v = value.replace(/\D/g, '');
      if (v.length <= 11) {
        if (v.length > 9) v = v.substring(0, 3) + '.' + v.substring(3, 6) + '.' + v.substring(6, 9) + '-' + v.substring(9, 11);
        else if (v.length > 6) v = v.substring(0, 3) + '.' + v.substring(3, 6) + '.' + v.substring(6);
        else if (v.length > 3) v = v.substring(0, 3) + '.' + v.substring(3);
      } else {
        v = v.substring(0, 14);
        v = v.substring(0, 2) + '.' + v.substring(2, 5) + '.' + v.substring(5, 8) + '/' + v.substring(8, 12) + '-' + v.substring(12);
      }
      setFormData(prev => ({ ...prev, [name]: v }));
      setCpfCnpjStatus('idle');
    } else if (name === 'cep') {
      let v = value.replace(/\D/g, '');
      if (v.length > 8) v = v.substring(0, 8);
      if (v.length > 5) v = v.substring(0, 5) + '-' + v.substring(5);
      setFormData(prev => ({ ...prev, [name]: v }));
      if (v.replace(/\D/g, '').length === 8) fetchCep(v);
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  // ─── Tab Buttons ───
  const tabButtons = [
    { key: 'details', label: 'Dados' },
    { key: 'history', label: 'Histórico' },
    { key: 'stages', label: 'Etapas' },
    { key: 'credentials', label: 'Credenciais' },
    { key: 'onboarding', label: 'Briefing' },
    { key: 'referrals', label: 'Indicações' },
    { key: 'plans', label: 'Assinaturas' },
    { key: 'purchases', label: 'Compras' },
  ] as Array<{ key: typeof activeTab; label: string }>;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-md" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="bg-gray-200 dark:bg-white/10 backdrop-blur-3xl rounded-3xl shadow-2xl w-full max-w-4xl flex flex-col border border-gray-300 dark:border-white/20 overflow-hidden max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center p-6 border-b border-gray-200 dark:border-white/10 bg-gray-100 dark:bg-white/5 shrink-0">
          <div className="flex items-center space-x-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{initialData ? 'Detalhes do Cliente' : 'Novo Cliente'}</h2>
            {initialData && (
              <div className="flex space-x-2 bg-black/20 p-1 rounded-xl border border-white/5 overflow-x-auto scrollbar-hide max-w-[280px] sm:max-w-md md:max-w-lg lg:max-w-xl">
                {tabButtons.map(tab => (
                  <button 
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all shrink-0 ${activeTab === tab.key ? 'bg-gray-200 dark:bg-white/10 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-primary-500/20 dark:bg-white/5'}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button onClick={onClose} className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:text-white transition-colors"><X size={24} /></button>
        </div>
        
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
            {activeTab === 'details' ? (
              <ClientDetailsTab
                formData={formData}
                setFormData={setFormData}
                handleChange={handleChange}
                handleCpfCnpjBlur={handleCpfCnpjBlur}
                cpfCnpjStatus={cpfCnpjStatus}
                cepLoading={cepLoading}
                fetchCep={fetchCep}
                availableSellers={availableSellers}
                userProfile={userProfile}
                selectedOffer={selectedOffer}
                offers={offers}
                tags={tags}
                isCheckingPayment={isCheckingPayment}
                getNextPaymentDateText={getNextPaymentDateText}
              />
            ) : activeTab === 'history' ? (
              <HistoryTab logs={formData.logs || []} newLogText={newLogText} setNewLogText={setNewLogText} setFormData={setFormData} />
            ) : activeTab === 'plans' ? (
              <PlansTab client={formData as Client} orgId={effectiveOrgId} />
            ) : activeTab === 'purchases' ? (
              <PurchasesTab client={formData as Client} />
            ) : activeTab === 'stages' ? (
              <StagesTab stages={formData.stages || []} setFormData={setFormData} />
            ) : activeTab === 'credentials' && initialData ? (
              <CredentialsTab clientId={initialData.id} />
            ) : activeTab === 'onboarding' ? (
              <OnboardingTab onboardingAnswers={formData.onboardingAnswers} onboardingQuestions={onboardingQuestions} />
            ) : activeTab === 'referrals' && initialData ? (
              <ReferralsTab client={initialData} />
            ) : null}
          </div>

          <div className="flex justify-between items-center p-6 border-t border-gray-200 dark:border-white/10 bg-gray-100 dark:bg-white/5 shrink-0">
            <div className="flex space-x-2">
              {initialData && onDelete && hasPermission('MANAGE_CLIENTS') ? (
                <button type="button" onClick={() => { onDelete(initialData.id); onClose(); }} className="text-red-400 hover:text-red-300 hover:bg-red-400/10 px-4 py-2 rounded-lg transition-colors flex items-center text-sm font-medium">
                  <Trash2 size={18} className="mr-2" /> Excluir
                </button>
              ) : null}
              {initialData && initialData.status !== 'Cancelado' && hasPermission('MANAGE_CLIENTS') ? (
                <button type="button" onClick={() => setShowCancelConfirm(true)} className="text-primary-400 hover:text-primary-300 hover:bg-primary-400/10 px-4 py-2 rounded-lg transition-colors flex items-center text-sm font-medium">
                  Cancelar Assinatura
                </button>
              ) : null}
            </div>
            <div className="flex space-x-3">
              <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:bg-white/10 transition-colors">Cancelar</button>
              {hasPermission('MANAGE_CLIENTS') && (
                <button type="submit" className="px-5 py-2.5 rounded-xl text-sm font-medium bg-primary-500 hover:bg-primary-600 text-gray-900 dark:text-white shadow-lg shadow-primary-500/20 transition-all hover:scale-105 active:scale-95">Salvar Cliente</button>
              )}
            </div>
          </div>
        </form>
      </div>

      {showCancelConfirm && (
        <div onMouseDown={event => { if (event.target === event.currentTarget) { event.stopPropagation(); setShowCancelConfirm(false); } }} className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#1a1c23] border border-gray-200 dark:border-white/10 rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Cancelar Assinatura?</h3>
            <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">Tem certeza que deseja cancelar a assinatura deste cliente? Esta ação não pode ser desfeita e o status será alterado para Cancelado.</p>
            <div className="flex justify-end space-x-3">
              <button type="button" onClick={() => setShowCancelConfirm(false)} className="px-4 py-2 rounded-xl text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-primary-500/20 dark:bg-white/5 transition-all">Voltar</button>
              <button type="button" onClick={handleCancelSubscription} className="px-4 py-2 rounded-xl text-sm font-medium bg-red-500 hover:bg-red-600 text-gray-900 dark:text-white shadow-lg shadow-red-500/20 transition-all">Sim, Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
