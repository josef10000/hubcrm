import { useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { defaultLayout, readLayout, type WidgetLayout } from './dashboardModel';

const layoutDocument = (uid: string) => doc(db, 'personalFinance', uid, 'dashboardSettings', 'widgets');

export function useWidgetLayout(uid: string) {
  const [layout, setLayout] = useState(defaultLayout);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => onSnapshot(layoutDocument(uid), snapshot => {
    setLayout(readLayout(snapshot.data()));
    setLoaded(true);
    setLoadError(false);
  }, () => {
    setLoaded(true);
    setLoadError(true);
  }), [uid]);

  async function saveLayout(next: WidgetLayout) {
    if (!navigator.onLine) throw new Error('Conexão indisponível.');
    await setDoc(layoutDocument(uid), next);
    setLayout(next);
    setLoadError(false);
  }

  return { layout, loaded, loadError, saveLayout };
}
