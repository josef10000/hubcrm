import React, { lazy, Suspense, useMemo } from 'react';
import {
  TrendingUp,
  DollarSign,
  ArrowUpRight,
  Bot,
  MessageSquare,
  Rocket,
  ChevronRight,
  Tv,
  SlidersHorizontal,
  Layers,
  Activity,
  FolderKanban,
  AlertCircle,
  LifeBuoy,
  Plus,
  BarChart3,
  GitFork,
  Bell
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useClients } from '@/hooks/queries/useClients';
import { useTransactions } from '@/hooks/queries/useFinance';
import { useAuth } from '@auth/contexts/AuthContext';
import { useCRM } from '@crm/contexts/CRMContext';
import { useUI } from '@/contexts/UIContext';
import { getThemePalette } from '@shared/utils/themePalette';
import { getPlanPrice } from '@/helpers';

const InteractiveSalesGlobe = lazy(() =>
  import('../components/InteractiveSalesGlobe').then(({ InteractiveSalesGlobe }) => ({ default: InteractiveSalesGlobe }))
);

function LoadingGlobe() {
  return (
    <div className="grid h-[405px] w-full place-items-center xl:h-[455px]" role="status">
      <span className="sr-only">Carregando mapa de vendas</span>
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-primary-500/20 border-t-primary-500" />
    </div>
  );
}

