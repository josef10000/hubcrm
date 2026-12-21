import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Transaction } from '@/types';

function dayStart() {
  const day = new Date();
  return day.setHours(0, 0, 0, 0);
}

function totalMonth(rows: Transaction[], start: number, end: number, today: number, since: number) {
  const daily = Array<number>(new Date(today).getDate()).fill(0);
  const costs = daily.slice();
  let recentIncome = 0, recentCosts = 0;
  let income = 0, expenses = 0, receipts = 0;
  for (const row of rows) {
    const date = Number(row.paymentDate || row.date);
    if (row.status !== 'PAID' || !(date >= start && date < end)) continue;
    const cents = Math.round(Number(row.amount) * 100);
    if (!Number.isSafeInteger(cents)) return null;
    if (row.type === 'EXPENSE') {
      expenses += cents;
      costs[new Date(date).getDate() - 1] += cents;
      if (date > since) recentCosts += cents;
    }
    if (row.type !== 'INCOME') continue;
    receipts++;
    if (date > since) recentIncome += cents;
    income += cents;
    daily[new Date(date).getDate() - 1] += cents;
  }
  return {
    today, recentIncome, recentCosts, costs, daily, receipts, income, expenses, balance: income - expenses,
    margin: income > 0 ? (income - expenses) / income : null,
  };
}

export type MonthTotals = NonNullable<ReturnType<typeof totalMonth>>;
type Result = { scope: string; totals?: MonthTotals; message?: string; cached?: boolean };

/** Settlement dates can differ from due dates. Legacy entries may have no paymentDate. */
export function useExecutiveCash(org: string | undefined, uid: string | undefined, enabled: boolean, since = 0) {
  const [today, setToday] = useState(dayStart);
  const [data, setData] = useState<Result>();
  const scope = [org, uid, today].join('/');
  useEffect(() => {
    if (!enabled) return;
    setToday(dayStart());
    const timer = window.setInterval(() => setToday(dayStart()), 60_000);
    return () => window.clearInterval(timer);
  }, [enabled]);
  useEffect(() => {
    setData(undefined);
    if (!org || !uid || !enabled) return;
    const start = new Date(today).setDate(1);
    const end = new Date(today).setDate(new Date(today).getDate() + 1);
    const records = collection(db, 'organizations', org, 'transactions');
    const windows = new Map<string, { rows: Transaction[]; cached: boolean }>();
    let stopped = false;
    const unsubscribe = ['date', 'paymentDate'].map(field => onSnapshot(
      query(records, where(field, '>=', start), where(field, '<', end)),
      { includeMetadataChanges: true },
      snapshot => {
        if (stopped) return;
        const rows = snapshot.docs.map(doc => doc.data() as Transaction)
          .filter(row => field === 'paymentDate' ? !!row.paymentDate : !row.paymentDate);
        windows.set(field, { rows, cached: snapshot.metadata.fromCache });
        if (windows.size < 2) return;
        const parts = [...windows.values()];
        const cached = parts.some(part => part.cached);
        const totals = totalMonth(parts.flatMap(part => part.rows), start, end, today, since);
        if (!totals || cached) {
          setData({ scope, message: cached ? 'Aguardando confirmação do servidor…' : 'Há lançamentos com valor inválido.' });
        } else setData({ scope, totals });
      },
      error => {
        stopped = true;
        setData({ scope, message: error.code === 'permission-denied' ? 'Acesso restrito' : 'Dados financeiros indisponíveis' });
      },
    ));
    return () => { stopped = true; unsubscribe.forEach(stop => stop()); };
  }, [org, scope, today, uid, enabled, since]);
  return enabled && data?.scope === scope ? data : undefined;
}
