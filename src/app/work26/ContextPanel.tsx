import {Sync38} from './Sync38'
import { authFetch } from '@/lib/authFetch';
import type { Brand30 } from '@/shared/context26';
import { useEffect, useCallback, lazy, Suspense, useState, useMemo, type ReactNode } from 'react';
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
  const { isOwner,orgId,uid } = useOrgQueryScope();
  const { workspaceKey } = useUI();
  const { offers } = useCRM();
  const [selection, open] = useState<Selection>();
  const [saved, save] = usePreference(workspaceKey + ':offer26', '');
  const [choice, choose] = usePreference(workspaceKey + ':brand30', '');
  const [catalog, update] = useState<{ key: string; rows: Brand30[]; error: boolean }>();
  const brands = useMemo(() => (catalog?.key === workspaceKey ? catalog.rows : []), [catalog, workspaceKey]);
  const refreshBrands = useCallback(async () => {
    if (!isOwner) return;
    try {
      const response = await authFetch('/api/system_handler?action=mail28', {
        method: 'POST',
        body: JSON.stringify({ op: 'brands' }),
      });
      if (!response.ok) throw Error();
      const result = await response.json();
      if (!Array.isArray(result.items)) throw Error();
      update({ key: workspaceKey, rows: result.items, error: false });
    } catch {
      update((prev) => ({
        key: workspaceKey,
        rows: prev?.key === workspaceKey ? prev.rows : [],
        error: true,
      }));
    }
  }, [workspaceKey, isOwner]);
  useEffect(() => {
    if (choice) void refreshBrands();
  }, [choice, refreshBrands]);
  const brandId = isOwner ? choice : '';
  const brandProductIds = useMemo(
    () => brands.find((x) => x.id === brandId)?.productIds || [],
    [brands, brandId],
  );
  const productId =
    offers?.some((o) => o.id === saved) && (!brandId || brandProductIds.includes(saved)) ? saved : '';

  const value = useMemo(
    () => ({
      productId,
      agentDetails: isOwner,
      brandId,
      brandProductIds,
      brands,
      refreshBrands,
      brandError: !!catalog?.error,
      selectBrand: (id: string) => {
        choose(id);
        save('');
      },
      setProductId: (id: string) => {
        if (brandId && id && !brandProductIds.includes(id)) choose('');
        save(id);
      },
      inspect: (kind: Kind26 = 'product', id = '') => open({ kind, id, scope: workspaceKey }),
    }),
    [
      productId,
      save,
      workspaceKey,
      isOwner,
      brandId,
      brandProductIds,
      brands,
      refreshBrands,
      catalog,
      choose,
    ],
  );
  return (
    <WorkContext.Provider value={value}>
      {children}
      {orgId&&uid&&isOwner&&<Sync38 key={JSON.stringify([orgId,uid])} org={orgId} uid={uid}/>}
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
  const { productId, brandId, brands, selectBrand, inspect } = useProductContext();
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
        <span className={(offer || brandId ? '' : 'hidden md:inline ') + 'max-w-28 truncate'}>
          {offer
            ? hidden
              ? 'Produto'
              : offer.name
            : brandId
              ? hidden
                ? 'Marca'
                : brands.find((b) => b.id === brandId)?.name || 'Marca'
              : 'Empresa'}
        </span>
      </button>
      {(offer || brandId) && (
        <button
          type="button"
          className="p-1.5"
          aria-label="Voltar à empresa inteira"
          onClick={() => selectBrand('')}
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
