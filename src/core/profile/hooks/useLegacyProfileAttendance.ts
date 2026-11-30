import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { format } from 'date-fns';
import { type TimeLog, getLocalDateString, calculateNetDuration } from '@/store/slices/timeTrackingSlice';
export function useLegacyProfileAttendance(uid: string | undefined, orgId: string | undefined) {
  // Lógica de Ponto Eletrônico Individual (Meu Expediente)
  const [myTimeLogs, setMyTimeLogs] = useState<TimeLog[]>([]);
  const todayLocalDateStr = getLocalDateString();
  const todayLog = myTimeLogs.find(l => l.date === todayLocalDateStr);
  const [selectedMonth, setSelectedMonth] = useState<string>(() => format(new Date(), 'yyyy-MM'));

  const [elapsedToday, setElapsedToday] = useState(0);
  const myMonthlyLogs = myTimeLogs.filter(l => l && l.date && typeof l.date === 'string' && l.date.startsWith(selectedMonth));

  useEffect(() => {
    if (!uid || !orgId) return;
    const q = query(
      collection(db, 'organizations', orgId, 'time_logs'),
      where('userId', '==', uid)
    );
    const unsub = onSnapshot(q, (snap) => {
      const logs = snap.docs.map(d => d.data() as TimeLog);
      logs.sort((a, b) => b.startTime - a.startTime);
      setMyTimeLogs(logs);
    });
    return () => unsub();
  }, [uid, orgId]);

  useEffect(() => {
    if (!todayLog || todayLog.status !== 'active') {
      if (todayLog) {
        setElapsedToday(todayLog.totalDuration);
      } else {
        setElapsedToday(0);
      }
      return;
    }

    const timer = setInterval(() => {
      const duration = calculateNetDuration(todayLog.startTime, undefined, todayLog.pauses);
      setElapsedToday(duration);
    }, 1000);

    return () => clearInterval(timer);
  }, [todayLog]);

  return { myTimeLogs, setMyTimeLogs, todayLocalDateStr, todayLog, selectedMonth, setSelectedMonth, elapsedToday, myMonthlyLogs };
}
