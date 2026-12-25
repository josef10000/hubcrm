import { describe, expect, it } from 'vitest';
import { agentBalance, moveBudget, reservation } from '@/shared/operations/agentBudget';
import { routes, costGroups, allocation } from './modelAccounting';
import {
  executionSchema,
  agentInputSchema,
  connectionInputSchema,
  defaultPolicy,
  type Overview,
} from '@/shared/operations/contracts';
import { pilotFor } from '@/shared/operations/pilot';
import { simulateRequest } from './requestSimulation';

const pilot = { ...pilotFor({}), monthlyLimitCents: 150 };
const base = { monthlySpentCents: 0, monthlyReservedCents: 0, dailySpentCents: 0, dailyReservedCents: 0 };

describe('Orçamentos individuais', () => {
  it('bloqueia reservas concorrentes, libera a diferença e separa custos estimados', () => {
    const usage = { ...base, agents: {} };
    moveBudget(usage.agents, 'alice', 100);
    expect(reservation(defaultPolicy, usage, pilot, 'alice').fits).toBe(false);
    expect(reservation(defaultPolicy, usage, pilot, 'bob').fits).toBe(true);
    moveBudget(usage.agents, 'alice', -100, 50);
    expect(reservation(defaultPolicy, usage, pilot, 'alice').fits).toBe(true);
    moveBudget(usage.agents, 'alice', 100);
    moveBudget(usage.agents, 'alice', -100, 100, true);
    expect(agentBalance(usage.agents, 'alice')).toEqual({
      spentCents: 150,
      reservedCents: 0,
      estimatedCents: 100,
    });
    expect(reservation(defaultPolicy, usage, pilot, 'alice').fits).toBe(false);
  });

  it('aplica saldo diário, mensal, limite zero e mantém compatibilidade sem teto individual', () => {
    expect(reservation(defaultPolicy, { ...base, dailySpentCents: 401 }, pilot, 'agent').fits).toBe(false);
    expect(reservation(defaultPolicy, { ...base, monthlyReservedCents: 1901 }, pilot, 'agent').fits).toBe(
      false,
    );
    expect(reservation(defaultPolicy, base, { ...pilot, monthlyLimitCents: 0 }, 'agent').fits).toBe(false);
    expect(reservation(defaultPolicy, base, pilotFor({}), 'agent').fits).toBe(true);
  });

  it('simula pré-autorização, escopo, conexão e revisão sem consumir orçamento', () => {
    const now = Date.now();
    const agent = agentInputSchema.parse({
      id: 'dev',
      name: 'Dev',
      role: 'Código',
      model: 'dev',
      enabled: true,
      pilot,
      tools: ['agent.delegate', 'idea.create'],
    });
    const data: Overview = {
      agents: [agent],
      executions: [],
      policy: defaultPolicy,
      usage: { ...base, month: '2026-12', day: '2026-12-14' },
      connections: [
        {
          ...connectionInputSchema.parse({ id: 'opencode-go', label: 'OpenCode Go', enabled: true }),
          status: 'connected',
          note: '',
          credentialConfigured: true,
        },
      ],
      server: { contractVersion: '1', allowedHostsConfigured: true, encryptionReady: true },
      runtime: {
        workerId: 'worker',
        version: '1',
        lastSeenAtMs: now,
        services: { hermes: { status: 'ready' } },
      },
    };
    const before = structuredClone(data);
    expect(routes(data, 'coding', now)[0]?.agent.id).toBe('dev');
    expect(routes(data, 'general', now)).toEqual([]);
    expect(routes(data, 'coding', now + 121_000)).toEqual([]);
    expect(simulateRequest(data, agent, 'coding', now)).toMatchObject({
      blockers: [],
      approval: true,
      review: true,
      tools: ['idea.create'],
    });
    expect(simulateRequest(data, agent, 'general', now + 121_000).blockers).toHaveLength(2);
    expect(data).toEqual(before);
    expect(
      routes({ ...data, connections: [{ ...data.connections[0], status: 'error' }] }, 'coding', now),
    ).toEqual([]);
    const withLedger = {
      ...data,
      usage: {
        ...data.usage,
        monthlySpentCents: 3,
        agents: Object.fromEntries(
          ['b', 'a', 'c'].map((id) => ['agent_' + id, { spentCents: 1, reservedCents: 0, estimatedCents: 0 }]),
        ),
      },
    };
    const split = allocation(withLedger, 100);
    expect(split.shares.map((a) => [a.id, a.share])).toEqual([
      ['a', 33],
      ['b', 34],
      ['c', 33],
    ]);
    expect(split.unassigned).toBe(0);
    expect(allocation(data, 100)).toEqual({ shares: [], unassigned: 100 });
    expect(
      allocation({ ...withLedger, usage: { ...withLedger.usage, monthlySpentCents: 6 } }, 100).unassigned,
    ).toBe(50);
  });
});

it('separa custo confirmado, estimado e desconhecido sem inventar tokens', () => {
  const task = executionSchema.parse({
    id: 'run1',
    title: 'Teste',
    instructions: 'Revisar',
    requestKey: 'test-accounting-1234567890',
    agentId: 'dev',
    status: 'completed',
    createdAtMs: 1000,
    updatedAtMs: 3000,
    startedAtMs: 1000,
    finishedAtMs: 3000,
    attempt: 1,
    runModel: 'dev',
    actualCostCents: 12,
  });
  const groups = costGroups(
    [
      { ...task, inputTokens: 10, outputTokens: 11 },
      { ...task, id: 'run2', costEstimated: true },
      { ...task, id: 'run3', actualCostCents: undefined },
    ],
    'runModel',
  );
  const child = { ...task, id: 'run2', parentExecutionId: task.id };
  const nested = { ...task, id: 'run3', parentExecutionId: child.id, attempt: 3 };
  expect(costGroups([nested], 'parentExecutionId', [task, child, nested])).toMatchObject([
    ['run1', { count: 1, retries: 2, completed: 1 }],
  ]);
  expect(groups).toMatchObject([
    [
      'dev',
      { count: 3, confirmed: 1, cost: 12, estimated: 12, pending: 1, tokens: 21, measured: 1, latency: 6000 },
    ],
  ]);
});
