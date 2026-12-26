import { useState } from 'react';
import {Page} from '@/shared/components/Trash38';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';



const button =
  'rounded-lg px-3 py-2 hover:bg-white/5 text-primary-400 disabled:opacity-50 aria-pressed:bg-primary-500/15';
export default function Recovery() {
  const { orgId, uid, isOwner } = useOrgQueryScope();
  const privacy = useHubPrivacy();
  const [personal, setPersonal] = useState(false);
  if (!orgId || !uid) return null;
  if (privacy) return <p>**** · Histórico oculto no modo privacidade.</p>;
  const scope = !isOwner || personal ? 'appearance' : 'org';
  return (
    <section className="hub-panel space-y-4 p-5 text-sm">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Registros recuperáveis</h2>
        {isOwner && (
          <div>
            <button className={button} aria-pressed={!personal} onClick={() => setPersonal(false)}>
              Empresa
            </button>
            <button className={button} aria-pressed={personal} onClick={() => setPersonal(true)}>
              Minhas notas e aparência
            </button>
          </div>
        )}
      </header>
      <Page key={JSON.stringify([orgId, uid, scope])} orgId={orgId} uid={uid} scope={scope} />
    </section>
  );
}
