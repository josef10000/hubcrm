import { useEffect, useState } from 'react';
import { FirebaseError } from 'firebase/app';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { defaultLayout, readLayout, type WidgetLayout } from './dashboardModel';

const layoutDocument = (uid: string) => doc(db, 'personalFinance', uid, 'dashboardSettings', 'widgets');

export function useWidgetLayout(uid: string) {
  const [layout, setLayout] = useState(defaultLayout);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => onSnapshot(layoutDocument(uid), snapshot => {
    setLayout(readLayout(snapshot.data()));
    setLoaded(true);
    setLoadError(false);
  }, () => {
    setLoaded(true);
    setLoadError(true);
  }), [uid, reload]);

  async function saveLayout(next: WidgetLayout) {
    if (!navigator.onLine) throw new Error('Você está sem conexão. Reconecte para salvar o layout na sua conta.');
    try {
      await setDoc(layoutDocument(uid), next);
    } catch (error) {
      if (error instanceof FirebaseError && error.code === 'permission-denied') {
        throw new Error('O servidor recusou o salvamento do layout por falta de permissão. Suas alterações continuam abertas aqui.');
      }
      if (error instanceof FirebaseError && error.code === 'unavailable') {
        throw new Error('O salvamento está temporariamente indisponível. Tente novamente em instantes.');
      }
      throw new Error('Não foi possível salvar o layout agora. Suas alterações continuam abertas aqui.');
    }
    setLayout(next);
    if (loadError) setReload(value => value + 1);
    setLoadError(false);
  }

  return { layout, loaded, loadError, saveLayout };
}
