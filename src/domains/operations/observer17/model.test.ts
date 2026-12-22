import { it, expect } from 'vitest';
import { defaultPolicy, agentInputSchema, type Overview } from '@/shared/operations/contracts';
import { allowances, observe, pending, limitSchema, type Log } from './model';
import { seatAssignments } from '../council14';
const day = 86400000,
  now = 100 * day;
const agent = agentInputSchema.parse({
  id: 'owner',
  name: 'DaVinci',
  role: 'Auditor',
  enabled: true,
  provider: 'auxiliary',
});
function sample() {
  return {
    agents: [agent],
    policy: defaultPolicy,
    connections: [],
    executions: [],
    usage: {
      month: '2027-08',
      monthlySpentCents: 1500,
      monthlyReservedCents: 100,
      agents: { agent_owner: { spentCents: 1500, reservedCents: 100, estimatedCents: 0 } },
    },
  } as unknown as Overview;
}
it('considers active reserves and waits a full day before resurfacing a deferred decision', () => {
  const data = sample();
  expect(allowances(data)[0].used).toBe(1600);
  const signals = observe(data, now);
  expect(signals).toHaveLength(2);
  const log = [{ id: signals[1].id, state: 'Adiada', at: now }] as Log[];
  expect(pending(signals[0], log, now)).toBe(true);
  expect(pending(signals[1], log, now + day - 1)).toBe(false);
  expect(pending(signals[1], log, now + day)).toBe(true);
});
it('excludes stale failures and disabled agents', () => {
  const data = sample();
  data.executions = [now - day, now - 8 * day].map((updatedAtMs) => ({
    agentId: 'owner',
    updatedAtMs,
    status: 'failed',
  })) as Overview['executions'];
  expect(observe(data, now)).toHaveLength(2);
  data.executions[1].updatedAtMs = now;
  expect(observe(data, now)).toHaveLength(3);
  data.agents = [{ ...agent, enabled: false }];
  expect(observe(data, now)).toHaveLength(1);
});
it('keeps critical review independent and rejects unbounded task profiles', () => {
  const seats = seatAssignments([agent]);
  expect(seats.filter((s) => s.agent)).toHaveLength(1);
  expect(seats.at(-1)?.agent?.id).toBe('owner');
  expect(limitSchema.safeParse({ agentId: agent.id, minutes: 61, tools: 0, parallel: 1 }).success).toBe(false);
});
