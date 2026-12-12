import { authFetch } from '@/lib/authFetch';
import { auth } from '@/lib/firebase';
import type { Client } from '@/types';

export const issueLabels = {
  review: 'Conferir vínculo ou situação no Asaas',
  missing: 'Nenhuma cobrança encontrada',
  failed: 'Falha de consulta ou gravação',
  limited: 'Limite de consultas atingido. Aguarde um minuto',
  denied: 'Sessão ou acesso inválido',
  interrupted: 'Lote interrompido',
} as const;

export type SyncReport = {
  at: number;
  checked: number;
  updated: number;
  skipped: number;
  issues: { id: string; reason: keyof typeof issueLabels }[];
};

export function eligible(client: Client) {
  return Boolean(client.asaasCustomerId && client.status !== 'Cancelado' && !client.isCourtesy);
}

export async function reconcilePayments(orgId: string, clients: Client[]): Promise<SyncReport> {
  const uid = auth.currentUser?.uid;
  if (!uid || !orgId) throw new Error('Sessão inválida');
  const ids = Array.from(new Set(clients.filter(eligible).map(client => client.id)));
  const report: SyncReport = { at: Date.now(), checked: 0, updated: 0, skipped: 0, issues: [] };
  for (let i = 0; i < ids.length; i += 8) {
    const batch = ids.slice(i, i + 8);
    if (auth.currentUser?.uid !== uid) throw new Error('A conta mudou');
    try {
      const response = await authFetch('/api/asaas/sync-payments', {
        method: 'POST', body: JSON.stringify({ orgId, ids: batch }), signal: AbortSignal.timeout(45000),
      });
      if (!response.ok) {
        const reason = response.status === 429 ? 'limited' : [401, 403].includes(response.status) ? 'denied' : 'failed';
        for (const id of batch) report.issues.push({ id, reason });
      } else {
        const { results } = await response.json() as { results: {id: string; status: string}[] };
        const byId = new Map(results.map(row => [row.id, row.status]));
        for (const id of batch) {
          const status = byId.get(id);
          if (status === 'updated' || status === 'unchanged') {
            report.checked++;
            if (status === 'updated') report.updated++;
          } else if (status === 'skipped') report.skipped++;
          else report.issues.push({ id, reason: status && Object.hasOwn(issueLabels, status) ? status as keyof typeof issueLabels : 'failed' });
        }
        if (![...byId.values()].includes('limited')) continue;
      }
    } catch {
      for (const id of batch) report.issues.push({ id, reason: 'failed' });
    }
    for (const id of ids.slice(i + batch.length)) report.issues.push({ id, reason: 'interrupted' });
    break;
  }
  report.at = Date.now();
  return report;
}
