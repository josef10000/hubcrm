import { reservation } from '@/shared/operations/agentBudget';
import { allowsTool, insideWindow, needsAuthorization, pilotFor } from '@/shared/operations/pilot';
import type { Agent, ExecutionInput, Overview } from '@/shared/operations/contracts';
import { gatewayIsFresh } from './operationsSync';

export function simulateRequest(data: Overview, agent: Agent, kind: ExecutionInput['kind'], now: number) {
  const pilot = pilotFor(agent);
  const budget = reservation(data.policy, data.usage, pilot, agent.id);
  const provider = data.connections.find((item) => item.id === agent.provider);
  const blockers: string[] = [];
  if (!agent.enabled || !pilot.level) blockers.push('Agente desativado ou em modo observador.');
  if (data.policy.paused) blockers.push('Operação pausada.');
  if (!insideWindow(pilot, now)) blockers.push('Fora do turno do agente.');
  if (!agent.model?.trim()) blockers.push('Falta definir o modelo do agente.');
  if (agent.provider === 'opencode-go' && kind !== 'coding')
    blockers.push('Este tipo de pedido exige provedor auxiliar.');
  if (!provider?.enabled || !provider.credentialConfigured)
    blockers.push('Provedor desativado ou sem credencial.');
  else if (provider.status === 'error') blockers.push('O provedor informou erro.');
  if (!data.server.encryptionReady || !data.server.allowedHostsConfigured)
    blockers.push('Configure a proteção de credenciais e os destinos permitidos.');
  if (!gatewayIsFresh(data.runtime, now) || data.runtime?.services?.hermes?.status !== 'ready')
    blockers.push('Hermes sem conexão ativa.');
  if (data.executions.filter((item) => item.status === 'running').length >= data.policy.maxConcurrent)
    blockers.push('Limite de tarefas simultâneas atingido.');
  if (!budget.amount) blockers.push('Reserva por tarefa zerada.');
  if (budget.remaining.agent < budget.amount) blockers.push('Reserva excede o saldo do agente.');
  if (budget.remaining.month < budget.amount) blockers.push('Reserva excede o saldo mensal da organização.');
  if (budget.remaining.day < budget.amount) blockers.push('Reserva excede o saldo diário da organização.');
  return {
    blockers,
    reserve: budget.amount,
    tools: agent.tools.filter((tool) => allowsTool(pilot.level, tool)),
    approval: needsAuthorization(agent),
    review: data.policy.requireReview || pilot.level <= 2,
  };
}
