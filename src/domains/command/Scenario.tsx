import {Expansion} from './intelligence26/Expansion'
import MonteCarlo from './lab15/MonteCarlo';
import Future from './strategy14/Future';
import { useQuery } from '@tanstack/react-query';
import { ScenarioSummary, HorizonPicker } from './ScenarioSummary';
import { OperationalIndependence } from './OperationalIndependence';
import { useState, useEffect } from 'react';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { growthRequest } from '@/shared/growth/growthApi';
import { LabRecords, MetricTile, field } from './LabRecords';
import { planDefaults, project, effectivePlan, brl, percentage, quantity, todayBR, type Plan, type Horizon } from './laboratory';

const labels: Record<keyof typeof planDefaults, string> = {
  target: 'Meta de receita (R$)',
  price: 'Ticket médio (R$)',
  products: 'Produtos',
  daily: 'Vendas diárias por produto',
  days: 'Dias de venda no mês',
  conversion: 'Conversão (%)',
  variation: 'Variação relativa da conversão (±%)',
  returns: 'Reembolsos (%)',
  fee: 'Taxas (%)',
  tax: 'Impostos (%)',
  unit: 'Custo por pedido (R$)',
  cpc: 'Custo por visita (R$)',
  fixed: 'Outros fixos mensais (R$)',
  hosting: 'Infraestrutura mensal (R$)',
  ai: 'IA mensal (R$)',
};
const valid = (p: Plan) => !!project(p);
type Monthly = { sales: { cents: number }[]; partial: boolean; invalid: number };
export function Scenario({ masked, actualCents }: { masked: boolean; actualCents?: number }) {
  const { orgId, uid, isOwner } = useOrgQueryScope();
  const [horizon, setHorizon] = useState<Horizon>('month');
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
        key={uid + ':' + orgId}
        orgId={orgId}
        bucket="enterpriseScenarios"
        create={(): Plan => ({ ...planDefaults })}
        valid={valid}
      >
        {(p, edit) => {
          const result = project(p);
          const period = horizon === 'month' ? result : project(p, horizon);
          const mix = Array.isArray(p.mix) ? p.mix : [];
          const effective = effectivePlan(p);
          const updateLine = (index: number, changes: Partial<(typeof mix)[number]>) => edit({ ...p, mix: mix.map((line, i) => i === index ? { ...line, ...changes } : line) });
          return (
            <>
              <ScenarioSummary plan={p} />
              <Expansion plan={p} actual={actual}/>
              <div className="mb-5 border-b border-text-muted/15 pb-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><h3 className="font-semibold">Composição por produto</h3><p className="text-sm text-text-muted">Opcional. Adicione até 50 produtos com preços e custos diferentes. As taxas gerais abaixo são hipóteses comuns a todos.</p></div>
                  <button type="button" className="hub-button" disabled={mix.length >= 50} onClick={() => edit({ ...p, mix: [...mix, { name: `Produto ${mix.length + 1}`, price: p.price, daily: p.daily, unit: p.unit }] })}>Adicionar produto</button>
                </div>
                {mix.length > 0 && <div className="mt-3 space-y-2">{mix.map((line, index) => <div key={index} className="grid gap-2 rounded-xl border border-text-muted/15 p-3 sm:grid-cols-[minmax(8rem,1fr)_repeat(3,minmax(6rem,.65fr))_auto]">
                  <label className="text-xs">Produto<input className={field} value={line.name} onChange={e => updateLine(index, { name: e.target.value })} /></label>
                  {([['price', 'Preço (R$)'], ['daily', 'Vendas/dia'], ['unit', 'Custo/pedido (R$)']] as const).map(([key, label]) => <label key={key} className="text-xs">{label}<input className={field} type="number" min={0} step="any" value={Number.isFinite(line[key]) ? line[key] : ''} onChange={e => updateLine(index, { [key]: e.target.valueAsNumber })} /></label>)}
                  <button type="button" className="hub-button self-end" aria-label={`Remover ${line.name}`} onClick={() => edit({ ...p, mix: mix.filter((_, i) => i !== index) })}>Remover</button>
                </div>)}<p className="text-sm text-text-muted">Mix estimado de {quantity(effective?.daily || 0)} vendas por dia, ticket ponderado {brl(effective?.price || 0)}. Os campos Produtos, Vendas diárias, Ticket e Custo por pedido abaixo ficam como referência para quando o mix estiver vazio.</p></div>}
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {(Object.keys(labels) as (keyof typeof planDefaults)[]).map((k) => (
                  <label className="text-sm" key={k}>
                    {labels[k]}
                    <input
                      type="number"
                      min={0}
                      disabled={mix.length > 0 && ['products','daily','price','unit'].includes(k)}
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
                          : quantity(Math.ceil(result.goalVisits / (mix.length || p.products))) + ' por produto, média'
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
                  {effective && <MonteCarlo plan={effective}/>}
                  {effective && <Future plan={effective}/>}
                  <HorizonPicker value={horizon} onChange={setHorizon} days={p.days} />
                  {period ? <ProjectionTable period={period} /> : (
                    <p role="alert">Os valores excedem o limite de cálculo para este período.</p>
                  )}
                </>
              )}
            </>
          );
        }}
      </LabRecords>
      <OperationalIndependence orgId={orgId} masked={masked} />
    </section>
  );
}

function ProjectionTable({ period }: { period: NonNullable<ReturnType<typeof project>> }) {
  return (
    <>
      <p className="mb-3 text-sm text-text-muted">
        O cenário provável parte das vendas diárias informadas e do mix quando preenchido. São hipóteses, não previsão garantida. Com as mesmas {quantity(period.visits)}{' '}
        visitas, variamos a conversão. Taxas incidem sobre o bruto e impostos sobre o valor após
        reembolsos.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-right text-sm tabular-nums">
          <thead>
            <tr>
              <th className="text-left">{quantity(period.sellingDays)} {period.sellingDays === 1 ? 'dia' : 'dias'}</th>
              {period.results.map((row) => (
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
                ['Diferença da meta', (x) => brl(x.sales - period.periodTarget)],
                ['Taxas', (x) => brl(x.fees)],
                ['Impostos', (x) => brl(x.taxes)],
                ['Custo dos pedidos', (x) => brl(x.goods)],
                ['Tráfego', () => brl(period.advertising)],
                ['Fixos, IA e infraestrutura', () => brl(period.fixedCosts)],
                ['Custo de tráfego por venda', (x) => x.orders ? brl(period.advertising / x.orders) : '—'],
                ['Margem', (x) => (x.margin === null ? '—' : percentage(x.margin))],
                ['Resultado', (x) => brl(x.profit)],
              ] as [
                string,
                (x: NonNullable<ReturnType<typeof project>>['results'][number]) => string,
              ][]
            ).map(([label, render]) => (
              <tr key={label} className="border-t border-text-muted/15">
                <th className="text-left font-medium">{label}</th>
                {period.results.map((row) => (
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
  );
}
