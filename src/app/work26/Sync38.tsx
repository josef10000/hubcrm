import { waitForPendingWrites } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useEffect, useState, useCallback, useRef } from 'react';
import { flush38, jobs38, prefix38, remove38, types38, type Job38 } from '@/shared/offline38';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { useProductContext } from '@/shared/context26';
import { toast } from 'sonner';
export function Sync38({ org, uid }: { org: string; uid: string }) {
  const hidden = useHubPrivacy();
  const { refreshBrands } = useProductContext();
  const [jobs, set] = useState<Job38[]>([]);
  const [online, net] = useState(navigator.onLine);
  const [draining, drain] = useState(false);
  const [open, show] = useState(false);
  const busy = useRef(false);
  const read = useCallback(() => {
    net(navigator.onLine);
    try {
      set(jobs38(prefix38(org, uid)));
    } catch {
      set([]);
    }
  }, [org, uid]);
  const sync = useCallback(async () => {
    read();
    if (busy.current || !navigator.onLine) return;
    busy.current = true;
    try {
      if (await flush38(uid, org)) {
        await refreshBrands();
        window.dispatchEvent(new Event('brandsChanged'));
        window.dispatchEvent(new Event('synced38'));
        toast.success('Alterações pendentes sincronizadas.');
      }
    } catch {
      /* Storage may be disabled */
    } finally {
      busy.current = false;
      read();
    }
  }, [read, org, uid, refreshBrands]);
  useEffect(() => {
    void sync();
    const reconnect = () => {
      void sync();
      drain(true);
      void waitForPendingWrites(db)
        .catch(() => toast.error('Confira os registros locais ao entrar novamente.'))
        .finally(() => drain(false));
    };
    window.addEventListener('online', reconnect);
    window.addEventListener('offline', read);
    window.addEventListener('storage', read);
    window.addEventListener('pending38', read);
    return () => {
      window.removeEventListener('online', reconnect);
      window.removeEventListener('offline', read);
      window.removeEventListener('storage', read);
      window.removeEventListener('pending38', read);
    };
  }, [sync, read]);
  useEffect(() => {
    if (jobs.length && online) {
      const t = setInterval(() => {
        if (!document.hidden) void sync();
      }, 60000);
      return () => clearInterval(t);
    }
  }, [jobs.length, online, sync]);
  if (!jobs.length && online && !draining) return null;
  return (
    <aside className="fixed right-3 top-14 z-50 max-w-[min(24rem,93vw)] rounded-xl border border-current/20 bg-[var(--surface-bg)] p-2 text-sm shadow-xl backdrop-blur-xl">
      <button onClick={() => show(!open)} aria-expanded={open}>
        {online ? 'Sincronização' : 'Sem conexão'} ·{' '}
        {draining ? 'Verificando Firestore' : jobs.length + ' pendentes'}
      </button>
      {open && (
        <div className="max-h-[55vh] space-y-3 overflow-auto p-2">
          <p>
            Fila local de marcas e produtos. O Firestore sincroniza separadamente. Após sete dias, revise e
            salve novamente.
          </p>
          {jobs.map((j) => (
            <details key={j.id}>
              <summary>
                {types38[j.body.op]} ·{' '}
                {j.blocked || Date.now() - j.at > 604800000 ? 'Revisar versão ou acesso' : 'Aguardando'}
              </summary>
              {!hidden && (
                <pre className="whitespace-pre-wrap break-all">{JSON.stringify(j.body, null, 2)}</pre>
              )}
              <button className="text-red-400" onClick={() => remove38(j)}>
                Descartar alteração local
              </button>
            </details>
          ))}
          <button className="text-primary-400" disabled={!online} onClick={() => void sync()}>
            Sincronizar agora
          </button>
        </div>
      )}
    </aside>
  );
}
