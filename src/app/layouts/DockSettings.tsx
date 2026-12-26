import {useOrgQueryScope} from '@/hooks/queries/useOrgQueryScope';
import { useState } from 'react';
import { navGroups } from '@/constants/navigation';
import { useDockOrder } from '@/contexts/useDockOrder';
import { usePermissions } from '@auth';
import type { AppPermission } from '@/constants/permissions';
export function DockSettings({ scope }: { scope: string }) {
  const { order, move } = useDockOrder(scope);
  const { hasPermission } = usePermissions();
  const {isOwner}=useOrgQueryScope();
  const [error, setError] = useState(false);
  const ids = order.split(',');
  const groups = navGroups
    .filter((g) => g.items.some((item) => (!item.owner || isOwner) && (!item.permission || hasPermission(item.permission as AppPermission))))
    .sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  return (
    <details>
      <summary className="cursor-pointer py-1">Organizar grupos da dock</summary>
      <div className="flex flex-wrap gap-3">
        {groups.map((g, i) => (
          <div key={g.id} className="flex items-center gap-1">
            <button
              className="p-2 disabled:opacity-30"
              disabled={!i}
              aria-label={'Mover ' + g.label + ' para a esquerda'}
              onClick={() => setError(!move(g.id, groups[i - 1].id))}
            >
              ←
            </button>
            {g.label}
            <button
              className="p-2 disabled:opacity-30"
              disabled={i === groups.length - 1}
              aria-label={'Mover ' + g.label + ' para a direita'}
              onClick={() => setError(!move(g.id, groups[i + 1].id))}
            >
              →
            </button>
          </div>
        ))}
      </div>
      {error && <p role="alert">O navegador impediu salvar a ordem.</p>}
    </details>
  );
}
