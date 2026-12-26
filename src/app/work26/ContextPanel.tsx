import { lazy, Suspense, useState, useMemo, type ReactNode } from 'react';
import { PackageOpen, X, Presentation } from 'lucide-react';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { useUI } from '@/contexts/UIContext';
import { useCRM } from '@crm';
import { WorkContext, useProductContext, type Kind26 } from '@/shared/context26';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { usePreference } from '@/shared/experience/SectionNav';
import './context.css';
const Drawer = lazy(() => import('./Drawer'));
type Selection = { kind: Kind26; id: string; scope: string };
export function ContextProvider({ children }: { children: ReactNode }) {
  const { isOwner } = useOrgQueryScope();
  const { workspaceKey } = useUI();
  const { offers } = useCRM();
  const [selection, open] = useState<Selection>();
  const [saved, save] = usePreference(workspaceKey + ':offer26', '');
  const productId = offers?.some((o) => o.id === saved) ? saved : '';
  const value = useMemo(
    () => ({
      productId,
      agentDetails: isOwner,
      setProductId: save,
      inspect: (kind: Kind26 = 'product', id = '') => open({ kind, id, scope: workspaceKey }),
    }),
    [productId, save, workspaceKey, isOwner],
  );
  return (
    <WorkContext.Provider value={value}>
      {children}
      {selection?.scope === workspaceKey && (
        <Suspense
          fallback={
            <span role="status" className="fixed right-2 top-2 z-50">
              Abrindo detalhes…
            </span>
          }
        >
          <Drawer {...selection} close={() => open(undefined)} />
        </Suspense>
      )}
    </WorkContext.Provider>
  );
}
export function ContextButton() {
  const { productId, setProductId, inspect } = useProductContext();
  const { offers } = useCRM();
  const hidden = useHubPrivacy();
  const offer = offers?.find((o) => o.id === productId);
  return (
    <div className="inline-flex items-center rounded-lg bg-primary-500/10 text-primary-400">
      <button
        type="button"
        aria-label="Contexto e detalhes"
        title="Contexto e detalhes"
        onClick={() => inspect('product', productId)}
        className="flex items-center gap-1 px-2 py-1.5"
      >
        <PackageOpen size={15} />
        <span className={(offer ? '' : 'hidden md:inline ') + 'max-w-28 truncate'}>
          {offer ? (hidden ? 'Produto' : offer.name) : 'Empresa'}
        </span>
      </button>
      {offer && (
        <button
          type="button"
          className="p-1.5"
          aria-label="Voltar à empresa inteira"
          onClick={() => setProductId('')}
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}
export function WorkspacePreferences() {
  const { densityChoice, setDensity } = useUI();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <strong>Densidade</strong>
      {(['auto', 'compact', 'comfortable', 'spacious'] as const).map((v, i) => (
        <button
          type="button"
          className="rounded-lg p-2 aria-pressed:bg-primary-500/15 aria-pressed:text-primary-400"
          key={v}
          aria-pressed={densityChoice === v}
          onClick={() => {
            setDensity(v);
          }}
        >
          {['Automática', 'Compacta', 'Equilibrada', 'Confortável'][i]}
        </button>
      ))}
      <a
        href="/demonstracao/index.html"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 p-2 text-primary-400"
      >
        <Presentation size={15} />
        Demonstração segura ↗
      </a>
    </div>
  );
}
