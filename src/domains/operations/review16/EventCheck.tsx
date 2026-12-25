import { useState } from 'react';
import { Activity, RefreshCw, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { authFetch } from '@/lib/authFetch';
import { Button } from '@shared/design-system';
import { streams, type EventStatus } from '@/shared/operations/eventCatalog';
import { Modal } from '../components/OperationsElements';

export function EventCheck({ orgId }: { orgId: string }) {
  const [report, setReport] = useState<EventStatus>();
  const [busy, setBusy] = useState(false);
  const [confirm, ask] = useState(false);
  const [note, setNote] = useState('');
  async function check(retry = false) {
    if (busy) return;
    ask(false);
    setBusy(true);
    setNote('');
    try {
      const params = new URLSearchParams({
        action: 'operations',
        op: retry ? 'events-retry' : 'events-status',
        orgId,
      });
      const response = await authFetch(
        '/api/system_handler?' + params,
        retry ? { method: 'POST', body: JSON.stringify({ orgId }) } : {},
      );
      if (!response.ok) throw Error();
      const result = await response.json();
      if (!['disabled', 'ready', 'offline'].includes(result.state)) throw Error();
      setReport(result);
      if (retry && result.state === 'ready')
        setNote('Reprocessamento solicitado. Consulte novamente após o próximo ciclo.');
    } catch {
      setReport({ state: 'offline' });
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="hub-panel p-4">
      <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
        <Activity size={17} className="text-primary-400" />
        Hub Events e Hub Data{' '}
        <span className="ml-auto text-xs text-text-muted">
          {report?.state === 'ready'
            ? 'Conectado'
            : report?.state === 'disabled'
              ? 'Aguardando VPS'
              : report
                ? 'Indisponível'
                : 'Verificar'}
        </span>
      </summary>
      <div className="mt-4 space-y-4 text-sm">
        <p className="ops-note">
          Acompanhe a entrega de eventos ao PostgreSQL. Os pedidos e valores continuam nas fontes de venda.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" disabled={busy} onClick={() => void check()}>
            <RefreshCw size={15} />
            {busy ? 'Consultando…' : 'Verificar fila'}
          </Button>
          {report?.state === 'ready' && !!(report.failed || report.backlog) && (
            <Button size="sm" variant="outline" disabled={busy} onClick={() => ask(true)}>
              Reprocessar falhas
            </Button>
          )}
          <Link className="text-primary-400" to="/growth">
            Ver jornada ↗
          </Link>
        </div>
        <div role="status">
          {report?.state === 'disabled'
            ? 'A ponte ainda não foi configurada para esta organização. O rastreamento atual continua disponível.'
            : report?.state === 'offline'
              ? 'Sem resposta confirmada. Confira o gateway e as permissões.'
              : note}
        </div>
        {report?.state === 'ready' && (
          <>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['Entregues', report.done],
                ['Na fila', report.waiting],
                ['Quarentena', report.failed],
                ['Envio pendente', String(report.backlog) + (report.more ? '+' : '')],
              ].map(([label, n]) => (
                <div key={label}>
                  <dt className="text-xs text-text-muted">{label}</dt>
                  <dd className="text-2xl font-semibold tabular-nums">{n}</dd>
                </div>
              ))}
            </dl>
            <p className="ops-note">
              Última entrada ·{' '}
              {report.last ? new Date(report.last).toLocaleString('pt-BR') : 'Sem eventos recebidos'}
            </p>
          </>
        )}
        <div className="flex items-center gap-2 text-xs text-text-muted">
          <ShieldCheck size={15} />
          Contrato v1 · retenção de 90 dias · identificadores pseudonimizados
        </div>
        {Object.entries(streams).map(([key, types], i) => (
          <details key={key}>
            <summary className="cursor-pointer">
              {['Jornada', 'Pagamentos', 'Operação'][i]} · {types.length} tipos previstos
            </summary>
            {types.map((t) => (
              <div
                key={t}
                className="flex flex-wrap justify-between gap-2 border-b border-current/10 py-2 text-xs"
              >
                <code>{t}</code>
                <span>{report?.groups?.find((g) => g.type === t)?.count ?? 'Sem leitura'}</span>
              </div>
            ))}
          </details>
        ))}
      </div>
      {confirm && (
        <Modal title="Reprocessar eventos" onClose={() => ask(false)}>
          <p>
            Recolocar eventos em quarentena na fila e tentar até dez envios pendentes? Esta ação não repete
            cobranças nem publicações.
          </p>
          <Button onClick={() => void check(true)}>Confirmar reprocessamento</Button>
        </Modal>
      )}
    </details>
  );
}
