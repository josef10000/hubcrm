import { assessment48 } from '@/shared/operations48';
import { authFetch } from '@/lib/authFetch';
import { useState } from 'react';
import { type Costs38, type Sales38, contribution38 } from '@/shared/channel38';
import { useWrite38 } from '@/shared/offline38';
type Saved = Costs38 & { version: number };
export type Report38 = { sales: Sales38[]; costs: Saved[]; partial: boolean; skipped: number };
const money = (n: number) => (n / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fields = {
  media: 'Mídia no mês (R$)',
  unit: 'Custo por pedido (R$)',
  fee: 'Taxa sobre bruto (%)',
  tax: 'Impostos sobre receita após estornos (%)',
  fixed: 'Outros custos mensais (R$)',
};
const input = 'w-full rounded-lg border border-current/20 p-2 bg-transparent';
export function Channels38({ id, report }: { id: string; report: Report38 }) {
  const write = useWrite38();
  const [costs, set] = useState(report.costs);
  const [extended, load] = useState<Pick<Report38, 'sales' | 'skipped'> & { after: string | null }>();
  const { sales, skipped } = extended || report;
  const partial = report.partial && (!extended || !!extended.after);
  async function complete() {
    wait(true);
    tell('');
    try {
      const r = await authFetch('/api/system_handler?action=mail28', {
        method: 'POST',
        body: JSON.stringify({ op: 'channelReport38', productId: id, after: extended?.after }),
      });
      if (!r.ok) {
        tell('Consulta indisponível.');
        return;
      }
      const batch = await r.json();
      const combined = new Map<string, Sales38>();
      for (const row of [...(extended?.sales || []), ...batch.sales]) {
        const key = JSON.stringify([row.month, row.source]);
        const old = combined.get(key);
        if (old) {
          old.count += row.count;
          old.gross += row.gross;
          old.refund += row.refund;
        } else combined.set(key, { ...row });
      }
      load({
        sales: [...combined.values()],
        skipped: (extended?.skipped || 0) + batch.skipped,
        after: batch.after,
      });
    } catch {
      tell('Confira sua conexão.');
    } finally {
      wait(false);
    }
  }
  const [month, choose] = useState(new Date(Date.now() - 10800000).toISOString().slice(0, 7));
  const [extra, add] = useState('');
  const [note, tell] = useState('');
  const [busy, wait] = useState(false);
  const sources = [
    ...new Set(
      [...sales, ...costs]
        .filter((s) => s.month === month)
        .map((s) => s.source)
        .concat(extra ? [extra] : []),
    ),
  ];
  const rows = sources
    .map((source) => {
      const sale = sales.find((s) => s.month === month && s.source === source) || {
        source,
        month,
        count: 0,
        gross: 0,
        refund: 0,
      };
      const cost = costs.find((c) => c.month === month && c.source === source);
      return { sale, cost, result: cost ? contribution38(sale, cost) : null };
    })
    .sort((a, b) => (b.result?.profit ?? -Infinity) - (a.result?.profit ?? -Infinity));
  return (
    <details className="space-y-3 border-y border-current/10 py-3">
      <summary className="cursor-pointer font-semibold">Rentabilidade por canal</summary>
      <p className="font-semibold">{assessment48(sales, costs, partial || !!skipped)}</p>
      <p className="text-xs">
        Checkout próprio · mês do pagamento em Brasília. Origem UTM ou último toque. Estimativa com custos
        informados. Estornos reduzem receita, mas mantêm taxa e custo do pedido.
      </p>
      <label>
        Mês
        <input
          type="month"
          className={input}
          value={month}
          onChange={(e) => {
            choose(e.target.value);
            add('');
            tell('');
          }}
        />
      </label>
      {partial && (
        <p className="text-amber-400">
          Amostra parcial. A margem mensal fica oculta para evitar resultados incompletos.{' '}
          <button type="button" className="text-primary-400" disabled={busy} onClick={complete}>
            {extended ? 'Continuar histórico' : 'Consultar histórico'} · até 500 pedidos por vez
          </button>
        </p>
      )}
      {!!skipped && <p>{skipped} registros ignorados por duplicação, moeda, data ou valor.</p>}
      {!partial && !!rows.length && rows.every((r) => r.result) && (
        <p>
          Resultado dos canais configurados{' '}
          <strong>{money(rows.reduce((n, r) => n + r.result!.profit, 0))}</strong>
        </p>
      )}
      {!rows.length && <p>Sem origem registrada neste mês. Inclua canais com gasto sem conversão.</p>}
      {rows.map(({ sale, cost, result }) => (
        <details key={JSON.stringify([month, sale.source])} className="py-2 border-t border-current/10">
          <summary className="cursor-pointer break-all">
            <b>{sale.source}</b> · {sale.count} pedidos
            <span className="block">
              {!cost ? (
                'Informar custos'
              ) : result && !partial ? (
                <strong className={result.profit < 0 ? 'text-red-400' : 'text-emerald-400'}>
                  {money(result.profit)} ·{' '}
                  {result.margin === null ? 'sem margem percentual' : (result.margin * 100).toFixed(1) + '%'}
                </strong>
              ) : (
                'Parcial'
              )}
            </span>
          </summary>
          <p>
            Bruto {money(sale.gross)} · estornos {money(sale.refund)}
          </p>
          {result && (
            <p>
              Taxas {money(result.fees)} · impostos {money(result.taxes)} · custos totais{' '}
              {money(result.expense)}
            </p>
          )}
          <form
            key={cost?.version}
            className="grid gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const values = Object.fromEntries(
                Object.keys(fields).map((k) => [k, Math.round(Number(f.get(k)) * 100)]),
              );
              wait(true);
              try {
                const next = await write({
                  op: 'economics38',
                  productId: id,
                  version: cost?.version || 0,
                  costs: { month, source: sale.source, ...values },
                });
                if (next.queued) {
                  tell('Custos na fila local. Reabra o produto após sincronizar.');
                  return;
                }
                set((old) => [...old.filter((c) => c.month !== month || c.source !== sale.source), next]);
                tell('Custos salvos.');
              } catch {
                tell('Não foi possível salvar. Reabra o produto para revisar a versão.');
              } finally {
                wait(false);
              }
            }}
          >
            {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
              <label key={k}>
                {fields[k]}
                <input
                  type="number"
                  min="0"
                  max={k === 'fee' || k === 'tax' ? 100 : 100000000}
                  step="0.01"
                  required
                  className={input}
                  name={k}
                  defaultValue={cost ? cost[k] / 100 : ''}
                />
              </label>
            ))}
            <button className="hub-button" disabled={busy}>
              Salvar custos
            </button>
          </form>
        </details>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          add(String(new FormData(e.currentTarget).get('source')).trim().toLowerCase());
          e.currentTarget.reset();
        }}
      >
        <label>
          Outra origem UTM
          <input name="source" maxLength={100} className={input} required placeholder="Ex. pinterest" />
        </label>
        <button className="text-primary-400">Incluir canal</button>
      </form>
      <p role="status">{note}</p>
    </details>
  );
}
