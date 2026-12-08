import { afterEach, describe, expect, it, vi } from 'vitest';
import { connectionInputSchema, defaultPolicy, type Execution, type OperationsSnapshot } from '@/shared/operations/contracts';
import { mergeOperationsPulse, nextOperationsPollMs, visibleOperationsData } from './operationsSync';

const now = 1_800_000_000_000;
const execution = (id: string, createdAtMs: number): Execution => ({
  id, requestKey: id, title: id, instructions: 'Acompanhe', agentId: 'agent', kind: 'general', source: 'hub', status: 'running',
  createdAtMs, updatedAtMs: createdAtMs, attempt: 1, artifactLinks: [], reservedCents: 1,
});
const baseSnapshot = (): OperationsSnapshot => ({
  readAtMs: now, connections: [{ ...connectionInputSchema.parse({ id: 'hermes', label: 'Hermes', enabled: true }), status: 'connected', note: '', credentialConfigured: false }],
  agents: [], executions: [], events: [], policy: defaultPolicy,
  usage: { month: '2027-01', day: '2027-01-15', monthlyReservedCents: 0, monthlySpentCents: 2, dailyReservedCents: 0, dailySpentCents: 2 },
  server: { contractVersion: '1', allowedHostsConfigured: true, encryptionReady: true },
});

describe('Central de Operações: atualização incremental', () => {
  afterEach(() => vi.useRealTimers());

  it('merges completion in place and caps new history to the latest executions', () => {
    const snapshot = baseSnapshot();
    snapshot.executions = Array.from({ length: 50 }, (_, index) => execution(String(index), now - index));
    const [first] = snapshot.executions;
    const next = mergeOperationsPulse(snapshot, { reload: false, readAtMs: now + 1, runtime: null, events: [],
      executions: [{ ...first, status: 'completed', updatedAtMs: now + 1 }, execution('new', now + 1)] });

    expect(next.executions).toHaveLength(50);
    expect(next.executions.slice(0, 2).map(item => [item.id, item.status])).toEqual([['new', 'running'], ['0', 'completed']]);
    expect(next.usage).toBe(snapshot.usage);
  });

  it('slows down idle polling and restores connected status only after a fresh heartbeat', () => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
    const offline = baseSnapshot();
    expect(nextOperationsPollMs(offline)).toBe(180_000);
    expect(visibleOperationsData(offline).connections[0].status).toBe('awaiting_server');

    const running = mergeOperationsPulse(offline, { reload: false, readAtMs: now, runtime: { workerId: 'worker', version: '1', lastSeenAtMs: now }, executions: [], events: [] });
    expect(nextOperationsPollMs(running)).toBe(30_000);
    expect(visibleOperationsData(running).connections[0].status).toBe('connected');
    vi.setSystemTime(now + 120_000);
    expect(visibleOperationsData(running).connections[0].status).toBe('awaiting_server');
  });
});
