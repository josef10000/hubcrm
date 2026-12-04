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

  // Filtragem de Transações de Hoje
  const todayTransactions = useMemo(() => {
    return transactionsData.filter(tx => {
      const txTime = tx.paymentDate || tx.date;
      return txTime >= todayRange.start && txTime <= todayRange.end && tx.type === 'INCOME';
    });
  }, [transactionsData, todayRange]);

  // Transações Pagas de Hoje
  const todayPaidTransactions = useMemo(() => {
    return todayTransactions.filter(tx => tx.status === 'PAID');
  }, [todayTransactions]);

  // Transações Pendentes de Hoje
  const todayPendingTransactions = useMemo(() => {
    return todayTransactions.filter(tx => tx.status === 'PENDING');
  }, [todayTransactions]);

  // Totais Financeiros do Dia
  const metrics = useMemo(() => {
    // ⚡ Valor Total Gerado (Todas as cobranças/intenções de compra emitidas hoje)
    const valorGerado = todayTransactions.reduce((acc, tx) => acc + (tx.amount || 0), 0);

    // ✅ Valor Total Pago (Efetivamente liquidado no caixa)
    const valorPago = todayPaidTransactions.reduce((acc, tx) => acc + (tx.amount || 0), 0);

    // 🔄 Pendente de Recuperação
    const pendenteRecuperacao = Math.max(0, valorGerado - valorPago);

    // 📈 Taxa de Conversão do Caixa (%)
    const taxaConversao = valorGerado > 0 ? (valorPago / valorGerado) * 100 : 0;

    // Ticket Médio Pago
    const ticketMedio = todayPaidTransactions.length > 0 ? valorPago / todayPaidTransactions.length : 0;

    // Métricas por Método de Pagamento (Classificação por Descrição / Categoria / Metadados)
    let pixGerado = 0, pixPago = 0, pixQtdGerado = 0, pixQtdPago = 0;
    let cardGerado = 0, cardPago = 0, cardQtdGerado = 0, cardQtdPago = 0;
    let boletoGerado = 0, boletoPago = 0, boletoQtdGerado = 0, boletoQtdPago = 0;

    todayTransactions.forEach(tx => {
      const desc = (tx.description || '').toLowerCase();
      const isPix = desc.includes('pix') || desc.includes('qr') || tx.notes?.toLowerCase().includes('pix');
      const isBoleto = desc.includes('boleto') || tx.notes?.toLowerCase().includes('boleto');
      const isCard = !isPix && !isBoleto; // Padrão ou cartão de crédito

      if (isPix) {
        pixGerado += tx.amount || 0;
        pixQtdGerado++;
        if (tx.status === 'PAID') {
          pixPago += tx.amount || 0;
          pixQtdPago++;
        }
      } else if (isBoleto) {
        boletoGerado += tx.amount || 0;
        boletoQtdGerado++;
        if (tx.status === 'PAID') {
          boletoPago += tx.amount || 0;
          boletoQtdPago++;
        }
      } else {
        cardGerado += tx.amount || 0;
        cardQtdGerado++;
        if (tx.status === 'PAID') {
          cardPago += tx.amount || 0;
          cardQtdPago++;
        }
      }
    });

    return {
      valorGerado,
      valorPago,
      pendenteRecuperacao,
      taxaConversao,
      ticketMedio,
      totalVendasPagas: todayPaidTransactions.length,
      totalTentativas: todayTransactions.length,
      pix: {
        gerado: pixGerado,
        pago: pixPago,
        qtdGerado: pixQtdGerado,
        qtdPago: pixQtdPago,
        taxa: pixGerado > 0 ? (pixPago / pixGerado) * 100 : 0
      },
      card: {
        gerado: cardGerado,
        pago: cardPago,
        qtdGerado: cardQtdGerado,
        qtdPago: cardQtdPago,
        taxa: cardGerado > 0 ? (cardPago / cardGerado) * 100 : 0
      },
      boleto: {
        gerado: boletoGerado,
        pago: boletoPago,
        qtdGerado: boletoQtdGerado,
        qtdPago: boletoQtdPago,
        taxa: boletoGerado > 0 ? (boletoPago / boletoGerado) * 100 : 0
      }
    };
  }, [todayTransactions, todayPaidTransactions]);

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
    metrics,
    hourlyData,
    handleSaveGoal,
    goalProgress
  };
}
