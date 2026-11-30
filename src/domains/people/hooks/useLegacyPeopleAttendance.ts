import { useEffect, useRef, useState } from 'react';
import { useCRMStore } from '@/store/useCRMStore';
import { getLocalDateString, calculateNetDuration } from '@/store/slices/timeTrackingSlice';
export function useLegacyPeopleAttendance(activeTab: string, effectiveOrgId: string) {
  const allLogs = useCRMStore(s => s.allLogs);
  const loadAllLogs = useCRMStore(s => s.loadAllLogs);
  const [elapsedTimes, setElapsedTimes] = useState<{ [userId: string]: number }>({});

  const allLogsRef = useRef(allLogs);
  useEffect(() => {
    allLogsRef.current = allLogs;
  }, [allLogs]);

  // Efeito 1: Assinatura estável dos logs do Firestore
  useEffect(() => {
    if (activeTab !== 'expediente' || !effectiveOrgId) return;
    const unsub = loadAllLogs();
    return () => unsub();
  }, [activeTab, effectiveOrgId]);

  // Efeito 2: Timer reativo independente de re-assinatura
  useEffect(() => {
    if (activeTab !== 'expediente' || !effectiveOrgId) return;

    const timer = setInterval(() => {
      const todayStr = getLocalDateString();
      const newElapsed: { [userId: string]: number } = {};

      allLogsRef.current.forEach(log => {
        if (log.date === todayStr) {
          if (log.status === 'active') {
            newElapsed[log.userId] = calculateNetDuration(log.startTime, undefined, log.pauses);
          } else {
            newElapsed[log.userId] = log.totalDuration;
          }
        }
      });

      setElapsedTimes(newElapsed);
    }, 1000);

    return () => clearInterval(timer);
  }, [activeTab, effectiveOrgId]);

  
  return { allLogs, elapsedTimes };
}
