import { Link } from 'react-router-dom';
import type { Overview } from '@/shared/operations/contracts';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { formatDate, formatMoney, statusLabels } from '../operationsMeta';
import { Field } from './OperationsElements';

// Hermes reads this field on every claim. Keep existing instructions untouched
// until the owner explicitly saves context for this agent.
const heading = '## Memória persistente do agente (Hub Central)';
export function splitContext(instructions: string) {
  const offset = instructions.indexOf(heading);
  return offset < 0 ? { instructions, memory: '' } : {
    instructions: instructions.slice(0, offset).trimEnd(),
    memory: instructions.slice(offset + heading.length).trim(),
  };
}

export function joinContext(instructions: string, memory: string) {
  if (!memory.trim()) return instructions;
  return [instructions.trim(), heading, memory.trim()].filter(Boolean).join('\n\n');
}

const decisions: Record<string, string> = {
  execution_authorized: 'Autorizado',
  execution_approve: 'Aprovado',
  execution_reject: 'Recusado',
  execution_cancel: 'Cancelado',
  execution_retry: 'Nova tentativa',
};

export default function AgentJournal({ data, agentId, memory, onChange }: {
  data: Overview;
  agentId: string;
  memory: string;
  onChange: (value: string) => void;
}) {
  const masked = useHubPrivacy();
  const tasks = data.executions.filter(item => item.agentId === agentId);
  const activity = tasks.filter(item => new Date(item.updatedAtMs).toISOString().slice(0,10) === data.usage.day);
  const recent = (data.events ?? []).filter(event =>
    Object.hasOwn(decisions, event.action) && tasks.some(item => item.id === event.entityId));
  if (masked) return <p className="ops-note">Memória e histórico ocultos no modo privacidade.</p>;
  return <>
    <Field label="Memória persistente" hint="O que você salvar aqui acompanhará os próximos pedidos deste agente no Hermes. Use fatos e preferências sem credenciais. Apague o texto e salve para remover.">
      <textarea rows={4} maxLength={12000} aria-label="Memória persistente" value={memory} onChange={event => onChange(event.target.value)}
        placeholder="Preferências de linguagem, decisões vigentes e contexto dos produtos."/>
    </Field>
    <details>
      <summary className="cursor-pointer text-sm font-semibold">Resumo diário e decisões · {data.usage.day} UTC</summary>
      <p className="ops-note">Última atualização no dia entre os 50 pedidos recentes da organização. As decisões vêm dos 30 últimos eventos.</p>
      <ul className="ops-recent-list">
        {activity.map(task => <li key={task.id}><div>
          <Link className="ops-text-button" to={'/operations?executionId=' + encodeURIComponent(task.id)}>{task.title}</Link>
          <small>{statusLabels[task.status]} · {task.actualCostCents === undefined ? 'Custo não informado' : (task.costEstimated ? 'Estimativa de ' : '') + formatMoney(task.actualCostCents)}</small>
        </div></li>)}
      </ul>
      {!activity.length && <p className="ops-note">Sem atualizações no dia entre os pedidos carregados.</p>}
      <h4 className="mt-4">Decisões recentes</h4>
      <ul className="ops-recent-list">{recent.map(event => {
        const task = tasks.find(item => item.id === event.entityId)!;
        const line = [formatDate(event.atMs), decisions[event.action], task.title].join(' · ');
        return <li key={event.id}><div><strong>{line}</strong>
          <button type="button" className="ops-text-button" disabled={memory.includes(line) || memory.length + line.length + 1 > 12000}
            onClick={() => onChange([memory, line].filter(Boolean).join('\n'))}>
            {memory.includes(line) ? 'Na memória' : 'Adicionar ao rascunho da memória'}
          </button></div></li>;
      })}</ul>
      {!recent.length && <p className="ops-note">Sem decisões vinculadas a estes pedidos.</p>}
    </details>
  </>;
}
