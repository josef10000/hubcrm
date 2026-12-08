import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { databaseQuery, documentRead, runtimeRead } = vi.hoisted(() => ({
  databaseQuery: vi.fn(), documentRead: vi.fn(), runtimeRead: vi.fn(),
}));

vi.mock('./store.js', () => ({
  orgRef: (orgId: string) => ({
    collection: (name: string) => ({
      where: (field: string, operator: string, value: number) => ({
        limit: (limit: number) => ({ get: () => databaseQuery(orgId, name, field, operator, value, limit) }),
      }),
      doc: (id: string) => ({ get: () => documentRead(orgId, name, id) }),
    }),
  }),
  runtimeRef: (orgId: string) => ({ get: () => runtimeRead(orgId) }),
  publicExecution: (data: Record<string, unknown>, id: string) => ({ ...data, id }),
}));

import { operationsPulse } from './owner';

const now = Date.parse('2026-12-08T12:00:00Z');
const since = now - 60_000;

describe('operations pulse read budget', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(now);
    runtimeRead.mockResolvedValue({ exists: false });
    databaseQuery.mockResolvedValue({ empty: true, size: 0, docs: [] });
    documentRead.mockResolvedValue({ data: () => undefined });
  });
  afterEach(() => vi.useRealTimers());

  it('reads one runtime document and two bounded change queries while idle', async () => {
    await expect(operationsPulse('org', String(since))).resolves.toEqual({
      reload: false, readAtMs: now, runtime: null, executions: [], events: [],
    });
    expect(runtimeRead).toHaveBeenCalledOnce();
    expect(databaseQuery.mock.calls).toEqual([
      ['org', 'operationExecutions', 'updatedAtMs', '>=', since - 5_000, 50],
      ['org', 'operationEvents', 'atMs', '>=', since - 5_000, 30],
    ]);
    expect(documentRead).not.toHaveBeenCalled();
  });

  it('loads current usage when executions changed and returns fresh gateway data', async () => {
    const runtime = { workerId: 'gateway', version: '1', lastSeenAtMs: now };
    runtimeRead.mockResolvedValue({ exists: true, data: () => runtime });
    databaseQuery.mockResolvedValueOnce({ empty: false, size: 1, docs: [{ id: 'done', data: () => ({ status: 'completed' }) }] });

    await expect(operationsPulse('org', String(since))).resolves.toMatchObject({
      reload: false, runtime, executions: [{ id: 'done', status: 'completed' }], usage: { day: '2026-12-08' },
    });
    expect(documentRead.mock.calls).toEqual([['org', 'operationUsage', 'month_2026-12'], ['org', 'operationUsage', 'day_2026-12-08']]);
  });

  it('requires a fresh full snapshot on an expired cursor or a capped burst', async () => {
    await expect(operationsPulse('org', String(now - 11 * 60_000))).resolves.toEqual({ reload: true });
    expect(runtimeRead).not.toHaveBeenCalled();
    expect(databaseQuery).not.toHaveBeenCalled();
    databaseQuery.mockResolvedValueOnce({ empty: false, size: 50, docs: [] });
    await expect(operationsPulse('org', String(since))).resolves.toEqual({ reload: true });
  });
});
