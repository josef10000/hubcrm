import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { recoveryRequest } from '@/shared/growth/recoveryClient';
import { recoveryKinds, recoveryDays, type BinPage } from '@/shared/recovery15';

const button =
  'rounded-lg px-3 py-2 hover:bg-white/5 text-primary-400 disabled:opacity-50 aria-pressed:bg-primary-500/15';
const date = (at: number) =>
  new Date(at).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'short',
    timeStyle: 'short',
  });
const actions = { move: 'Enviado à lixeira', restore: 'Recuperado', expire: 'Prazo encerrado' };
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
              Minha aparência
            </button>
          </div>
        )}
      </header>
      <Page key={JSON.stringify([orgId, uid, scope])} orgId={orgId} uid={uid} scope={scope} />
    </section>
  );
}
function Page({ orgId, uid, scope }: { orgId: string; uid: string; scope: 'appearance' | 'org' }) {
  const [pages, setPages] = useState<string[]>(['']);
  const [term, setTerm] = useState('');
  const [check, confirm] = useState('');
  const [message, feedback] = useState('');
  const [busy, setBusy] = useState(false);
  const client = useQueryClient();
  const after = pages[pages.length - 1];
  const request = <T,>(data: Record<string, unknown>) => recoveryRequest<T>(orgId, scope, data);
  const report = useQuery({
    queryKey: ['recovery15', orgId, uid, scope, after],
    queryFn: () => request<BinPage>({ action: 'list', after }),
    retry: 1,
    gcTime: 0,
  });
  const data = report.data;
  async function change(action: 'restore' | 'policy', key?: string, days?: number) {
    if (busy) return;
    setBusy(true);
    try {
      await request({ action, key, days });
      confirm('');
      setPages(['']);
      feedback(
        action === 'restore'
          ? 'Registro recuperado no local de origem.'
          : 'Novo prazo aplicado às próximas exclusões.',
      );
      await client.invalidateQueries({ predicate: (q) => q.queryKey.includes(orgId) });
    } catch (error) {
      feedback(error instanceof Error ? error.message : 'Falha na operação. Tente novamente.');
    } finally {
      setBusy(false);
    }
  }
  if (report.isPending) return <p role="status">Consultando a lixeira…</p>;
  if (report.isError || !data?.items)
    return (
      <button className={button} onClick={() => void report.refetch()}>
        Não foi possível carregar. Tentar novamente
      </button>
    );
  const visible = data.items.filter((r) =>
    (r.name + ' ' + recoveryKinds[r.kind]).toLowerCase().includes(term.trim().toLowerCase()),
  );
  return (
    <>
      <p className="text-text-muted">
        {scope === 'org'
          ? 'Produtos, clientes e projetos, funis, canvas, documentos, lançamentos da empresa, simulações, objetivos e automações pausadas.'
          : 'Perfis de aparência salvos na nuvem pela sua conta.'}{' '}
        Horário de Brasília. A restauração preserva o identificador e não sobrescreve registros.
      </p>
      <details>
        <summary className="cursor-pointer">Prazo para recuperar · {data.days} dias</summary>
        <p className="mt-2">
          A alteração só vale para próximas exclusões. Após o prazo, a recuperação fica bloqueada e a limpeza
          ocorre ao consultar a lixeira.
        </p>
        {recoveryDays.map((n) => (
          <button
            key={n}
            className={button}
            aria-pressed={n === data.days}
            disabled={busy || n === data.days}
            onClick={() => void change('policy', undefined, n)}
          >
            {n} dias
          </button>
        ))}
      </details>
      <input
        className="w-full rounded-xl p-3"
        placeholder="Filtrar esta página por nome ou tipo"
        aria-label="Filtrar esta página"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
      />
      <p role="status">{message}</p>
      {!visible.length && (
        <p className="py-4 text-text-muted">
          {term ? 'Nenhum resultado nesta página.' : 'Nenhum registro recuperável nesta página.'}
        </p>
      )}
      <ul className="divide-y divide-current/10">
        {visible.map((r) => (
          <li key={r.key} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="text-xs text-primary-400">{recoveryKinds[r.kind]}</p>
              <strong className="break-all">{r.name}</strong>
              <p className="text-xs text-text-muted">
                Removido em {date(r.at)} · até {date(r.until)}
              </p>
            </div>
            {check !== r.key ? (
              <button className={button} disabled={busy} onClick={() => confirm(r.key)}>
                Restaurar
              </button>
            ) : (
              <div className="basis-full">
                <p>
                  {r.kind === 'transactions'
                    ? 'A recuperação altera o saldo e os relatórios. Confira o extrato antes de confirmar.'
                    : r.kind === 'clients'
                      ? 'O cadastro será recuperado sem recriar serviços externos removidos.'
                      : r.kind === 'offers'
                        ? 'O produto voltará com a situação anterior, inclusive se estava ativo.'
                        : 'Deseja devolver este registro ao local original?'}
                </p>
                <button className={button} disabled={busy} onClick={() => void change('restore', r.key)}>
                  Confirmar recuperação
                </button>
                <button className={button} disabled={busy} onClick={() => confirm('')}>
                  Cancelar
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {pages.length > 1 && (
        <button className={button} disabled={busy} onClick={() => setPages((p) => p.slice(0, -1))}>
          Anterior
        </button>
      )}
      {data.more && (
        <button className={button} disabled={busy} onClick={() => setPages((p) => [...p, data.after])}>
          Próxima página
        </button>
      )}
      <details>
        <summary className="cursor-pointer">Histórico recente</summary>
        {!data.history.length && <p>Sem movimentações.</p>}
        {data.history.map((h, i) => (
          <p key={i} className="mt-2 text-text-muted">
            {date(h.at)} · {recoveryKinds[h.kind]} · {actions[h.action]} · {h.actor === uid ? 'Você' : h.actor}{' '}
            · {h.key.slice(-6)}
          </p>
        ))}
      </details>
    </>
  );
}
