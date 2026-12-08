import { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { ArchiveRestore } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { Button } from '@shared/design-system';
import { money, type AuditEvent } from '../ledger';
import type { usePersonalFinance } from '../usePersonalFinance';
import { Empty, Panel } from './FinanceToolPrimitives';

export type Finance = ReturnType<typeof usePersonalFinance>;
const formattedDate = (date: string) => date.split('-').reverse().join('/');
const activityClock = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const errorMessage = (cause: unknown, fallback: string) => cause instanceof Error ? cause.message : fallback;
const actionLabels: Record<string, string> = {
  create: 'Criação', edit: 'Edição', status: 'Situação atualizada', trash: 'Enviado à lixeira', restore: 'Restaurado',
  payInvoice: 'Pagamento registrado', reconcile: 'Conciliação', saveRecurrence: 'Recorrência salva',
  archiveRecurrence: 'Recorrência pausada', generate: 'Lançamentos gerados',
  delete: 'Item excluído',
};
export function ActivityPanel({ uid, finance }: { uid: string; finance: Finance }) {
  const [restoring, setRestoring] = useState('');
  const [history, setHistory] = useState<{ events: AuditEvent[]; failed: boolean } | null>(null);

  useEffect(() => {
    const recent = query(collection(db, 'personalFinance', uid, 'audit'), orderBy('at', 'desc'), limit(150));
    return onSnapshot(recent, snapshot => {
      const events = snapshot.docs.map(document => ({ ...document.data(), id: document.id } as AuditEvent));
      setHistory({ events, failed: false });
    }, () => setHistory({ events: [], failed: true }));
  }, [uid]);

  async function restore(id: string) {
    setRestoring(id);
    try { await finance.restoreEntry(id); toast.success('Lançamento restaurado'); }
    catch (cause) { toast.error(errorMessage(cause, 'Não foi possível restaurar o lançamento.')); }
    finally { setRestoring(''); }
  }
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Lixeira" description="Restaure lançamentos que foram removidos do extrato.">
        {!finance.trash.length ? <Empty>Lixeira vazia.</Empty> : (
          <ul className="divide-y divide-text-muted/15">
            {finance.trash.map(entry => (
              <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0">
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-semibold text-text-main">{entry.description}</p>
                  <p className="text-xs text-text-muted">{formattedDate(entry.date)} · {money(entry.amountCents)}</p>
                </div>
                <Button variant="secondary" size="sm" className="gap-2" disabled={!!restoring} onClick={() => void restore(entry.id)}><ArchiveRestore size={15} /> Restaurar</Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Panel title="Histórico de alterações">
        {!history ? <p role="status" className="text-sm text-text-muted">Carregando histórico…</p> : history.failed ? (
          <p role="alert" className="text-sm text-accent-error">Não foi possível carregar o histórico.</p>
        ) : !history.events.length ? <Empty>Nenhuma atividade registrada.</Empty> : (
          <ul className="max-h-[420px] divide-y divide-text-muted/15 overflow-auto pr-2">
            {history.events.map(event => {
              const time = new Date(event.at);
              return (
                <li key={event.id} className="py-3 first:pt-0">
                  <p className="text-sm font-semibold text-text-main">{actionLabels[event.action] ?? event.action}</p>
                  <p className="break-words text-xs text-text-muted">{event.label}{Number.isFinite(time.getTime()) ? ` · ${activityClock.format(time)}` : ''}</p>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