export default function HubCentralCommandView() {
  const navigate = useNavigate();
  const { userProfile, unreadAlertsCount = 0 } = useAuth();
  const { supportRequests = [] } = useCRM();
  const { themeColor } = useUI();
  const palette = getThemePalette(themeColor);

  // 1. Dados Reais de Clientes e Vendas (Firestore)
  const { data: clients = [] } = useClients();

  // 2. Dados Reais de Transações / Financeiro (Firestore)
  const { data: transactions = [] } = useTransactions();

  // 3. Cálculos 100% Reais com base nos dados do banco
  const metrics = useMemo(() => {
    const clientsList = clients || [];
    const activeClients = clientsList.filter(
      c => c.status === 'Ativo' || c.paymentStatus === 'RECEIVED'
    );
    const overdueClients = clientsList.filter(
      c => c.status === 'Inadimplente' || c.paymentStatus === 'OVERDUE'
    );

    const totalMrr = activeClients.reduce(
      (acc, c) => acc + getPlanPrice(c.plan, c.billingCycle, c),
      0
    );
    const averageTicket = activeClients.length > 0 ? totalMrr / activeClients.length : 0;

    const validTransactions = (transactions || []).filter(
      t => String(t.status || '').toUpperCase() !== 'CANCELLED'
    );

    const today = new Date();
    const paidIncome = validTransactions.filter(t =>
      String(t.type || '').toUpperCase() === 'INCOME' &&
      String(t.status || '').toUpperCase() === 'PAID'
    );
    const monthIncome = paidIncome.filter(t => {
      const date = new Date(t.paymentDate || t.date);
      return date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth();
    });
    const todayIncome = paidIncome.filter(t => {
      const date = new Date(t.paymentDate || t.date);
      return date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth() && date.getDate() === today.getDate();
    });

    const income = paidIncome
      .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

    const expense = validTransactions
      .filter(t => String(t.type || '').toUpperCase() === 'EXPENSE' && String(t.status || '').toUpperCase() === 'PAID')
      .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

    const overdueTransactions = validTransactions.filter(
      t => String(t.status || '').toUpperCase() === 'OVERDUE'
    );
    const pendingFinanceCount = validTransactions.filter(t =>
      ['PENDING', 'OVERDUE'].includes(String(t.status || '').toUpperCase())
    ).length;

    const openTickets = (supportRequests || []).filter(
      (s: any) => s.status === 'aberto' || s.status === 'em_analise'
    );
    const staleProjects = clientsList.filter(client => {
      if (client.status !== 'Em Desenvolvimento' || !client.createdAt) return false;
      return Date.now() - client.createdAt > 20 * 24 * 60 * 60 * 1000;
    });

    const netEstimated = income - expense;
    const margin = income > 0 ? Math.round(((income - expense) / income) * 100) : 0;

    return {
      activeCount: activeClients.length,
      totalClients: clientsList.length,
      overdueCount: overdueClients.length + overdueTransactions.length,
      pendingFinanceCount,
      openTicketsCount: openTickets.length,
      staleProjectsCount: staleProjects.length,
      mrr: totalMrr,
      averageTicket,
      income,
      monthIncome: monthIncome.reduce((sum, t) => sum + (Number(t.amount) || 0), 0),
      todayIncome: todayIncome.reduce((sum, t) => sum + (Number(t.amount) || 0), 0),
      monthIncomeCount: monthIncome.length,
      expense,
      netEstimated,
      margin: Math.max(0, Math.min(100, margin))
    };
  }, [clients, transactions, supportRequests]);

  const firstName = userProfile?.displayName?.split(' ')[0] || 'José';

  return (
    <div className="min-h-full bg-transparent text-white flex flex-col font-sans select-none overflow-x-hidden px-5 pt-3 pb-24 relative z-10">
      {/* BARRA COMPACTA DE MODOS RÁPIDOS (Acompanha o tema ativo do sistema) */}
      <div className="max-w-[1720px] mx-auto w-full flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            className="px-3 py-1.5 rounded-xl bg-primary-500/15 border border-primary-500/35 text-primary-400 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
            style={{ boxShadow: `0 0 14px rgba(${palette.rgb}, 0.16)` }}
          >
            <Activity className="w-3.5 h-3.5" />
            Visão Executiva
          </button>

          <button
            onClick={() => navigate('/screens')}
            className="px-3 py-1.5 rounded-xl bg-black/40 backdrop-blur-md border border-white/10 text-gray-400 hover:text-white hover:border-primary-500/40 text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-all"
          >
            <Tv className="w-3.5 h-3.5 text-primary-400" />
            Sala de Comando
          </button>

          <button
            onClick={() => navigate('/workspace')}
            className="px-3 py-1.5 rounded-xl bg-black/40 backdrop-blur-md border border-white/10 text-gray-400 hover:text-white hover:border-primary-500/40 text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-all"
          >
            <FolderKanban className="w-3.5 h-3.5 text-primary-400" />
            Hub Office
          </button>

          <button
            onClick={() => navigate('/growth-hub')}
            className="px-3 py-1.5 rounded-xl bg-black/40 backdrop-blur-md border border-white/10 text-gray-400 hover:text-white hover:border-primary-500/40 text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-all"
          >
            <Layers className="w-3.5 h-3.5 text-primary-400" />
            Galeria
          </button>
        </div>

        <button
          onClick={() => navigate('/notifications')}
          className="px-3 py-1.5 rounded-xl bg-black/40 backdrop-blur-md border border-white/10 hover:border-primary-500/40 text-gray-400 hover:text-white text-xs font-medium flex items-center gap-2 cursor-pointer transition-all"
          title="Central de Notificações"
        >
          <Bell className="w-3.5 h-3.5 text-primary-400" />
          <span className="hidden sm:inline">Alertas</span>
          {unreadAlertsCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-primary-500/20 text-primary-300 text-[10px] font-bold">
              {unreadAlertsCount}
            </span>
          )}
        </button>
      </div>

      <section className="max-w-[1720px] mx-auto w-full mb-4 grid grid-cols-1 sm:grid-cols-3 gap-3" aria-label="Prioridades da operação">
        <button onClick={() => navigate('/billing')} className="rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-left transition hover:border-rose-400/40">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-300">Financeiro a conferir</span>
          <span className="mt-1 block text-sm text-white">{metrics.pendingFinanceCount} cobrança(s) pendente(s) ou vencida(s)</span>
        </button>
        <button onClick={() => navigate('/support')} className="rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-left transition hover:border-amber-400/40">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">Atendimento</span>
          <span className="mt-1 block text-sm text-white">{metrics.openTicketsCount} chamado(s) aguardando resolução</span>
        </button>
        <button onClick={() => navigate('/projects')} className="rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-left transition hover:border-sky-400/40">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">Implantações sem avanço</span>
          <span className="mt-1 block text-sm text-white">{metrics.staleProjectsCount} cliente(s) em desenvolvimento há mais de 20 dias</span>
        </button>
      </section>

      {/* CORPO PRINCIPAL COM GLOBO 3D REALISTA THREE.JS E PAINÉIS LATERAIS */}
      <div className="flex-1 grid grid-cols-12 gap-5 max-w-[1720px] mx-auto w-full items-center">
        {/* COLUNA ESQUERDA (3 COLS) — VENDAS REAIS & FINANCEIRO */}
        <div className="col-span-12 lg:col-span-3 space-y-4">
          {/* Card: Vendas digitais registradas no financeiro */}
          <div
            onClick={() => navigate('/finance')}
            className="bg-black/40 backdrop-blur-xl border border-white/10 hover:border-primary-500/40 rounded-2xl p-4 shadow-[0_8px_32px_rgba(0,0,0,0.45)] relative overflow-hidden transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-primary-500/15 text-primary-400">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-white">Receitas pagas no mês</h3>
                  <span className="text-[10px] text-gray-400">Lançamentos liquidados no financeiro</span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-500 group-hover:text-primary-400 transition-colors" />
            </div>

            {/* Valor Principal Real */}
            <div className="flex items-baseline justify-between mt-2.5 mb-1">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-white tracking-tight">
                  {metrics.monthIncome.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </span>
                {metrics.monthIncomeCount > 0 && (
                  <span className="text-xs font-bold text-emerald-400 flex items-center">
                    <ArrowUpRight className="w-3 h-3" /> {metrics.monthIncomeCount} lançamentos
                  </span>
                )}
              </div>

              <div className="h-6 w-14 shrink-0">
                <svg className="w-full h-full" viewBox="0 0 60 20">
                  <path
                    d="M0,18 Q15,12 25,14 T45,8 T60,2"
                    fill="none"
                    stroke="var(--primary-400)"
                    strokeWidth="2.5"
                  />
                </svg>
              </div>
            </div>

            <p className="text-[11px] text-gray-400 mb-3">
              {metrics.todayIncome.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} registrado hoje
            </p>

            {/* Indicadores Reais */}
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10">
              <div className="bg-white/5 p-2 rounded-xl border border-white/10 text-left">
                <span className="text-[9px] text-gray-400 block mb-0.5">Valor médio</span>
                <span className="text-xs font-bold text-white block truncate">
                  {(metrics.monthIncomeCount ? metrics.monthIncome / metrics.monthIncomeCount : 0).toLocaleString('pt-BR', {
                    style: 'currency',
                    currency: 'BRL'
                  })}
                </span>
              </div>

              <div className="bg-white/5 p-2 rounded-xl border border-white/10 text-left">
                <span className="text-[9px] text-gray-400 block mb-0.5">Recebimentos</span>
                <span className="text-xs font-bold text-white block">{metrics.monthIncomeCount}</span>
              </div>

              <div className="bg-white/5 p-2 rounded-xl border border-white/10 text-left">
                <span className="text-[9px] text-gray-400 block mb-0.5">Pagas hoje</span>
                <span className="text-xs font-bold text-emerald-400 block">{metrics.todayIncome ? 'Sim' : '—'}</span>
              </div>
            </div>
          </div>

          {/* Card: Fluxo de Caixa Real */}
          <div
            onClick={() => navigate('/finance')}
            className="bg-black/40 backdrop-blur-xl border border-white/10 hover:border-primary-500/40 rounded-2xl p-4 shadow-[0_8px_32px_rgba(0,0,0,0.45)] transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-primary-500/15 text-primary-400">
                  <DollarSign className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-white">Financeiro</h3>
                  <span className="text-[10px] text-gray-400">Fluxo de caixa consolidado</span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-500 group-hover:text-primary-400 transition-colors" />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex justify-between items-center text-xs gap-2">
                  <span className="text-gray-400">Receitas</span>
                  <span className="font-bold text-emerald-400 truncate">
                    {metrics.income.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </span>
                </div>

                <div className="flex justify-between items-center text-xs gap-2">
                  <span className="text-gray-400">Despesas</span>
                  <span className="font-bold text-rose-400 truncate">
                    {metrics.expense.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </span>
                </div>

                <div className="flex justify-between items-center text-xs pt-1.5 border-t border-white/10 gap-2">
                  <span className="text-primary-400 font-semibold">Saldo</span>
                  <span className="font-extrabold text-white truncate">
                    {metrics.netEstimated.toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL'
                    })}
                  </span>
                </div>
              </div>

              {/* Anel de Margem Real */}
              <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-white/10"
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-primary-400"
                    strokeDasharray={`${metrics.margin}, 100`}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-[8px] text-gray-400 uppercase">Margem</span>
                  <span className="text-xs font-black text-white">{metrics.margin}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* COLUNA CENTRAL (6 COLS) — GLOBO 3D REALISTA THREE.JS INTERATIVO */}
        <div className="col-span-12 lg:col-span-6 flex flex-col items-center justify-center relative">
          <Suspense fallback={<LoadingGlobe />}>
            <InteractiveSalesGlobe clients={clients} />
          </Suspense>
        </div>

        {/* COLUNA DIREITA (3 COLS) — DAVINCI IA & ATALHOS */}
        <div className="col-span-12 lg:col-span-3 space-y-4">
          {/* Card: Davinci & Agentes de IA */}
          <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-[0_8px_32px_rgba(0,0,0,0.45)]">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-primary-500/15 text-primary-400">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-white">Agentes de IA</h3>
                  <span className="text-[10px] text-gray-400">Davinci • Orquestrador</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                <span className="text-[10px] font-bold text-emerald-400">Online</span>
              </div>
            </div>

            {/* Balão Inteligente do Davinci com Radar Operacional Real */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-3 mb-3 space-y-2">
              <div className="flex items-start gap-2.5">
                <div
                  className="w-8 h-8 rounded-full border border-primary-500/35 bg-primary-500 flex items-center justify-center text-white shrink-0"
                  style={{ boxShadow: `0 0 14px rgba(${palette.rgb}, 0.3)` }}
                >
                  <Bot className="w-4 h-4" />
                </div>
                <p className="text-[11px] text-gray-300 leading-relaxed text-left">
                  {metrics.activeCount === 0
                    ? `Olá, ${firstName}! Central pronta para escalar novas ofertas e funis.`
                    : `${firstName}, monitorando ${metrics.activeCount} ${
                        metrics.activeCount === 1 ? 'cliente ativo' : 'clientes ativos'
                      } e seu fluxo financeiro em tempo real.`}
                </p>
              </div>

              {(metrics.overdueCount > 0 || metrics.openTicketsCount > 0) && (
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
                  {metrics.overdueCount > 0 && (
                    <button
                      onClick={() => navigate('/billing')}
                      className="flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[10px] font-semibold text-rose-400 hover:bg-rose-500/20 transition cursor-pointer"
                    >
                      <AlertCircle className="w-3 h-3" />
                      {metrics.overdueCount} pendência(s) financeira(s)
                    </button>
                  )}
                  {metrics.openTicketsCount > 0 && (
                    <button
                      onClick={() => navigate('/support')}
                      className="flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[10px] font-semibold text-amber-400 hover:bg-amber-500/20 transition cursor-pointer"
                    >
                      <LifeBuoy className="w-3 h-3" />
                      {metrics.openTicketsCount} chamado(s) em aberto
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Ações Rápidas em 2 Colunas (Zero Texto Cortado) */}
            <div className="grid grid-cols-2 gap-2 mb-3">
              <button
                onClick={() => navigate('/offers')}
                className="px-2.5 py-2 rounded-xl bg-primary-500/15 hover:bg-primary-500/25 border border-primary-500/30 hover:border-primary-500/50 text-[11px] font-semibold text-primary-400 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>Nova Oferta</span>
              </button>
              <button
                onClick={() => navigate('/funnels')}
                className="px-2.5 py-2 rounded-xl bg-primary-500/15 hover:bg-primary-500/25 border border-primary-500/30 hover:border-primary-500/50 text-[11px] font-semibold text-primary-400 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <GitFork className="w-3.5 h-3.5 shrink-0" />
                <span>Ver Funis</span>
              </button>
              <button
                onClick={() => navigate('/analytics')}
                className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/10 hover:border-primary-500/35 text-[11px] font-medium text-gray-300 hover:text-white transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <BarChart3 className="w-3.5 h-3.5 text-primary-400 shrink-0" />
                <span>Analytics</span>
              </button>
              <button
                onClick={() => navigate('/chat?mode=davinci')}
                className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/10 hover:border-primary-500/35 text-[11px] font-medium text-gray-300 hover:text-white transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5 text-primary-400 shrink-0" />
                <span>Chat Davinci</span>
              </button>
            </div>

            <div className="flex items-center justify-end pt-2 border-t border-white/10 text-xs">
              <button
                onClick={() => navigate('/settings')}
                className="text-gray-400 hover:text-white flex items-center gap-1 text-[11px] cursor-pointer transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Configurações & Tema
              </button>
            </div>
          </div>

          {/* Card: Atalhos de Produção Operacional */}
          <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-[0_8px_32px_rgba(0,0,0,0.45)]">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-primary-500/15 text-primary-400">
                  <Rocket className="w-4 h-4" />
                </div>
                <h3 className="text-xs font-semibold text-white">Laboratórios de Produção</h3>
              </div>
            </div>

            <div className="space-y-2">
              <button
                onClick={() => navigate('/offers')}
                className="w-full p-2.5 rounded-xl bg-white/5 hover:bg-primary-500/10 border border-white/10 hover:border-primary-500/35 flex items-center justify-between transition-all cursor-pointer text-left group"
              >
                <span className="text-xs font-medium text-gray-300 group-hover:text-white">
                  Laboratório de Ofertas
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-gray-500 group-hover:text-primary-400 transition-colors" />
              </button>

              <button
                onClick={() => navigate('/funnels')}
                className="w-full p-2.5 rounded-xl bg-white/5 hover:bg-primary-500/10 border border-white/10 hover:border-primary-500/35 flex items-center justify-between transition-all cursor-pointer text-left group"
              >
                <span className="text-xs font-medium text-gray-300 group-hover:text-white">
                  Arquiteto de Funis
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-gray-500 group-hover:text-primary-400 transition-colors" />
              </button>

              <button
                onClick={() => navigate('/hub-ads')}
                className="w-full p-2.5 rounded-xl bg-white/5 hover:bg-primary-500/10 border border-white/10 hover:border-primary-500/35 flex items-center justify-between transition-all cursor-pointer text-left group"
              >
                <span className="text-xs font-medium text-gray-300 group-hover:text-white">
                  Criativos & HubAds
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-gray-500 group-hover:text-primary-400 transition-colors" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
