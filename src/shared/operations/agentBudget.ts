import type { OperationsPolicy, OperationsUsage, Pilot } from './contracts';

export type AgentBalance = { spentCents: number; reservedCents: number; estimatedCents: number };
export type AgentLedger = Record<string, AgentBalance>;

const cents = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0;

// Prefix even user-selected IDs to prevent collisions with inherited object keys.
export function agentBalance(ledger: AgentLedger | undefined, agentId: string): AgentBalance {
  const entry = ledger?.['agent_' + agentId];
  return { spentCents: cents(entry?.spentCents), reservedCents: cents(entry?.reservedCents), estimatedCents: cents(entry?.estimatedCents) };
}

export function moveBudget(ledger: AgentLedger, agentId: string, reservedDelta: number, spent = 0, estimated = false) {
  const previous = agentBalance(ledger, agentId);
  ledger['agent_' + agentId] = {
    reservedCents: Math.max(0, previous.reservedCents + reservedDelta),
    spentCents: previous.spentCents + spent,
    estimatedCents: previous.estimatedCents + (estimated ? spent : 0),
  };
}

export function reservation(policy: OperationsPolicy, usage: Omit<OperationsUsage, 'month' | 'day'>, pilot: Pilot, agentId: string) {
  const amount = Math.min(policy.perTaskBudgetCents, pilot.taskLimitCents);
  const balance = agentBalance(usage.agents, agentId);
  const limit = pilot.monthlyLimitCents ?? policy.monthlyBudgetCents;
  const remaining = {
    agent: limit - balance.spentCents - balance.reservedCents,
    month: policy.monthlyBudgetCents - usage.monthlySpentCents - usage.monthlyReservedCents,
    day: policy.dailyBudgetCents - usage.dailySpentCents - usage.dailyReservedCents,
  };
  return { amount, remaining, fits: amount > 0 && Math.min(...Object.values(remaining)) >= amount };
}
