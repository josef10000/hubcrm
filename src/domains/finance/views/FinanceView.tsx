import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, DollarSign, Trash2, PieChart, Activity, Target, Tag, Receipt } from 'lucide-react';
import { useCRM } from '@crm';
import { useCRMStore } from '@/store/useCRMStore';
import { useAuth } from '@auth';
import { useTransactions, useTransactionCategories, useBudgets, useCommissions } from '@/hooks/queries/useFinance';
import { useClients } from '@/hooks/queries/useClients';
import { getPlanPrice } from '@/helpers';
import { db } from '@/lib/firebase';
import { doc, setDoc, deleteDoc } from 'firebase/firestore';
import { toast } from 'sonner';
import { Transaction } from '@/types';
import DREWidget from '@finance/components/DREWidget';
import CashFlowForecastChart from '@finance/components/CashFlowForecastChart';
import CashFlowProjected from '@finance/components/CashFlowProjected';
import BudgetPanel from '@finance/components/BudgetPanel';
import ROIAnalysis from '@finance/components/ROIAnalysis';
import ConciliationPanel from '../components/ConciliationPanel';
import { usePermissions } from '@auth';
import { HubSelect } from '@/shared/components/HubSelect';

export default function FinanceView() {
  const { user } = useAuth();
  const { 
    newTransaction, 
    setNewTransaction, 
    effectiveOrgId, 
    userProfile, 
    offers = [] 
  } = useCRM();
  const { data: commissions = [] } = useCommissions();

  const { data: clientsData } = useClients();
  const clients = clientsData || [];
  
  const { data: transactionsData } = useTransactions();
  const transactions = transactionsData || [];
  
  const { data: categoriesData } = useTransactionCategories();
  const transactionCategories = categoriesData || [];
  
  const { data: budgetsData } = useBudgets();
  const budgets = budgetsData || [];
  const [activeTab, setActiveTab] = useState<'resumo' | 'dre' | 'fluxo' | 'orcamento' | 'roi' | 'conciliation'>('resumo');

  // subscribeToFinance and CRMStore listener initialization are now handled by React Query
  // Removing manual store subscriptions for finance data

  const { hasPermission } = usePermissions();

  if (!hasPermission('MANAGE_FINANCE')) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-transparent relative z-10 w-full h-full min-h-[calc(100vh-100px)]">
        <div className="text-center">
          <DollarSign size={48} className="mx-auto text-gray-500 mb-4" />
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Acesso Restrito</h2>
          <p className="text-gray-500 dark:text-gray-400">Você não tem permissão para acessar o módulo financeiro estratégico.</p>
        </div>
      </div>
    );
  }

  const totalIncome = (transactions || []).filter(t => t.type === 'INCOME' && String(t.status || '').toUpperCase() === 'PAID').reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
  
  const totalExpenses = (transactions || []).filter(t => t.type === 'EXPENSE' && String(t.status || '').toUpperCase() === 'PAID').reduce((acc, t) => acc + t.amount, 0);
  const netProfit = totalIncome - totalExpenses;
  
  // Computar quantidade de despesas pendentes de conciliação (categoria "A Categorizar")
  const pendingConciliationCount = (transactions || []).filter(
    t => t.type === 'EXPENSE' && t.categoryName === 'A Categorizar'
  ).length;

  // Calculo de Saúde do Orçamento (Mês Atual)
  const currentMonthSpent = (transactions || []).filter(t => 
    t.type === 'EXPENSE' && 
    new Date(t.date).getMonth() === new Date().getMonth() &&
    new Date(t.date).getFullYear() === new Date().getFullYear()
  ).reduce((acc, t) => acc + t.amount, 0);
  
  const totalBudget = (budgets || []).filter(b => 
    b.year === new Date().getFullYear() && 
    b.month === new Date().getMonth()
  ).reduce((acc, b) => acc + b.amount, 0);

  const budgetHealth = totalBudget > 0 ? (currentMonthSpent / totalBudget) * 100 : 0;

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTransaction.description || !newTransaction.amount || !newTransaction.date || !effectiveOrgId) return;
    
    if (!hasPermission('MANAGE_FINANCE')) {
      toast.error('Você não tem permissão para adicionar lançamentos.');
      return;
    }

    try {
      const selectedCat = transactionCategories.find(c => c.name === (newTransaction.categoryName || 'Ferramentas'));
      if (selectedCat) {
        const currentYear = new Date().getFullYear();
        const currentMonth = new Date().getMonth();
        const monthlySpent = (transactions || []).filter(t => 
          t.categoryId === selectedCat.id && 
          t.type === 'EXPENSE' && String(t.status || '').toUpperCase() === 'PAID' &&
          new Date(t.date).getFullYear() === currentYear &&
          new Date(t.date).getMonth() === currentMonth
        ).reduce((acc, t) => acc + t.amount, 0);

        const limit = budgets.find(b => b.categoryId === selectedCat.id && b.year === currentYear && b.month === currentMonth)?.amount;
        
        if (limit && (monthlySpent + Number(newTransaction.amount)) > limit) {
          toast.warning(`Alerta: Este lançamento excede o orçamento de R$ ${limit.toFixed(2)} para ${selectedCat.name}.`, {
            duration: 6000,
            position: 'top-center'
          });
        }
      }

      const transactionId = Date.now().toString(36) + Math.random().toString(36).substring(2);
      const transaction: Transaction = {
        id: transactionId,
        description: newTransaction.description,
        amount: Number(newTransaction.amount),
        date: new Date(newTransaction.date).getTime(),
        type: 'EXPENSE',
        status: 'PAID',
        categoryId: transactionCategories.find(c => c.name === newTransaction.categoryName)?.id || '',
        categoryName: newTransaction.categoryName || 'Ferramentas',
        clientId: newTransaction.clientId || undefined,
      };

      await setDoc(doc(db, 'organizations', effectiveOrgId, 'transactions', transactionId), transaction);
      setNewTransaction({ type: 'EXPENSE' });
      toast.success('Lançamento registrado com sucesso!');
    } catch (error) {
      console.error("Error adding transaction:", error);
      toast.error('Erro ao registrar lançamento.');
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!effectiveOrgId) return;
    if (!hasPermission('MANAGE_FINANCE')) {
      toast.error('Você não tem permissão para excluir lançamentos.');
      return;
    }

    try {
      await deleteDoc(doc(db, 'organizations', effectiveOrgId, 'transactions', id));
      toast.success('Lançamento removido!');
    } catch (error) {
      console.error("Error deleting transaction:", error);
      toast.error('Erro ao remover lançamento.');
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-transparent custom-scrollbar relative z-10">
      <div className="max-w-7xl mx-auto">
        
        <div className="flex items-center gap-4 mb-8 overflow-x-auto pb-2 custom-scrollbar">
          <button
            onClick={() => setActiveTab('resumo')}
            className={`px-6 py-2 rounded-full font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'resumo' ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20' : 'bg-black/40 text-gray-500 dark:text-gray-400 hover:bg-black/20'}`}
          >
            <Activity size={18} />
            Resumo Corporativo
          </button>
          <button
            onClick={() => setActiveTab('dre')}
            className={`px-6 py-2 rounded-full font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'dre' ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20' : 'bg-black/40 text-gray-500 dark:text-gray-400 hover:bg-black/20'}`}
          >
            <PieChart size={18} />
            DRE Gerencial
          </button>
          <button
            onClick={() => setActiveTab('fluxo')}
            className={`px-6 py-2 rounded-full font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'fluxo' ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20' : 'bg-black/40 text-gray-500 dark:text-gray-400 hover:bg-black/20'}`}
          >
            <TrendingUp size={18} />
            Fluxo de Caixa
          </button>
          <button
            onClick={() => setActiveTab('orcamento')}
            className={`px-6 py-2 rounded-full font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'orcamento' ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20' : 'bg-black/40 text-gray-500 dark:text-gray-400 hover:bg-black/20'}`}
          >
            <Target size={18} />
            Orçamento (Budget)
          </button>
          <button
            onClick={() => setActiveTab('roi')}
            className={`px-6 py-2 rounded-full font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'roi' ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20' : 'bg-black/40 text-gray-500 dark:text-gray-400 hover:bg-black/20'}`}
          >
            <PieChart size={18} />
            ROI por Oferta
          </button>
          <button
            onClick={() => setActiveTab('conciliation')}
            className={`px-6 py-2 rounded-full font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'conciliation' ? 'bg-primary-500 text-gray-900 shadow-lg shadow-primary-500/20' : 'bg-black/40 text-gray-500 dark:text-gray-400 hover:bg-black/20'}`}
          >
            <Receipt size={18} />
            Asaas · Categorizar
            {pendingConciliationCount > 0 && (
              <span className="ml-1 px-2 py-0.5 text-[10px] font-bold bg-red-500 text-white rounded-full animate-pulse">
                {pendingConciliationCount}
              </span>
            )}
          </button>
        </div>

        {activeTab === 'resumo' ? (
          <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
            <div className="bg-black/40 backdrop-blur-xl border border-white/10 p-6 rounded-3xl shadow-lg">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-gray-500 dark:text-gray-400 font-medium">Receitas registradas</h3>
                <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg"><TrendingUp size={20} /></div>
              </div>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">R$ {totalIncome.toFixed(2).replace('.', ',')}</p>
            </div>
            
            <div className="bg-black/40 backdrop-blur-xl border border-white/10 p-6 rounded-3xl shadow-lg">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-gray-500 dark:text-gray-400 font-medium">Despesas Atuais</h3>
                <div className="p-2 bg-red-500/20 text-red-400 rounded-lg"><TrendingDown size={20} /></div>
              </div>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">R$ {totalExpenses.toFixed(2).replace('.', ',')}</p>
              <div className={`mt-2 text-xs font-medium px-2 py-1 rounded-lg inline-block ${budgetHealth > 100 ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                {totalBudget > 0 ? `${budgetHealth.toFixed(0)}% do orçamento consumido` : 'Sem orçamento planejado'}
              </div>
            </div>

            <div className="bg-black/40 backdrop-blur-xl border border-white/10 p-6 rounded-3xl shadow-lg">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-gray-500 dark:text-gray-400 font-medium">Lucro Líquido</h3>
                <div className="p-2 bg-blue-500/20 text-blue-400 rounded-lg"><DollarSign size={20} /></div>
              </div>
              <p className={`text-3xl font-bold ${netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                R$ {netProfit.toFixed(2).replace('.', ',')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1">
              <div className="bg-black/40 backdrop-blur-xl border border-white/10 p-6 rounded-3xl shadow-lg">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">Novo Lançamento</h3>
                <form onSubmit={handleAddTransaction} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-1">Descrição</label>
                    <input required type="text" value={newTransaction.description || ''} onChange={e => setNewTransaction({...newTransaction, description: e.target.value})} className="w-full px-4 py-3 bg-black/20 border border-white/10 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-primary-500 outline-none transition-all" placeholder="Ex: Impostos Trimestrais" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-1">Valor (R$)</label>
                    <input required type="number" step="0.01" value={newTransaction.amount?.toString() || ''} onChange={e => setNewTransaction({...newTransaction, amount: Number(e.target.value)})} className="w-full px-4 py-3 bg-black/20 border border-white/10 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-primary-500 outline-none transition-all" placeholder="0.00" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-1">Data</label>
                    <input required type="date" value={newTransaction.date ? new Date(newTransaction.date).toISOString().split('T')[0] : ''} onChange={e => setNewTransaction({...newTransaction, date: e.target.value ? new Date(e.target.value).getTime() : undefined})} className="w-full px-4 py-3 bg-black/20 border border-white/10 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-primary-500 outline-none transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-1">Categoria</label>
                    <HubSelect value={newTransaction.categoryName || ''} onChange={e => setNewTransaction({...newTransaction, categoryName: e.target.value})} className="w-full px-4 py-3 bg-black/20 border border-white/10 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-primary-500 outline-none transition-all">
                      <option value="" disabled className="bg-zinc-950 dark:bg-[#030712]">Selecione uma categoria...</option>
                      {transactionCategories.filter(c => c.type === 'EXPENSE').map(cat => (
                        <option key={cat.id} value={cat.name} className="bg-zinc-950 dark:bg-[#030712] text-gray-900 dark:text-white">{cat.name}</option>
                      ))}
                      {transactionCategories.filter(c => c.type === 'EXPENSE').length === 0 && (
                        <>
                          <option value="Ferramentas" className="bg-zinc-950 dark:bg-[#030712] text-gray-900 dark:text-white">Ferramentas / Software</option>
                          <option value="Infraestrutura" className="bg-zinc-950 dark:bg-[#030712] text-gray-900 dark:text-white">Infraestrutura / Hospedagem</option>
                          <option value="Impostos" className="bg-zinc-950 dark:bg-[#030712] text-gray-900 dark:text-white">Impostos / Taxas</option>
                          <option value="Marketing" className="bg-zinc-950 dark:bg-[#030712] text-gray-900 dark:text-white">Marketing / Anúncios</option>
                          <option value="Outros" className="bg-zinc-950 dark:bg-[#030712] text-gray-900 dark:text-white">Outros</option>
                        </>
                      )}
                    </HubSelect>
                  </div>
                  <button type="submit" className="w-full py-3 bg-primary-500 hover:bg-primary-600 text-gray-900 dark:text-white rounded-xl font-medium transition-all shadow-lg shadow-primary-500/20">
                    Lançar no Caixa
                  </button>
                </form>
              </div>
            </div>

            <div className="lg:col-span-2">
              <div className="bg-black/40 backdrop-blur-xl border border-white/10 p-6 rounded-3xl shadow-lg h-full">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Desempenho da operação</h3>
                        </div>
                {<div className="grid sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-emerald-500/5 border border-emerald-500/10 p-5"><p className="text-xs text-gray-400 mb-2">Receitas registradas</p><p className="text-xl font-bold text-emerald-400">R$ {totalIncome.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p><p className="mt-2 text-[11px] text-gray-500">Baseado nas entradas registradas como pagas no financeiro.</p></div>
                  <div className="rounded-2xl bg-rose-500/5 border border-rose-500/10 p-5"><p className="text-xs text-gray-400 mb-2">Despesas registradas</p><p className="text-xl font-bold text-rose-400">R$ {totalExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p><p className="mt-2 text-[11px] text-gray-500">Inclui despesas lançadas no caixa..</p></div>
                  <div className="sm:col-span-2 rounded-2xl bg-white/5 border border-white/10 p-5"><p className="text-sm font-medium text-gray-200">Acompanhe o resultado por produto e campanha</p><p className="text-xs text-gray-500 mt-1">Use ROI por Oferta e Analytics de Vendas para comparar as vendas e os canais da operação.</p></div>
                </div>}
              </div>
            </div>
          </div>
          </>
        ) : activeTab === 'dre' ? (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <DREWidget />
          </div>
        ) : activeTab === 'fluxo' ? (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
            <CashFlowProjected />
            <CashFlowForecastChart />
          </div>
        ) : activeTab === 'orcamento' ? (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <BudgetPanel />
          </div>
        ) : activeTab === 'roi' ? (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <ROIAnalysis />
          </div>
        ) : activeTab === 'conciliation' ? (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <ConciliationPanel />
          </div>
        ) : null}

      </div>
    </div>
  );
}
