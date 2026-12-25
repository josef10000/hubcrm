import type { Execution, ExecutionInput, Overview } from '@/shared/operations/contracts';
import { simulateRequest } from './requestSimulation';

export function routes(data: Overview, kind: ExecutionInput['kind'], now: number) {
  return data.agents
    .flatMap((agent) => {
      if (!agent.enabled || !agent.model || (agent.provider === 'opencode-go' && kind !== 'coding')) return [];
      const connection = data.connections.find((c) => c.id === agent.provider);
      if (!connection || connection.status === 'error') return [];
      const preview = simulateRequest(data, agent, kind, now);
      if (preview.blockers.length) return [];
      return [{ agent, preview }];
    })
    .sort(
      (a, b) =>
        Number(b.agent.provider === 'opencode-go') - Number(a.agent.provider === 'opencode-go') ||
        a.preview.reserve - b.preview.reserve ||
        a.agent.id.localeCompare(b.agent.id),
    );
}

export const dimensions = {
  id: 'Pedido individual',
  agentId: 'Agente',
  runModel: 'Modelo',
  runProvider: 'Provedor',
  source: 'Canal',
  kind: 'Tipo de tarefa',
  parentExecutionId: 'Pedido principal',
} as const;
export type Dimension = keyof typeof dimensions;
export function costGroups(executions: Execution[], dimension: Dimension, history = executions) {
  const byId = new Map(history.map((row) => [row.id, row]));
  function root(task: Execution) {
    const seen = new Set<string>();
    let current = task;
    while (current.parentExecutionId) {
      if (seen.has(current.id)) return task.id;
      seen.add(current.id);
      const parent = byId.get(current.parentExecutionId);
      if (!parent) return current.parentExecutionId;
      current = parent;
    }
    return current.id;
  }
  const groups = new Map<
    string,
    {
      confirmed: number;
      count: number;
      cost: number;
      estimated: number;
      pending: number;
      tokens: number;
      measured: number;
      latency: number;
      timed: number;
      failed: number;
      completed: number;
      retries: number;
    }
  >();
  for (const task of executions) {
    const key = dimension === 'parentExecutionId' ? root(task) : task[dimension] || '';
    const row = groups.get(key) ?? {
      confirmed: 0,
      count: 0,
      cost: 0,
      estimated: 0,
      pending: 0,
      tokens: 0,
      measured: 0,
      latency: 0,
      timed: 0,
      failed: 0,
      completed: 0,
      retries: 0,
    };
    row.count++;
    if (task.status === 'completed') row.completed++;
    row.retries += Math.max(0, task.attempt - 1);
    if (task.actualCostCents === undefined) row.pending++;
    else if (task.costEstimated) row.estimated += task.actualCostCents;
    else {
      row.cost += task.actualCostCents;
      row.confirmed++;
    }
    if (task.inputTokens !== undefined && task.outputTokens !== undefined) {
      row.tokens += task.inputTokens + task.outputTokens;
      row.measured++;
    }
    if (
      task.startedAtMs !== undefined &&
      task.finishedAtMs !== undefined &&
      task.finishedAtMs >= task.startedAtMs
    ) {
      row.latency += task.finishedAtMs - task.startedAtMs;
      row.timed++;
    }
    if (task.status === 'failed') row.failed++;
    groups.set(key, row);
  }
  return [...groups].sort(([, a], [, b]) => b.cost + b.estimated - a.cost - a.estimated);
}

// A management estimate only. Never book the allocation in the usage ledger.
// Distribute by measured monthly spend, leaving unmatched legacy costs unassigned.
export function allocation(data: Overview, fixed: number) {
  const spent = data.usage.monthlySpentCents;
  const entries = Object.entries(data.usage.agents ?? {})
    .filter(([key, value]) => key.startsWith('agent_') && value.spentCents > 0)
    .sort(([a], [b]) => a.localeCompare(b));
  if (!spent || !fixed || entries.reduce((sum, [, value]) => sum + value.spentCents, 0) > spent)
    return { shares: [], unassigned: fixed };
  let basis = 0,
    applied = 0;
  const shares = entries.map(([key, balance]) => {
    basis += balance.spentCents;
    const cumulative = Math.round(fixed * (basis / spent));
    const share = cumulative - applied;
    applied = cumulative;
    return { id: key.slice(6), share, usage: balance.spentCents, estimated: balance.estimatedCents };
  });
  return { shares, unassigned: fixed - applied };
}
