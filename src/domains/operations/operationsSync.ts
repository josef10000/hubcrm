import type { OperationsPulse, OperationsSnapshot, Overview } from '@/shared/operations/contracts';

export const GATEWAY_FRESHNESS_MS = 120_000;
export const FULL_SNAPSHOT_INTERVAL_MS = 10 * 60_000;

function mergeRecent<T extends { id: string }>(
  current: T[], changes: T[], timestamp: (item: T) => number, limit: number,
) {
  if (!changes.length) return current;
  const merged = new Map([...current, ...changes].map(item => [item.id, item]));
  return [...merged.values()].sort((left, right) => timestamp(right) - timestamp(left) || right.id.localeCompare(left.id)).slice(0, limit);
}

export function mergeOperationsPulse(snapshot: OperationsSnapshot, pulse: Extract<OperationsPulse, { reload: false }>): OperationsSnapshot {
  return {
    ...snapshot,
    readAtMs: pulse.readAtMs,
    runtime: pulse.runtime,
    usage: pulse.usage ?? snapshot.usage,
    executions: mergeRecent(snapshot.executions, pulse.executions, item => item.createdAtMs, 50),
    events: mergeRecent(snapshot.events ?? [], pulse.events, item => item.atMs, 30),
  };
}

export function gatewayIsFresh(runtime: Overview['runtime'], now = Date.now()) {
  return Boolean(runtime && now - runtime.lastSeenAtMs < GATEWAY_FRESHNESS_MS);
}

export function visibleOperationsData(snapshot: OperationsSnapshot): Overview {
  if (gatewayIsFresh(snapshot.runtime)) return snapshot;
  return { ...snapshot, connections: snapshot.connections.map(connection => {
    if (connection.status !== 'connected' || (connection.id !== 'hermes' && connection.id !== 'vps')) return connection;
    return { ...connection, status: 'awaiting_server', note: 'Sem heartbeat recente do gateway. Teste ou reconecte o serviço.' };
  }) };
}

export function nextOperationsPollMs(snapshot: OperationsSnapshot | null) {
  if (!snapshot) return 60_000;
  return gatewayIsFresh(snapshot.runtime) || snapshot.executions.some(execution => execution.status === 'running') ? 30_000 : 180_000;
}
