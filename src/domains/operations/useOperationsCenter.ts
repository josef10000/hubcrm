import { useCallback, useEffect, useRef, useState } from 'react';
import { authFetch } from '@/lib/authFetch';
import type { Overview } from '@/shared/operations/contracts';

const labels: Record<string,string> = {
  'save-connection':'Conexão salva.', 'save-agent':'Agente salvo.', 'save-policy':'Políticas atualizadas.',
  'create-execution':'Pedido registrado.', 'execution-action':'Execução atualizada.', 'store-secret':'Credencial protegida no servidor.',
  'pairing-token':'Credencial do gateway gerada.', 'test-connection':'Teste de conexão concluído.',
  'import-office-agents':'Agentes do Office importados.', 'evolution-webhook':'Webhook configurado.',
};

export function useOperationsCenter(orgId: string | undefined | null) {
  const [data,setData] = useState<Overview | null>(null);
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState<string | null>(null);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const alive = useRef(true);
  const activeOrg = useRef(orgId);
  const overviewRequest = useRef<Promise<Overview> | null>(null);

  const request = useCallback(async <T,>(operation: string, payload?: Record<string,unknown>): Promise<T> => {
    if (!orgId) throw new Error('A organização ainda está sendo carregada.');
    const query = new URLSearchParams({action:'operations',op:operation,orgId});
    const response = await authFetch(`/api/system_handler?${query}`, payload ? {method:'POST',body:JSON.stringify({orgId,...payload})} : undefined);
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const message = body && typeof body === 'object' && 'error' in body && typeof body.error === 'string' ? body.error : 'Não foi possível completar a operação.';
      throw new Error(message);
    }
    return body as T;
  },[orgId]);

  const refresh = useCallback(async (showLoading = false) => {
    if (!orgId || overviewRequest.current) return;
    if (showLoading) setLoading(true);
    const pending = request<Overview>('overview');
    overviewRequest.current = pending;
    try {
      const overview = await pending;
      if (alive.current && activeOrg.current === orgId) { setData(overview); setError(''); }
    } catch (cause) {
      if (alive.current && activeOrg.current === orgId) setError(cause instanceof Error ? cause.message : 'Falha ao carregar a central.');
    } finally {
      if (overviewRequest.current === pending) {
        overviewRequest.current = null;
        if (alive.current && activeOrg.current === orgId) setLoading(false);
      }
    }
  },[orgId,request]);

  useEffect(() => {
    alive.current = true;
    activeOrg.current = orgId;
    overviewRequest.current = null;
    setData(null); setLoading(true); setError('');
    if (!orgId) return;
    void refresh(true);
    const update = () => { if (!document.hidden) void refresh(); };
    const timer = window.setInterval(update,15_000);
    document.addEventListener('visibilitychange',update);
    return () => { alive.current = false; window.clearInterval(timer); document.removeEventListener('visibilitychange',update); };
  },[orgId,refresh]);

  const mutate = useCallback(async <T = Record<string,unknown>,>(operation: string,payload: Record<string,unknown> = {}): Promise<T | null> => {
    if (busy) return null;
    setBusy(operation); setError(''); setNotice('');
    try {
      const result = await request<T>(operation,payload);
      if (overviewRequest.current) await overviewRequest.current.catch(() => undefined);
      if (!alive.current || activeOrg.current !== orgId) return null;
      await refresh();
      if (alive.current && activeOrg.current === orgId) setNotice(labels[operation] || 'Operação concluída.');
      return result;
    } catch (cause) {
      if (alive.current && activeOrg.current === orgId) setError(cause instanceof Error ? cause.message : 'Não foi possível salvar.');
      return null;
    } finally { if (alive.current && activeOrg.current === orgId) setBusy(null); }
  },[busy,orgId,request,refresh]);

  return {data,loading,busy,error,notice,refresh,mutate,clearNotice:() => setNotice('')};
}

export type OperationsController = ReturnType<typeof useOperationsCenter>;
