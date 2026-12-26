import { lazy, Suspense, useEffect, useState } from 'react';
import { Compass, Plus } from 'lucide-react';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
const Capture = lazy(() => import('./Capture'));
const Explore = lazy(() => import('./Explore'));
export function HubTools() {
  const { uid } = useOrgQueryScope();
  const [view, show] = useState<'explore' | 'capture' | null>(null);
  useEffect(() => {
    const open = () => show((view) => view ?? 'explore');
    window.addEventListener('hub:explore', open);
    return () => window.removeEventListener('hub:explore', open);
  }, []);
  function close() {
    show(null);
  }
  return (
    <>
      <button
        aria-haspopup="dialog"
        aria-label="Explorar o Hub"
        className="flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 font-semibold text-primary-400 hover:bg-primary-500/10"
        onClick={() => show('explore')}
      >
        <Compass size={16} />
        Explorar<span className="hidden sm:inline">o Hub</span>
      </button>
      {uid && (
        <button
          aria-haspopup="dialog"
          aria-label="Captura rápida"
          className="flex shrink-0 items-center gap-1 rounded-lg px-1.5 py-1.5 hover:bg-primary-500/10"
          onClick={() => show('capture')}
        >
          <Plus size={15} />
          Capturar
        </button>
      )}
      <Suspense
        fallback={
          <span role="status" className="sr-only">
            Abrindo…
          </span>
        }
      >
        {view === 'explore' && <Explore close={close} />}
        {view === 'capture' && uid && <Capture key={uid} uid={uid} close={close} />}
      </Suspense>
    </>
  );
}
