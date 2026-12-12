import { useState } from 'react';
import { authFetch } from '@/lib/authFetch';
import { HubSelect } from '@/shared/components/HubSelect';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { growthRequest } from '@/shared/growth/growthApi';
import { normalize } from '../knowledge';
import { executionSchema } from '@/shared/operations/contracts';
import { useQuery } from '@tanstack/react-query';

type Report = { partial: boolean; sales: { product: string; status: string; at: number }[] };

export function SalesTrends({ orgId, onPick }: { orgId: string; onPick: (name: string) => void }) {
  const [enabled, setEnabled] = useState(false);
  const masked = useHubPrivacy();
  const today = new Date(Date.now() - 10800000).toISOString().slice(0, 10);
  const end = Date.parse(today + 'T00:00:00-03:00');
  const day = 86400000;
  const trends = useQuery({
    queryKey: ['studio-sales', orgId, today],
    enabled: enabled && !masked,
    staleTime: 300000,
    retry: 1,
    queryFn: async ({ signal }) => {
      const report = await growthRequest<Report>(
        orgId,
        'business',
        undefined,
        {
          from: new Date(end - 28 * day).toISOString().slice(0, 10),
          to: new Date(end - day).toISOString().slice(0, 10),
        },
        signal,
      );
      const rows = new Map<string, { title: string; previous: number; current: number }>();
      for (const sale of report.sales) {
        if (
          !['paid', 'shipped', 'delivered', 'picking'].includes(sale.status) ||
          !sale.product ||
          sale.product === 'Sem nome'
        )
          continue;
        const key = normalize(sale.product);
        const row = rows.get(key) || { title: sale.product, previous: 0, current: 0 };
        if (sale.at >= end - 14 * day) row.current++;
        else row.previous++;
        rows.set(key, row);
      }
      return {
        partial: report.partial,
        rows: [...rows.values()].sort((a, b) => b.current - b.previous - (a.current - a.previous)).slice(0, 8),
      };
    },
  });
  if (masked) return null;
  return (
    <section className="space-y-2 text-xs">
      <button className="text-teal-200" aria-expanded={enabled} onClick={() => setEnabled(!enabled)}>
        {enabled ? 'Ocultar' : 'Comparar'} tendências de pedidos
      </button>
      {enabled && (
        <>
          <p>
            Dois períodos de 14 dias completos em São Paulo. Pedidos agrupados pelo nome do primeiro produto.
            Selecione para pesquisar.
          </p>
          {trends.isPending ? (
            'Consultando…'
          ) : trends.isError ? (
            <button onClick={() => void trends.refetch()}>Falha na consulta · Repetir</button>
          ) : (
            <>
              {trends.data.partial && <p className="text-amber-200">Amostra parcial</p>}
              {!trends.data.rows.length && <p>Sem pedidos identificados neste período.</p>}
              {trends.data.rows.map((r) => (
                <button
                  key={r.title}
                  onClick={() => onPick(r.title)}
                  className="flex w-full justify-between gap-3 text-left hover:text-teal-200"
                >
                  <span className="truncate">{r.title}</span>
                  <span className="shrink-0 tabular-nums">
                    {r.previous} → {r.current}
                  </span>
                </button>
              ))}
            </>
          )}
        </>
      )}
    </section>
  );
}
export function StudioAnalysis({ orgId, brief, title }: { orgId: string; brief: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [agent, setAgent] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const agents = useQuery({
    queryKey: ['studio-agents', orgId],
    enabled: open,
    retry: 1,
    staleTime: 60000,
    queryFn: async ({ signal }) => {
      const response = await authFetch(
        '/api/system_handler?' + new URLSearchParams({ action: 'operations', op: 'overview', orgId }),
        { signal },
      );
      if (!response.ok) throw new Error();
      const data = (await response.json()) as { agents: { name: string; id: string; provider: string }[] };
      return data.agents.filter((a) => a.provider !== 'opencode-go');
    },
  });
  async function send() {
    setBusy(true);
    try {
      const query = new URLSearchParams({ action: 'operations', op: 'create-execution', orgId });
      const request = {
        requestKey: requestId,
        title: ('Analisar · ' + title).slice(0, 160),
        instructions: brief,
        agentId: agent,
        source: 'hub',
        kind: 'general',
      };
      const response = await authFetch('/api/system_handler?' + query, {
        method: 'POST',
        body: JSON.stringify({ orgId, request }),
      });
      const body = await response.json();
      if (!response.ok || !executionSchema.safeParse(body.execution).success) throw new Error();
      setStatus(
        body.execution.status === 'awaiting_connection'
          ? 'Pedido salvo. Aguardando conexão.'
          : 'Pedido registrado em Operações.',
      );
    } catch {
      setStatus('Sem confirmação. Repita para verificar o mesmo pedido.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="space-y-3 text-xs" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer text-teal-200">Compartilhar contexto com um agente</summary>
      <p>Revise o material antes de enviá-lo para a fila de Operações.</p>
      <pre className="max-h-44 overflow-auto whitespace-pre-wrap break-words">{brief}</pre>
      {agents.isError ? (
        <button onClick={() => void agents.refetch()}>Falha ao carregar agentes · Repetir</button>
      ) : !agents.data?.length ? (
        <a href="/operations" target="_blank" rel="noreferrer">
          Configurar agentes em Operações ↗
        </a>
      ) : (
        <>
          <HubSelect
            aria-label="Agente para análise"
            value={agent}
            disabled={busy}
            onChange={(e) => {
              setAgent(e.target.value);
              setRequestId(crypto.randomUUID());
              setStatus('');
            }}
          >
            <option value="">Escolher agente</option>
            {agents.data.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </HubSelect>
          <button
            className="block rounded-xl bg-teal-300 px-3 py-2 text-slate-950 disabled:opacity-50"
            onClick={() => void send()}
            disabled={!agent || busy || status.startsWith('Pedido')}
          >
            Solicitar análise
          </button>
        </>
      )}
      <p role="status">{status}</p>
    </details>
  );
}
