import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { growthRequest } from '@/shared/growth/growthApi';
import { isRequest, type Run } from '@/shared/automation';

export function autonomySample(runs: Run[]) {
  const recent = runs.filter(run => run.flow && run.flow.trigger !== 'manual' && ['completed', 'failed', 'cancelled'].includes(run.status));
  const completed = recent.filter(run => run.status === 'completed');
  const withoutApproval = completed.filter(run => !run.flow?.steps?.some(step => step.kind === 'approval' || isRequest(step.kind)));
  return { total: recent.length, completed: completed.length, withoutApproval: withoutApproval.length, share: recent.length ? withoutApproval.length / recent.length : null };
}

export function OperationalIndependence({ orgId, masked }: { orgId: string; masked: boolean }) {
  const query = useQuery({
    queryKey: ['automations', orgId, 'autonomy'],
    queryFn: ({ signal }) => growthRequest<{ runs: Run[] }>(orgId, 'automation', { action: 'list' }, undefined, signal),
    enabled: !!orgId && !masked,
    staleTime: 60_000,
    retry: 1,
  });
  if (masked) return null;
  const sample = Array.isArray(query.data?.runs) ? autonomySample(query.data.runs) : null;
  return <section className="mt-5 border-t border-text-muted/15 pt-5" aria-label="Autonomia observada das automações">
    <h2 className="text-lg font-semibold">Autonomia observada</h2>
    <p className="mt-1 text-sm text-text-muted">Execuções automáticas concluídas sem uma etapa de aprovação entre as execuções automáticas encerradas na amostra carregada.</p>
    {query.isPending && <p role="status" className="mt-3 text-sm">Consultando execuções…</p>}
    {(query.isError || (query.data && !sample)) && <p role="alert" className="mt-3 text-sm">Não foi possível consultar as execuções. <button className="text-primary-400 underline" onClick={() => void query.refetch()}>Tentar novamente</button></p>}
    {sample && <div className="mt-4 flex flex-wrap items-end gap-5">
      <strong className="text-4xl tabular-nums">{sample.share === null ? '—' : (sample.share * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%'}</strong>
      <p className="text-sm text-text-muted">{sample.share === null ? 'Ainda não há execuções encerradas para calcular.' : `${sample.withoutApproval} de ${sample.total} execuções da amostra`}</p>
    </div>}
    <p className="mt-3 text-xs text-text-muted">A consulta inclui até 50 execuções recentes e pode conter outras pendentes com falha. Execuções manuais não entram no cálculo. A classificação depende das etapas registradas no fluxo e não confirma ausência de intervenção fora do Hub.</p>
    <Link className="mt-3 inline-block text-sm text-primary-400" to="/business?tab=automacoes">Ver histórico das automações →</Link>
  </section>;
}
