import { useEffect, useMemo, useRef, useState } from 'react';
import { useTransactions } from '@/hooks/queries/useFinance';
import { useClients } from '@/hooks/queries/useClients';
import { useCRM } from '@crm';
import { soundEffects } from '../utils/soundEffects';

export function useFinancialScreenController() {
  const { effectiveOrgId } = useCRM();
  const { data: transactionsData = [] } = useTransactions();
  const { data: clientsData = [] } = useClients();
  const [clockMinute, setClockMinute] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setClockMinute(minute => minute + 1), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // Meta diária de faturamento (Persistida no localStorage)
  const [dailyGoal, setDailyGoal] = useState<number>(() => {
    const saved = localStorage.getItem('hubcrm_daily_goal');
    return saved ? parseFloat(saved) : 5000;
  });
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [tempGoal, setTempGoal] = useState<string>(dailyGoal.toString());

  // Rastreamento para efeito sonoro ao entrar nova venda paga
  const lastPaidTxIdRef = useRef<string | null>(null);
  const [celebrationPulse, setCelebrationPulse] = useState(false);

  // Início e Fim do Dia Atual (00:00:00 até 23:59:59)
  const todayRange = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    return { start: start.getTime(), end: end.getTime() };
  }, [clockMinute]);

  // Os indicadores usam lançamentos de entrada registrados hoje. Cancelados não entram no total.
  const todayTransactions = useMemo(() => transactionsData.filter(tx => {
    const txTime = tx.paymentDate || tx.date;
    const status = String(tx.status || '').toUpperCase();
    return txTime >= todayRange.start && txTime <= todayRange.end && tx.type === 'INCOME' && status !== 'CANCELLED' && status !== 'CANCELED';
  }), [transactionsData, todayRange]);

  const todayPaidTransactions = useMemo(
    () => todayTransactions.filter(tx => String(tx.status || '').toUpperCase() === 'PAID'),
    [todayTransactions]
  );
  const todayPendingTransactions = useMemo(
    () => todayTransactions.filter(tx => String(tx.status || '').toUpperCase() === 'PENDING'),
    [todayTransactions]
  );
  const todayOverdueTransactions = useMemo(
    () => todayTransactions.filter(tx => String(tx.status || '').toUpperCase() === 'OVERDUE'),
    [todayTransactions]
  );

  const metrics = useMemo(() => {
    const sum = (items: typeof todayTransactions) => items.reduce((total, tx) => total + (Number(tx.amount) || 0), 0);
    const valorGerado = sum(todayTransactions);
    const valorPago = sum(todayPaidTransactions);
    const valorPendente = sum(todayPendingTransactions);
    const valorVencido = sum(todayOverdueTransactions);
    const taxaPagos = todayTransactions.length ? (todayPaidTransactions.length / todayTransactions.length) * 100 : 0;
    const ticketMedio = todayPaidTransactions.length ? valorPago / todayPaidTransactions.length : 0;
    return {
      valorGerado, valorPago, valorPendente, valorVencido, taxaPagos, ticketMedio,
      totalVendasPagas: todayPaidTransactions.length,
      totalTentativas: todayTransactions.length,
      totalPendentes: todayPendingTransactions.length,
      totalVencidas: todayOverdueTransactions.length,
    };
  }, [todayTransactions, todayPaidTransactions, todayPendingTransactions, todayOverdueTransactions]);

  // Efeito Sonoro ao entrar nova venda
  useEffect(() => {
    if (todayPaidTransactions.length > 0) {
      const mostRecent = todayPaidTransactions[0];
      if (lastPaidTxIdRef.current && lastPaidTxIdRef.current !== mostRecent.id) {
        soundEffects.playCashChime();
        setCelebrationPulse(true);
        setTimeout(() => setCelebrationPulse(false), 2000);
      }
      lastPaidTxIdRef.current = mostRecent.id;
    }
  }, [todayPaidTransactions]);

  // Distribuição de Faturamento por Hora (00h às 23h)
  const hourlyData = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, i) => ({
      hour: `${i.toString().padStart(2, '0')}h`,
      paid: 0,
      generated: 0
    }));

    todayTransactions.forEach(tx => {
      const txDate = new Date(tx.paymentDate || tx.date);
      const h = txDate.getHours();
      if (h >= 0 && h < 24) {
        hours[h].generated += tx.amount || 0;
        if (tx.status === 'PAID') {
          hours[h].paid += tx.amount || 0;
        }
      }
    });

    const maxAmount = Math.max(...hours.map(h => Math.max(h.paid, h.generated)), 100);
    return { hours, maxAmount };
  }, [todayTransactions]);

  // Salvar Meta
  const handleSaveGoal = () => {
    const parsed = parseFloat(tempGoal);
    if (!isNaN(parsed) && parsed > 0) {
      setDailyGoal(parsed);
      localStorage.setItem('hubcrm_daily_goal', parsed.toString());
      setIsEditingGoal(false);
    }
  };

  const goalProgress = Math.min(100, (metrics.valorPago / (dailyGoal || 1)) * 100);

  return {
    effectiveOrgId,
    transactionsData,
    clientsData,
    clockMinute,
    setClockMinute,
    dailyGoal,
    setDailyGoal,
    isEditingGoal,
    setIsEditingGoal,
    tempGoal,
    setTempGoal,
    lastPaidTxIdRef,
    celebrationPulse,
    setCelebrationPulse,
    todayRange,
    todayTransactions,
    todayPaidTransactions,
    todayPendingTransactions,
    todayOverdueTransactions,
    metrics,
    hourlyData,
    handleSaveGoal,
    goalProgress
  };
}
