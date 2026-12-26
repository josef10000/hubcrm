import { useEffect, useState } from 'react';
import { authFetch } from '@/lib/authFetch';
import { executionSchema, type ExecutionInput } from '@/shared/operations/contracts';
import { agentMessageRequest } from '../agentDispatch';

export function useAgentDispatch(orgId: string | null | undefined, chatId: string | null) {
  const [kind, setKind] = useState<ExecutionInput['kind']>('general');
  const [pending, setPending] = useState<ExecutionInput | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [executionId, setExecutionId] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => { setPending(null); setNotice(''); setExecutionId(''); setFailed(false); }, [chatId]);

  async function submit(request: ExecutionInput) {
    if (!orgId || busy) return;
    setBusy(true); setFailed(false); setNotice('Registrando pedido…'); setPending(request);
    try {
      const query = new URLSearchParams({action:'operations',op:'create-execution',orgId});
      const response = await authFetch(`/api/system_handler?${query}`, {method:'POST',body:JSON.stringify({orgId,request})});
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof body?.error === 'string' ? body.error : 'O pedido não pôde ser encaminhado.');
      const parsed = executionSchema.safeParse(body?.execution);
      if (!parsed.success) throw new Error('A central não confirmou o recebimento do pedido.');
      setExecutionId(parsed.data.id); setPending(null);
      setNotice(request.contextProductId?'Pedido registrado. Abra Acompanhar pedido para revisar e autorizar.':parsed.data.status === 'awaiting_connection' ? 'Pedido salvo · aguardando conexão do agente.' : 'Pedido registrado na central.');
    } catch (cause) {
      setFailed(true); setNotice(cause instanceof Error ? cause.message : 'Mensagem salva; encaminhamento indisponível.');
    } finally { setBusy(false); }
  }
  async function dispatch(input: Parameters<typeof agentMessageRequest>[0]) {
    try { await submit(agentMessageRequest({...input,kind})); }
    catch (cause) { setFailed(true); setNotice(cause instanceof Error ? cause.message : 'Não foi possível preparar o pedido.'); }
  }
  return {kind,setKind,dispatch,notice,executionId,busy,failed,retry:pending ? () => void submit(pending) : undefined};
}
