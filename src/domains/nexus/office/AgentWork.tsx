import { ClipboardList, BadgeCheck, PackageCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useProductContext } from '@/shared/context26';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import type { OfficeAgent } from './officeModel';
import type { OfficeRuntimeEvent } from './useOfficeRuntime';

function local(path?: string) {
  return path && /^\/(?!\/)[a-z]/i.test(path) && !path.includes('\\') ? path : undefined;
}
export function AgentWork({
  agent,
  events,
  fresh,
}: {
  agent: OfficeAgent;
  events: OfficeRuntimeEvent[];
  fresh: boolean;
}) {
  const {agentDetails,inspect}=useProductContext();
  const masked = useHubPrivacy();
  if (masked) return <p>Atividade protegida · ****</p>;
  const task = local(agent.taskPath);
  const artifact = local(agent.artifactPath);
  const rows = events.filter((e) => e.agentId === agent.id).sort((a, b) => b.occurredAt - a.occurredAt);
  const decision = agent.status === 'review' || agent.status === 'blocked';
  return (
    <>
      {agentDetails && fresh && <button type="button" className="office-chat-button" onClick={()=>inspect('agent',agent.id)}>Resumo do agente</button>}
      {(task || artifact || decision) && (
        <div className="office-task-card">
          <span>{fresh ? 'TRABALHO DO AGENTE' : 'ÚLTIMO REGISTRO · SEM SINAL'}</span>
          {task && (
            <Link className="office-chat-button" to={task}>
              <ClipboardList size={15} />
              Abrir tarefa
            </Link>
          )}
          {decision && (
            <strong className="inline-flex gap-2 text-amber-400">
              <BadgeCheck size={16} />
              {agent.status === 'review' ? 'Aguardando revisão' : 'Tarefa bloqueada'}
            </strong>
          )}
          {artifact && (
            <Link className="office-chat-button" to={artifact}>
              <PackageCheck size={15} />
              Ver entrega
            </Link>
          )}
        </div>
      )}
      <details className="office-task-card">
        <summary className="cursor-pointer">Histórico de {agent.name}</summary>
        {!rows.length && <p>Nenhuma mudança registrada neste período.</p>}
        <ol className="space-y-3">
          {rows.map((e) => (
            <li key={e.id} className="border-l-2 border-primary-400/40 pl-3">
              <time className="text-xs text-text-muted">
                {new Date(e.occurredAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
              </time>
              <strong className="block break-words">{e.title}</strong>
              {e.detail && <p>{e.detail}</p>}
            </li>
          ))}
        </ol>
      </details>
    </>
  );
}
