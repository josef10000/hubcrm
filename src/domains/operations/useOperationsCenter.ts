import { useCallback, useEffect, useRef, useState } from 'react';
import { authFetch } from '@/lib/authFetch';
import type { OperationsPulse, OperationsSnapshot } from '@/shared/operations/contracts';
import { FULL_SNAPSHOT_INTERVAL_MS, GATEWAY_FRESHNESS_MS, mergeOperationsPulse, nextOperationsPollMs, visibleOperationsData } from './operationsSync';

const labels: Record<string,string> = {
  'pause-operations':'Agentes pausados.', 'resume-operations':'Agentes liberados conforme suas políticas.',
  'authorize-execution':'Tentativa autorizada. O início depende do horário, orçamento e conexão.',
  'save-connection':'Conexão salva.', 'save-agent':'Agente salvo.', 'save-policy':'Políticas atualizadas.',
  'create-execution':'Pedido registrado.', 'execution-action':'Execução atualizada.', 'store-secret':'Credencial protegida no servidor.',
  'pairing-token':'Credencial do gateway gerada.', 'test-connection':'Teste de conexão concluído.',
  'import-office-agents':'Agentes do Office importados.', 'evolution-webhook':'Webhook configurado.',
};

export function useOperationsCenter(orgId: string | undefined | null, monitor = true) {
  const [loaded, setLoaded] = useState<{ orgId: string; snapshot: OperationsSnapshot } | null>(null);
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState<string | null>(null);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [, setFreshnessTick] = useState(0);
  const snapshot = useRef<OperationsSnapshot | null>(null);
  const session = useRef<AbortController | null>(null);
  const overviewRequest = useRef<{ promise: Promise<void>; full: boolean } | null>(null);
  const mutating = useRef(false);
  const lastRequestAt = useRef(0);
  const lastSnapshotAt = useRef(0);

  const request = useCallback(async <T,>(operation: string, signal: AbortSignal, payload?: Record<string,unknown>, since?: number): Promise<T> => {
    if (!orgId) throw new Error('A organização ainda está sendo carregada.');
    const query = new URLSearchParams({ action: 'operations', op: operation, orgId });
    if (since) query.set('since', String(since));
    const response = await authFetch(`/api/system_handler?${query}`, payload ? { method:'POST', body:JSON.stringify({orgId,...payload}), signal } : { signal });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const message = body && typeof body === 'object' && 'error' in body && typeof body.error === 'string' ? body.error : 'Não foi possível completar a operação.';
      throw new Error(message);
    }
    return body as T;
  }, [orgId]);

  const load = useCallback((forceSnapshot: boolean, showLoading = false) => {
    const signal = session.current?.signal;
    if (!orgId || !signal || signal.aborted) return Promise.resolve();
    if (overviewRequest.current) return overviewRequest.current.promise;
    if (showLoading) setLoading(true);
    const pending = async () => {
      try {
        const current = snapshot.current;
        let next: OperationsSnapshot | undefined;
        if (!forceSnapshot && current?.readAtMs && Date.now() - lastSnapshotAt.current < FULL_SNAPSHOT_INTERVAL_MS) {
          const pulse = await request<OperationsPulse>('pulse', signal, undefined, current.readAtMs);
          if (pulse?.reload === false) next = mergeOperationsPulse(current, pulse);
        }
        if (!next && !signal.aborted) {
          next = await request<OperationsSnapshot>('overview', signal);
          if (!signal.aborted) lastSnapshotAt.current = Date.now();
        }
        if (!next || signal.aborted) return;
        snapshot.current = next;
        setLoaded({ orgId, snapshot: next });
        setError('');
      } catch (cause) {
        if (!signal.aborted) setError(cause instanceof Error ? cause.message : 'Falha ao carregar a central.');
      } finally {
        if (!signal.aborted) {
          lastRequestAt.current = Date.now();
          overviewRequest.current = null;
          setLoading(false);
        }
      }
    };
    const promise = pending();
    overviewRequest.current = { promise, full: forceSnapshot };
    return promise;
  }, [orgId, request]);

  const refresh = useCallback(async (showLoading = false) => {
    const startingSession = session.current;
    const inFlight = overviewRequest.current;
    await inFlight?.promise;
    if (inFlight?.full) return;
    if (session.current === startingSession) await load(true, showLoading);
  }, [load]);

  useEffect(() => {
    const controller = new AbortController();
    session.current = controller;
    snapshot.current = null;
    overviewRequest.current = null;
    mutating.current = false;
    lastRequestAt.current = 0;
    lastSnapshotAt.current = 0;
    setLoaded(null); setLoading(true); setBusy(null); setError(''); setNotice('');
    if (orgId && !document.hidden) void load(true, true);
    return () => controller.abort();
  }, [orgId, load]);

  useEffect(() => {
    if (!orgId) return;
    let timer: number | undefined;
    let stopped = false;
    const schedule = () => {
      window.clearTimeout(timer);
      if (stopped || document.hidden || (!monitor && snapshot.current)) return;
      const elapsed = Date.now() - lastRequestAt.current;
      timer = window.setTimeout(async () => {
        if (!document.hidden && !mutating.current) await load(false);
        schedule();
      }, Math.max(1_000, nextOperationsPollMs(snapshot.current) - elapsed));
    };
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [orgId, monitor, load, loaded]);

  const lastSeenAt = loaded?.snapshot.runtime?.lastSeenAtMs;
  useEffect(() => {
    const delay = typeof lastSeenAt === 'number' ? lastSeenAt + GATEWAY_FRESHNESS_MS - Date.now() : 0;
    if (delay <= 0) return;
    const timer = window.setTimeout(() => setFreshnessTick(value => value + 1), delay + 1);
    return () => window.clearTimeout(timer);
  }, [lastSeenAt]);

  const mutate = useCallback(async <T = Record<string,unknown>,>(operation: string,payload: Record<string,unknown> = {}): Promise<T | null> => {
    const signal = session.current?.signal;
    if (!signal || signal.aborted || mutating.current) return null;
    mutating.current = true;
    setBusy(operation); setError(''); setNotice('');
    try {
      const result = await request<T>(operation, signal, payload);
      // A request started before the mutation could have observed the old document.
      await overviewRequest.current?.promise;
      if (signal.aborted) return null;
      await refresh();
      if (!signal.aborted) setNotice(labels[operation] || 'Operação concluída.');
      return result;
    } catch (cause) {
      if (!signal.aborted) setError(cause instanceof Error ? cause.message : 'Não foi possível salvar.');
      return null;
    } finally {
      if (!signal.aborted) { mutating.current = false; setBusy(null); }
    }
  }, [request, refresh]);

  const data = loaded && loaded.orgId === orgId ? visibleOperationsData(loaded.snapshot) : null;
  return {data,loading,busy,error,notice,refresh,mutate,clearNotice:() => setNotice('')};
}

export type OperationsController = ReturnType<typeof useOperationsCenter>;
