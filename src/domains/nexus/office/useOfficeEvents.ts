import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import { toast } from 'sonner';
import type { Transaction } from '@/types';
import { activityStamp, celebrationEnds, currency, localDateKey } from './officeModel';
import type { OfficeEventSettings, OfficeMetrics, OfficeMilestone } from './officeModel';

export function getOfficeFinanceMetrics(transactions: Transaction[] | undefined, dateKey: string) {
  let sales = 0;
  let income = 0;
  let generatedIncome = 0;
  let pendingSales = 0;
  let expenses = 0;
  let adSpend = 0;

  for (const transaction of transactions ?? []) {
    const date: unknown = transaction.paymentDate ?? transaction.date;
    if (typeof date !== 'string' && typeof date !== 'number') continue;
    const transactionDay = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? date : localDateKey(new Date(date));
    if (transactionDay !== dateKey) continue;
    const status = String(transaction.status).toUpperCase();
    if (status === 'CANCELLED') continue;
    const amount = Number(transaction.amount) || 0;

    if (String(transaction.type).toUpperCase() === 'INCOME') {
      generatedIncome += amount;
      if (status === 'PAID') {
        sales++;
        income += amount;
      } else if (status === 'PENDING') {
        pendingSales++;
      }
    } else if (String(transaction.type).toUpperCase() === 'EXPENSE' && status === 'PAID') {
      expenses += amount;
      const category = `${transaction.categoryName ?? ''} ${transaction.categoryId ?? ''} ${transaction.description ?? ''}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      if (/marketing|anuncio|ads|trafego pago|publicidade/.test(category)) adSpend += amount;
    }
  }

  return { sales, income, generatedIncome, pendingSales, expenses, adSpend, result: income - expenses };
}

export function useOfficeEvents(
  transactions: Transaction[] | undefined,
  eventSettings: OfficeEventSettings,
  setEventSettings: Dispatch<SetStateAction<OfficeEventSettings>>,
  setEventLog: Dispatch<SetStateAction<string[]>>,
  reviews: number,
  loaded: boolean,
) {
  const [calendarTick, setCalendarTick] = useState(0);
  const todayKey = localDateKey();
  const finance = useMemo(() => getOfficeFinanceMetrics(transactions, todayKey), [transactions, todayKey]);
  const metrics: OfficeMetrics = {
    ...finance,
    completed: eventSettings.completedDate === todayKey ? eventSettings.simulatedCompleted ?? 0 : 0,
    reviews,
  };
  const activeCelebration = eventSettings.celebration && eventSettings.celebration.until > Date.now() ? eventSettings.celebration : undefined;
  const today = new Date();
  const monthDayKey = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const withinSeasonDates = eventSettings.season.start <= eventSettings.season.end
    ? monthDayKey >= eventSettings.season.start && monthDayKey <= eventSettings.season.end
    : monthDayKey >= eventSettings.season.start || monthDayKey <= eventSettings.season.end;
  const seasonalActive = eventSettings.season.enabled && (withinSeasonDates || Boolean(eventSettings.seasonPreviewUntil && eventSettings.seasonPreviewUntil > Date.now()));

  useEffect(() => {
    if (!loaded || !transactions) return;
    const triggeredToday = eventSettings.triggeredMilestones ?? {};
    const completed = eventSettings.milestones.find(item => {
      if (!item.enabled || triggeredToday[item.id] === todayKey) return false;
      const value = item.metric === 'sales' ? finance.sales : finance.result;
      return value >= item.target;
    });
    if (!completed) return;
    const now = new Date();
    const until = celebrationEnds(eventSettings.celebrationDuration, now);
    setEventSettings(current => ({ ...current, celebration: { title: current.milestones.find(item => item.id === completed.id)?.name || completed.name, until, milestoneId: completed.id, theme: current.celebrationTheme ?? 'spark' }, triggeredMilestones: { ...current.triggeredMilestones, [completed.id]: todayKey } }));
    setEventLog(current => [`${activityStamp(now)} · meta alcançada: ${completed.name}. A comemoração começou.`, ...current].slice(0, 40));
    toast.success(`Meta alcançada: ${completed.name}`);
  }, [loaded, eventSettings.milestones, eventSettings.triggeredMilestones, eventSettings.celebrationDuration, eventSettings.celebrationTheme, finance, todayKey, transactions, setEventSettings, setEventLog]);

  useEffect(() => {
    const celebration = eventSettings.celebration;
    if (!celebration) return;
    const delay = celebration.until - Date.now();
    if (delay <= 0) {
      setEventSettings(current => current.celebration?.until === celebration.until ? { ...current, celebration: undefined } : current);
      return;
    }
    const timer = window.setTimeout(() => setEventSettings(current => current.celebration?.until === celebration.until ? { ...current, celebration: undefined } : current), delay + 100);
    return () => window.clearTimeout(timer);
  }, [eventSettings.celebration, setEventSettings]);

  useEffect(() => {
    const previewUntil = eventSettings.seasonPreviewUntil;
    if (!previewUntil) return;
    const delay = previewUntil - Date.now();
    if (delay <= 0) {
      setEventSettings(current => current.seasonPreviewUntil === previewUntil ? { ...current, seasonPreviewUntil: undefined } : current);
      return;
    }
    const timer = window.setTimeout(() => setEventSettings(current => current.seasonPreviewUntil === previewUntil ? { ...current, seasonPreviewUntil: undefined } : current), delay + 100);
    return () => window.clearTimeout(timer);
  }, [eventSettings.seasonPreviewUntil, setEventSettings]);

  useEffect(() => {
    const now = new Date();
    const untilMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime() + 1000;
    const timer = window.setTimeout(() => setCalendarTick(value => value + 1), untilMidnight);
    return () => window.clearTimeout(timer);
  }, [calendarTick]);

  function updateEventSettings(next: OfficeEventSettings) {
    setEventSettings(current => {
      const turnedOff = current.milestones.filter(previous => !next.milestones.some(item => item.id === previous.id && item.enabled));
      const activeCelebrationWasDisabled = Boolean(current.celebration && turnedOff.some(item => current.celebration?.milestoneId === item.id || (!current.celebration?.milestoneId && current.celebration?.title === item.name)));
      const seasonTurnedOff = current.season.enabled && !next.season.enabled;
      return {
        ...next,
        celebration: activeCelebrationWasDisabled ? undefined : next.celebration,
        seasonPreviewUntil: seasonTurnedOff ? undefined : next.seasonPreviewUntil,
      };
    });
  }

  function previewCelebration(milestone: OfficeMilestone) {
    const now = new Date();
    const until = celebrationEnds(eventSettings.celebrationDuration, now);
    setEventSettings(current => ({ ...current, celebration: { title: milestone.name || (milestone.metric === 'sales' ? `${milestone.target} vendas no dia` : `${currency(milestone.target)} de resultado`), until, milestoneId: milestone.id, theme: current.celebrationTheme ?? 'spark' } }));
    setEventLog(current => [`${activityStamp(now)} · prévia da comemoração “${milestone.name}” ativada.`, ...current].slice(0, 40));
    toast.success(`Comemoração ativada até ${new Date(until).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.`);
  }

  function previewSeason() {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
    setEventSettings(current => ({ ...current, season: { ...current.season, enabled: true }, seasonPreviewUntil: midnight }));
    toast.success(`Tema ${eventSettings.season.name} ativado para visualização até meia-noite.`);
  }

  return { todayKey, metrics, activeCelebration, seasonalActive, updateEventSettings, previewCelebration, previewSeason };
}
