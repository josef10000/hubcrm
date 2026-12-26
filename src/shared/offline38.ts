import type { Costs38 } from './channel38';
import { authFetch } from '@/lib/authFetch';
import { auth } from '@/lib/firebase';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
export const types38 = {
  dna31: 'DNA da marca',
  portfolio: 'Produtos e meta',
  launch32: 'Validação do lançamento',
  economics38: 'Custos por canal',
};
export type Job38 = {
  key: string;
  id: string;
  body: Record<string, unknown> & { op: keyof typeof types38 };
  at: number;
  blocked?: boolean;
};
export const prefix38 = (org: string, uid: string) => 'hub.pending.38.' + JSON.stringify([org, uid]) + '.';
const notify = () => window.dispatchEvent(new Event('pending38'));
export function jobs38(prefix: string) {
  const jobs: Job38[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(prefix)) continue;
    try {
      const j = JSON.parse(localStorage.getItem(key)!);
      if (j?.key === key && Object.hasOwn(types38, j.body.op) && typeof j.id === 'string') jobs.push(j);
    } catch {
      continue;
    }
  }
  return jobs.sort((a, b) => a.at - b.at);
}
export function remove38(j: Job38) {
  if (JSON.parse(localStorage.getItem(j.key) || 'null')?.id === j.id) localStorage.removeItem(j.key);
  notify();
}
async function send(j: Job38, uid: string, org: string) {
  if (auth.currentUser?.uid !== uid) throw Error('Sessão alterada');
  const r = await authFetch('/api/system_handler?action=mail28', {
    method: 'POST',
    body: JSON.stringify({ ...j.body, queueId: j.id, queueOrg: org, queueUid: uid }),
    signal: AbortSignal.timeout(20000),
  });
  if (r.ok) return { data: await r.json() };
  if (r.status === 408 || r.status === 429 || r.status >= 500) throw new TypeError('Rede indisponível');
  return { blocked: true };
}
export function useWrite38() {
  const { uid, orgId, isOwner } = useOrgQueryScope();
  return async (body: Job38['body']) => {
    if (!orgId || !uid || !isOwner || auth.currentUser?.uid !== uid) throw Error('Sessão inválida');
    const key =
      prefix38(orgId, uid) +
      JSON.stringify([
        body.op,
        body.brandId || body.productId,
        ...(body.op === 'economics38' ? [(body.costs as Costs38).month, (body.costs as Costs38).source] : []),
      ]);
    const j = { id: crypto.randomUUID(), body, key, at: Date.now() };
    if (navigator.onLine) {
      try {
        const result = await send(j, uid, orgId);
        if (result.blocked) throw Error('Revise a versão e os dados.');
        try {
          const previous = JSON.parse(localStorage.getItem(key) || 'null');
          if (previous && previous.at <= j.at) {
            localStorage.removeItem(key);
            notify();
          }
        } catch {
          /* A confirmed remote write needs no local cache. */
        }
        return result.data;
      } catch (e) {
        if (!(e instanceof TypeError) && !(e instanceof DOMException && e.name === 'TimeoutError')) throw e;
      }
    }
    localStorage.setItem(key, JSON.stringify(j));
    notify();
    return { queued: true };
  };
}
export async function flush38(uid: string, org: string) {
  const prefix = prefix38(org, uid);
  const work = async () => {
    let synced = 0;
    for (const j of jobs38(prefix)) {
      if (!navigator.onLine || auth.currentUser?.uid !== uid) break;
      if (j.blocked || Date.now() - j.at > 7 * 86400000) continue;
      try {
        const result = await send(j, uid, org);
        if (result.blocked) {
          if (JSON.parse(localStorage.getItem(j.key) || 'null')?.id === j.id)
            localStorage.setItem(j.key, JSON.stringify({ ...j, blocked: true }));
        } else {
          remove38(j);
          synced++;
        }
      } catch {
        break;
      }
    }
    return synced;
  };
  return navigator.locks ? navigator.locks.request(prefix, work) : work();
}
