import { useQuery } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { growthRequest } from '@/shared/growth/growthApi';
import { LabRecords, MetricTile, field } from './LabRecords';
import { planDefaults, project, brl, percentage, quantity, todayBR, type Plan } from './laboratory';

const labels: Record<keyof Plan, string> = {
  target: 'Meta de receita (R$)',
  price: 'Ticket médio (R$)',
  products: 'Produtos',
  daily: 'Vendas diárias por produto',
  days: 'Dias de venda',
  conversion: 'Conversão (%)',
  variation: 'Variação relativa da conversão (±%)',
  returns: 'Reembolsos (%)',
  fee: 'Taxas (%)',
  tax: 'Impostos (%)',
  unit: 'Custo por pedido (R$)',
  cpc: 'Custo por visita (R$)',
  fixed: 'Outros custos fixos (R$)',
  hosting: 'Infraestrutura (R$)',
  ai: 'IA (R$)',
};
const valid = (p: Plan) => !!project(p);
type Monthly = { sales: { cents: number }[]; partial: boolean; invalid: number };
export function Scenario({ masked, actualCents }: { masked: boolean; actualCents?: number }) {
  const { orgId, uid, isOwner } = useOrgQueryScope();
  const [to, setTo] = useState(todayBR);
  useEffect(() => {
    const id = window.setInterval(() => setTo(todayBR()), 60000);
    return () => window.clearInterval(id);
  }, []);
  const from = to.slice(0, 8) + '01';
  const report = useQuery({
    queryKey: ['business', orgId, uid, from, to],
    queryFn: ({ signal }) => growthRequest<Monthly>(orgId!, 'business', undefined, { from, to }, signal),
    enabled: !!orgId && isOwner && !masked && actualCents === undefined,
    staleTime: 90000,
    refetchInterval: 180000,
    retry: 1,
  });
  if (masked) return <p className="py-4">Simulação oculta no modo privacidade.</p>;
  if (!orgId || !isOwner) return null;
  const data = report.data;
  const actual =
    actualCents ??
    (!report.isError && data && !data.partial && !data.invalid
      ? data.sales.reduce((n, s) => n + s.cents, 0)
      : undefined);
  return (
    <section className="hub-panel p-5">
      <h2 className="text-lg font-semibold">Simulador de metas mensais</h2>
      <p className="text-sm text-text-muted">
        Compare projeções com a receita comercial do mês. Salvar uma simulação não cria lançamentos.
      </p>
      <LabRecords
        key={orgId}
        orgId={orgId}
        bucket="enterpriseScenarios"
        create={() => ({ ...planDefaults })}
        valid={valid}
      >
        {(p, edit) => {
          const result = project(p);
          return (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {(Object.keys(labels) as (keyof Plan)[]).map((k) => (
                  <label className="text-sm" key={k}>
                    {labels[k]}
                    <input
                      type="number"
                      min={0}
                      step={k === 'days' || k === 'products' ? 1 : 'any'}
                      className={field}
                      value={Number.isFinite(p[k]) ? p[k] : ''}
                      onChange={(e) => edit({ ...p, [k]: e.target.valueAsNumber })}
                    />
                  </label>
                ))}
              </div>
              {!result ? (
                <p role="alert">
                  Revise os valores. Informe meta, ticket e conversão positivos, percentuais até 100, produtos
                  inteiros e de 1 a 31 dias.
                </p>
              ) : (
                <>
                  <div className="hub-metric-grid my-5 sm:grid-cols-2 lg:grid-cols-4" aria-live="polite">
                    <MetricTile
                      label="Pedidos para a meta"
                      value={result.requiredOrders === null ? 'Inviável' : quantity(result.requiredOrders)}
                      note="Após reembolsos"
                    />
                    <MetricTile
                      label="Visitas para a meta"
                      value={result.goalVisits === null ? 'Inviável' : quantity(result.goalVisits)}
                      note={
                        result.goalVisits === null
                          ? 'Reembolso integral'
                          : quantity(Math.ceil(result.goalVisits / p.products)) + ' por produto'
                      }
                    />
                    <MetricTile
                      label="Realizado neste mês"
                      value={actual === undefined ? '—' : brl(actual / 100)}
                      note={
                        actual !== undefined
                          ? percentage(actual / 100 / p.target) + ' da meta'
                          : report.isPending
                            ? 'Consultando…'
                            : 'Dados incompletos ou indisponíveis'
                      }
                    />
                    <MetricTile
                      label="Falta para a meta"
                      value={actual === undefined ? '—' : brl(Math.max(0, p.target - actual / 100))}
                      note="Após devoluções, antes dos custos"
                    />
                  </div>
                  <p className="mb-3 text-sm text-text-muted">
                    O cenário provável parte das vendas diárias informadas. Com as mesmas {quantity(result.visits)}{' '}
                    visitas, variamos a conversão. Taxas incidem sobre o bruto e impostos sobre o valor após
                    reembolsos.
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-sm tabular-nums">
                      <thead>
                        <tr>
                          <th className="text-left">Mês projetado</th>
                          {result.results.map((row) => (
                            <th key={row.name} className="p-3">
                              {row.name}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(
                          [
                            ['Conversão', (x) => percentage(x.rate)],
                            ['Pedidos', (x) => quantity(x.orders)],
                            ['Receita bruta', (x) => brl(x.gross)],
                            ['Reembolsos', (x) => brl(x.refunds)],
                            ['Receita comercial', (x) => brl(x.sales)],
                            ['Diferença da meta', (x) => brl(x.sales - p.target)],
                            ['Taxas', (x) => brl(x.fees)],
                            ['Impostos', (x) => brl(x.taxes)],
                            ['Custo dos pedidos', (x) => brl(x.goods)],
                            ['Tráfego', () => brl(result.advertising)],
                            ['Fixos, IA e infraestrutura', () => brl(result.fixedCosts)],
                            ['Margem', (x) => (x.margin === null ? '—' : percentage(x.margin))],
                            ['Resultado', (x) => brl(x.profit)],
                          ] as [
                            string,
                            (x: NonNullable<ReturnType<typeof project>>['results'][number]) => string,
                          ][]
                        ).map(([label, render]) => (
                          <tr key={label} className="border-t border-text-muted/15">
                            <th className="text-left font-medium">{label}</th>
                            {result.results.map((row) => (
                              <td
                                className={
                                  'whitespace-nowrap p-3 ' +
                                  (label === 'Resultado'
                                    ? row.profit < 0
                                      ? 'text-rose-400'
                                      : 'text-emerald-400'
                                    : '')
                                }
                                key={row.name}
                              >
                                {render(row)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </>
          );
        }}
      </LabRecords>
    </section>
  );
}
