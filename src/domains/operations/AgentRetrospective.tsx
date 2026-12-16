import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@auth';
import { HubSelect } from '@/shared/components/HubSelect';
import { expired, memoryId, type Memory } from '@/shared/memory/library';
import { useMemoryLibrary } from '@/shared/memory/useMemoryLibrary';
import type { Agent, Execution, Overview } from '@/shared/operations/contracts';
import { formatDate, statusLabels } from './operationsMeta';
import { Field } from './components/OperationsElements';
import type { Plan } from './teamPlan';

const verdicts: Record<string, string> = {
  execution_authorized: 'Autorizado',
  execution_approve: 'Aprovado',
  execution_reject: 'Recusado',
  execution_cancel: 'Cancelado',
  execution_retry: 'Nova tentativa',
};
export const kindNames = { coding: 'Programação', general: 'Geral', content: 'Conteúdo' };
function MemorySky({ records, agent }: { records: Memory[]; agent: Agent }) {
  const [selected, select] = useState('');
  const memory = records.find((m) => m.id === selected) ?? records[0];
  if (!memory)
    return (
      <p className="ops-note">
        Vincule uma memória aprovada e vigente a {agent.name} no{' '}
        <Link to="/wiki?view=memory" className="ops-text-button">
          Segundo Cérebro
        </Link>
        .
      </p>
    );
  const near = records
    .filter((r) => r !== memory)
    .map((r) => ({
      record: r,
      linked: r.links.includes(memoryId(memory.id)) || memory.links.includes(memoryId(r.id)),
    }))
    .sort((a, b) => Number(b.linked) - Number(a.linked))
    .slice(0, 10);
  const points = near.map((node, i) => {
    const angle = (i * 2 * Math.PI) / near.length - Math.PI / 2;
    return { ...node, x: 50 + 39 * Math.cos(angle), y: 50 + 39 * Math.sin(angle) };
  });
  return (
    <div className="grid items-center gap-4 md:grid-cols-2">
      <div className="relative mx-auto aspect-square w-full max-w-72 rounded-full bg-primary-400/5">
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full text-primary-400" aria-hidden="true">
          <circle cx="50" cy="50" r="39" fill="none" stroke="currentColor" strokeWidth=".35" opacity=".3" />
          {points.map((p) => (
            <line
              key={p.record.id}
              x1="50"
              y1="50"
              x2={p.x}
              y2={p.y}
              stroke="currentColor"
              strokeDasharray={p.linked ? undefined : '1 2'}
              opacity={p.linked ? 1 : 0.4}
              strokeWidth=".5"
            />
          ))}
        </svg>
        <span className="absolute left-1/2 top-1/2 max-w-[45%] -translate-x-1/2 -translate-y-1/2 truncate rounded-xl bg-primary-500/15 p-2 text-xs font-semibold">
          {memory.title}
        </span>
        {points.map(({ x, y, linked, record }) => (
          <button
            key={record.id}
            title={record.title}
            aria-label={'Explorar ' + record.title}
            className="absolute grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full focus-visible:ring-2"
            style={{ left: x + '%', top: y + '%' }}
            onClick={() => select(record.id)}
          >
            <span
              className={
                'rounded-full border border-primary-400 ' +
                (linked ? 'size-4 bg-primary-400' : 'size-3 bg-surface-bg')
              }
            />
          </button>
        ))}
      </div>
      <div className="min-w-0 space-y-2 break-words">
        <Field label="Memória em foco">
          <HubSelect value={memory.id} onChange={(e) => select(e.target.value)}>
            {records.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </HubSelect>
        </Field>
        <p className="ops-note">
          {memory.category} · {memory.type} · {formatDate(memory.updatedAt)}
        </p>
        <p className="max-h-36 overflow-auto text-sm">{memory.body}</p>
        <Link className="ops-text-button" to={'/wiki?view=memory&id=' + memory.id}>
          Ver fonte e versões →
        </Link>
        <p className="ops-note">
          Até dez vizinhas. Linha contínua indica vínculo no Studio. Pontilhada indica apenas o mesmo agente.
        </p>
      </div>
    </div>
  );
}

function Completion({ jobs }: { jobs: Execution[] }) {
  return (
    <div className="space-y-3">
      <h3>Evolução por tipo de entrega</h3>
      <p className="ops-note">
        Conclusões entre as últimas dez execuções encerradas de cada tipo. A comparação usa as dez anteriores
        quando disponíveis.
      </p>
      {Object.entries(kindNames).map(([key, label]) => {
        const rows = jobs
          .filter((j) => j.kind === key && (j.status === 'completed' || j.status === 'failed'))
          .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        if (!rows.length) return null;
        const recent = rows.slice(0, 10),
          prior = rows.slice(10, 20);
        const done = (group: Execution[]) => group.filter((j) => j.status === 'completed').length;
        return (
          <div className="text-sm" key={key}>
            <strong>
              {label} · {done(recent)}/{recent.length}
            </strong>
            {prior.length > 0 && (
              <span className="text-text-muted">
                {' '}
                · Anterior {done(prior)}/{prior.length}
              </span>
            )}
            <div className="mt-2 flex gap-1">
              {recent.reverse().map((j) => (
                <Link
                  key={j.id}
                  title={j.title + ' · ' + statusLabels[j.status]}
                  aria-label={j.title + ' · ' + statusLabels[j.status]}
                  to={'/operations?executionId=' + j.id}
                  className={
                    'flex h-7 flex-1 items-center justify-center rounded-md ' +
                    (j.status === 'completed'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-rose-500/15 text-rose-400')
                  }
                >
                  {j.status === 'completed' ? '✓' : '×'}
                </Link>
              ))}
            </div>
          </div>
        );
      })}
      {!jobs.some((j) => j.status === 'completed' || j.status === 'failed') && (
        <p className="ops-note">Aguardando entregas encerradas.</p>
      )}
    </div>
  );
}

export function AgentRetrospective({
  agent,
  data,
  orgId,
  plan,
}: {
  agent: Agent;
  data: Overview;
  orgId: string;
  plan: Plan;
}) {
  const { user } = useAuth();
  const { records } = useMemoryLibrary({ orgId, userId: user?.uid || '' });
  const [filter, set] = useState('');
  const jobs = data.executions.filter((j) => j.agentId === agent.id);
  const notes = (records ?? [])
    .filter((r) => r.agents.includes(agent.id) && r.state === 'Aprovada' && !expired(r))
    .sort((a, b) => b.updatedAt - a.updatedAt);
  const feedback = plan.members.find((m) => m.id === agent.id)?.feedback;
  const log = [
    ...jobs.map((j) => {
      const score = feedback?.find((f) => f.jobId === j.id)?.score;
      return {
        at: j.updatedAtMs,
        type: j.status === 'failed' ? 'Falhas' : 'Execuções',
        title: j.title,
        detail: [statusLabels[j.status], j.errorCode, score && 'Avaliação ' + score + '/5']
          .filter(Boolean)
          .join(' · '),
        url: '/operations?executionId=' + j.id,
      };
    }),
    ...(data.events ?? []).flatMap((e) => {
      const job = jobs.find((j) => j.id === e.entityId);
      return job && Object.hasOwn(verdicts, e.action)
        ? [
            {
              at: e.atMs,
              type: 'Decisões',
              title: job.title,
              detail: verdicts[e.action],
              url: '/operations?executionId=' + job.id,
            },
          ]
        : [];
    }),
    ...notes.map((r) => ({
      at: r.updatedAt,
      type: r.category === 'Erro e aprendizado' ? 'Aprendizados' : 'Memórias',
      title: r.title,
      detail: r.type + ' · ' + r.category,
      url: '/wiki?view=memory&id=' + r.id,
    })),
  ]
    .sort((a, b) => b.at - a.at)
    .filter((e) => !filter || e.type === filter);
  return (
    <div className="space-y-5">
      <h3>Constelação de {agent.name}</h3>
      {records ? (
        <MemorySky records={notes} agent={agent} />
      ) : (
        <p className="ops-note">Memórias locais indisponíveis.</p>
      )}
      <Completion jobs={jobs} />
      <Field label="Diário do agente">
        <HubSelect value={filter} onChange={(e) => set(e.target.value)}>
          <option value="">Todas as atividades</option>
          {['Execuções', 'Falhas', 'Decisões', 'Aprendizados', 'Memórias'].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </HubSelect>
      </Field>
      <p className="ops-note">
        Últimos 50 pedidos e 30 eventos da organização, com avaliações e memórias aprovadas deste navegador. As
        decisões incluem revisões humanas.
      </p>
      <ul className="ops-recent-list">
        {log.map((e, i) => (
          <li key={i}>
            <Link className="ops-text-button" to={e.url}>
              {e.title}
              <small>{e.detail}</small>
            </Link>
            <small>{formatDate(e.at)}</small>
          </li>
        ))}
      </ul>
      {!log.length && <p className="ops-note">Sem registros neste recorte.</p>}
    </div>
  );
}
