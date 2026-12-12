import { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useCRM } from '@crm';
import { eligible, issueLabels, type SyncReport } from '@/services/paymentSync';

function loadReports(key: string): SyncReport[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(data) ? data.filter(r => r && Number.isFinite(r.at) && Array.isArray(r.issues)
      && r.issues.every((issue: SyncReport['issues'][number]) => issue && typeof issue.id === 'string' && Object.hasOwn(issueLabels, issue.reason))).slice(0, 10) : [];
  } catch { return []; }
}

function summary(report: SyncReport) {
  return [
    new Date(report.at).toLocaleString('pt-BR'),
    report.checked + ' conferidos',
    report.updated + ' atualizados',
    report.issues.length + ' pendentes',
    report.skipped + ' ignorados',
  ].join(' · ');
}

export function PaymentSyncPanel({ scope }: { scope: string }) {
  const { clients, syncPayments, isSyncing } = useCRM();
  const storageKey = 'hub-asaas-sync:' + scope;
  const [history, setHistory] = useState(() => loadReports(storageKey));
  const [error, setError] = useState('');
  const latest = history[0];
  const ready = useMemo(() => clients.filter(eligible), [clients]);
  const pendingIds = new Set(latest?.issues.map(issue => issue.id));
  const retry = ready.filter(client => pendingIds.has(client.id));
  const names = new Map(clients.map(client => [client.id, client.name]));

  async function run(onlyPending: boolean) {
    setError('');
    try {
      const report = await syncPayments(onlyPending ? retry : ready);
      if (!report) {
        setError('Aguarde a conexão da conta e tente novamente.');
        return;
      }
      const next = [report, ...history].slice(0, 10);
      setHistory(next);
      try { localStorage.setItem(storageKey, JSON.stringify(next)); }
      catch { setError('Não foi possível salvar o histórico local.'); }
    } catch {
      setError('Sincronização interrompida. Verifique a sessão e tente novamente.');
    }
  }

  return <section className="hub-panel p-4 space-y-3 text-sm text-text-main" aria-label="Sincronização Asaas">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 className="font-semibold">Cobranças do Asaas</h3>
        <p className="text-text-muted text-xs">Atualiza o status no CRM para {ready.length} clientes vinculados, sem cancelamentos ou cortesias.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {retry.length > 0 && <button type="button" disabled={isSyncing} onClick={() => run(true)}
          className="rounded-xl p-3 text-primary-400 hover:bg-surface-glass disabled:opacity-50">Repetir pendentes ({retry.length})</button>}
        <button type="button" onClick={() => run(false)} disabled={isSyncing || !ready.length}
          className="flex items-center gap-2 rounded-xl px-4 py-3 bg-primary-500/15 font-semibold disabled:opacity-50">
          <RefreshCw size={16} className={isSyncing ? 'animate-spin' : ''} />
          {isSyncing ? 'Sincronizando…' : 'Sincronizar cobranças'}
        </button>
      </div>
    </div>
    <p role="status">{latest ? 'Última tentativa · ' + summary(latest) : 'Nenhuma sincronização registrada neste dispositivo.'}</p>
    {error && <p role="alert" className="text-accent-error">{error}</p>}
    {latest?.issues.length > 0 && <details>
      <summary className="cursor-pointer text-accent-warning">Ver pendências da última tentativa</summary>
      <ul className="max-h-52 overflow-auto py-2">{latest.issues.map(issue =>
        <li key={issue.id}>{names.get(issue.id) || 'Cliente indisponível'} · {issueLabels[issue.reason]}</li>)}</ul>
    </details>}
    {history.length > 1 && <details>
      <summary className="cursor-pointer text-text-muted">Histórico neste dispositivo</summary>
      <ul className="pt-2 space-y-1 text-xs">{history.map(report => <li key={report.at}>{summary(report)}</li>)}</ul>
    </details>}
  </section>;
}
