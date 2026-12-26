import { Recovery21, Impact21 } from './Recovery21';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { ShieldCheck, ShieldAlert, RefreshCw } from 'lucide-react';
import { Button } from '@shared/design-system';
import { authFetch } from '@/lib/authFetch';
import type { Overview } from '@/shared/operations/contracts';
import { channelNames } from '@/shared/growth/contracts';
import {
  failureLimit,
  held,
  type ShieldAction,
  type SafetyList,
  type AccountSafety,
} from '@/shared/operations/shield';
import { Modal } from '../components/OperationsElements';
import { formatDate } from '../operationsMeta';

const labels = {
  pause: 'Suspender publicações',
  investigate: 'Iniciar investigação',
  restore: 'Liberar publicações',
};
type Change = { account: AccountSafety; action: ShieldAction };
type Props = {
  runtime: Overview['runtime'];
  orgId: string;
  events: NonNullable<Overview['events']>;
  expires?: number;
  stale: boolean;
};
export function Shield({ orgId, runtime, events, expires, stale }: Props) {
  const [open, expand] = useState(false);
  const [change, ask] = useState<Change>();
  const [search, filter] = useState('');
  const [only, focus] = useState(false);
  const history = events.filter((e) => e.action.startsWith('shield_'));
  async function call(input?: Change, signal?: AbortSignal) {
    const response = await authFetch('/api/system_handler?action=operations&op=shield', {
      method: 'POST',
      signal,
      body: JSON.stringify({
        orgId,
        input: input && {
          id: input.account.id,
          revision: input.account.guard.revision,
          action: input.action,
          confirmed: true,
        },
      }),
    });
    const data = await response.json();
    if (!response.ok) throw Error(data?.error || 'Não foi possível consultar a proteção.');
    return data;
  }
  const list = useQuery<SafetyList>({
    queryKey: ['shield', orgId],
    queryFn: async ({ signal }) => {
      const result = await call(undefined, signal);
      if (!Array.isArray(result?.accounts)) throw Error('Aguardando o serviço de contas.');
      return result;
    },
    enabled: open,
    staleTime: 30000,
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: (input: Change) => call(input),
    onSettled: async () => {
      ask(undefined);
      await list.refetch();
    },
  });
  const accounts = list.data?.accounts || [];
  const paused = accounts.filter((a) => held(a.guard)).length;
  const rows = accounts
    .filter(
      (a) =>
        (!only || held(a.guard)) &&
        (a.name + ' ' + a.channel).toLowerCase().includes(search.toLowerCase().trim()),
    )
    .sort((a, b) => Number(held(b.guard)) - Number(held(a.guard)) || b.guard.failures - a.guard.failures);
  const locked = stale || list.isFetching || list.isError || mutation.isPending;
  return (
    <section className="ops-divider space-y-3" aria-label="Hub Shield">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2">
          <ShieldCheck size={18} className="text-primary-400" />
          Hub Shield
        </h3>
        <Button type="button" variant="secondary" size="sm" aria-expanded={open} onClick={() => expand(!open)}>
          {open ? 'Recolher' : 'Revisar publicações'}
        </Button>
      </div>
      <p className="ops-note">
        Sentinel · Após {failureLimit} falhas consecutivas confirmadas, o Hub suspende os envios da conexão
        afetada. As demais continuam operando.
      </p>
      <div className="flex flex-wrap gap-4 text-sm text-primary-400">
        <Link to="/monitoring">Disponibilidade e incidentes dos sites ↗</Link>
        <Link to="/business?tab=ativos">Inventário de ativos ↗</Link>
        <Link to="/operations?tab=secrets">
          Hub Secrets{expires ? ' · ' + expires + ' vencendo em 30 dias' : ''} ↗
        </Link>
        <Link to="/recovery">Recuperação ↗</Link>
        <Link to="/growth?view=connections">Contas de publicação ↗</Link>
      </div>
      <Recovery21 orgId={orgId} runtime={runtime} expires={expires} />
      {history.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm">
            Incidentes nos eventos recentes · {history.length}
          </summary>
          {history.map((event) => (
            <p className="ops-note" key={event.id}>
              {formatDate(event.atMs)} ·{' '}
              {event.action === 'shield_normal'
                ? 'Liberada'
                : event.action === 'shield_review'
                  ? 'Em investigação'
                  : event.detail === 'manual'
                    ? 'Suspensa pelo gestor'
                    : 'Suspensa pelo Sentinel'}{' '}
              · {accounts.find((a) => a.id === event.entityId)?.name || event.entityId}
            </p>
          ))}
        </details>
      )}
      {open && (
        <div className="space-y-3 border-t border-current/10 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={list.isFetching}
              onClick={() => void list.refetch()}
            >
              <RefreshCw size={15} /> Atualizar
            </Button>
            {list.data && (
              <small className="text-text-muted">
                {paused} de {accounts.length} suspensas · {formatDate(list.dataUpdatedAt)}
                {list.data.partial ? ' · Primeiras 100 contas' : ''}
              </small>
            )}
          </div>
          {list.isLoading && <p role="status">Consultando contas…</p>}
          {list.isError && <p role="alert">Falha na consulta. Atualize para confirmar o estado atual.</p>}
          {mutation.isError && (
            <p role="alert">
              {mutation.error instanceof Error ? mutation.error.message : 'Alteração não confirmada.'}
            </p>
          )}
          {mutation.isSuccess && <p role="status">Alteração registrada na auditoria.</p>}
          {accounts.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="search"
                className="min-w-0 flex-auto rounded-xl border border-current/15 bg-transparent p-2 text-sm"
                value={search}
                aria-label="Buscar conta de publicação"
                placeholder="Buscar conta ou canal"
                onChange={(e) => filter(e.target.value)}
              />
              <label className="text-sm">
                <input type="checkbox" checked={only} onChange={(e) => focus(e.target.checked)} /> Somente
                suspensas
              </label>
            </div>
          )}
          {list.data && !rows.length && (
            <p className="ops-note">
              {accounts.length
                ? 'Nenhuma conta corresponde ao filtro.'
                : 'Cadastre uma conta em Growth para monitorar suas publicações.'}
            </p>
          )}
          <ul className="max-h-[46dvh] overflow-auto overscroll-contain divide-y divide-current/10">
            {rows.map((a) => {
              const action: ShieldAction =
                a.guard.phase === 'review' ? 'restore' : held(a.guard) ? 'investigate' : 'pause';
              const blocked = action === 'restore' && (!a.verified || !a.enabled);
              return (
                <li className="flex flex-wrap items-center justify-between gap-3 py-3" key={a.id}>
                  <div className="min-w-0 flex-1 basis-52 [overflow-wrap:anywhere]">
                    <strong className="flex items-center gap-2 text-sm">
                      {held(a.guard) && <ShieldAlert className="shrink-0 text-amber-400" size={15} />}
                      {a.name} · {channelNames[a.channel as keyof typeof channelNames] || a.channel}
                    </strong>
                    <p className="ops-note">
                      {held(a.guard)
                        ? (action === 'restore' ? 'Em investigação' : 'Suspensa') +
                          ' · ' +
                          (a.guard.reason === 'manual' ? 'Gestor' : 'Sentinel') +
                          ' · ' +
                          formatDate(a.guard.openedAt)
                        : (!a.enabled ? 'Desativada' : a.verified ? 'Verificada' : 'Sem verificação atual') +
                          ' · Falhas seguidas ' +
                          a.guard.failures +
                          '/' +
                          failureLimit}
                    </p>
                    <Impact21 account={a} orgId={orgId} />
                    {blocked && (
                      <p className="ops-note">
                        Para liberar, habilite e obtenha uma verificação válida do executor posterior à
                        suspensão.
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={locked || blocked}
                    onClick={() => ask({ account: a, action })}
                  >
                    {labels[action]}
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {change && (
        <Modal title={labels[change.action]} busy={mutation.isPending} onClose={() => ask(undefined)}>
          <p className="break-words">{change.account.name}</p>
          <p className="ops-note">
            {change.action === 'pause'
              ? 'Os agendamentos pendentes serão invalidados. Ações já iniciadas no provedor podem terminar. Outras conexões continuam funcionando.'
              : change.action === 'investigate'
                ? 'Confira o histórico de publicações e as permissões no provedor. A conta continuará suspensa durante a investigação.'
                : 'Confirme que revisou a causa e as permissões. Somente novos agendamentos serão liberados. Recrie os anteriores após conferir o canal.'}
          </p>
          <div className="ops-actions">
            <Button type="button" disabled={mutation.isPending} variant="ghost" onClick={() => ask(undefined)}>
              Cancelar
            </Button>
            <Button type="button" disabled={locked} onClick={() => mutation.mutate(change)}>
              Confirmar
            </Button>
          </div>
        </Modal>
      )}
    </section>
  );
}
