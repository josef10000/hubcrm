import { useMemo, useState } from 'react';
import type { FunnelBlueprint } from '@/types';
import { simulateFunnelTraffic } from '../simulation';
const money = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export function Sensitivity17({ funnel, reach }: { funnel: FunnelBlueprint; reach: number }) {
  const [input, set] = useState<number>();
  const [node, choose] = useState('');
  const [delta, tune] = useState(1);
  const visits = input ?? Math.max(0, reach || 100000);
  const view = useMemo(() => {
    const base = simulateFunnelTraffic(funnel, visits);
    const rows = funnel.nodes
      .filter((n) => base.trafficMap[n.id] > 0 && (n.conversionRate ?? 0) < 100)
      .map((n) => {
        const change = Math.min(delta, 100 - (n.conversionRate ?? 0));
        const result = simulateFunnelTraffic(
          {
            ...funnel,
            nodes: funnel.nodes.map((i) =>
              i.id === n.id ? { ...n, conversionRate: (n.conversionRate ?? 0) + change } : i,
            ),
          },
          visits,
        );
        return {
          id: n.id,
          label: n.label,
          change,
          net: result.netProfit - base.netProfit,
          revenue: result.totalRevenue,
          rate: n.conversionRate ?? 0,
          traffic: base.trafficMap[n.id],
        };
      })
      .sort((a, b) => b.net - a.net);
    return { base, rows };
  }, [funnel, visits, delta]);
  const current = view.rows.find((r) => r.id === node) || view.rows[0];
  return (
    <div className="my-3 grid gap-3">
      <strong>Qual etapa vale otimizar?</strong>
      <label>
        Visitantes simulados
        <input
          className="w-full rounded-lg border border-current/20 bg-transparent p-2"
          type="number"
          min={0}
          max={1e9}
          value={visits}
          onChange={(e) => set(Math.round(Math.max(0, Math.min(1e9, +e.target.value))))}
        />
      </label>
      <label>
        Ganho de conversão · {delta} p.p.
        <input
          className="w-full"
          type="range"
          min={0.1}
          step={0.1}
          max={10}
          value={delta}
          onChange={(e) => tune(+e.target.value)}
        />
      </label>
      {current ? (
        <>
          <p>
            {current.label} · {current.rate}% → {+(current.rate + current.change).toFixed(2)}% ·{' '}
            {Math.round(current.traffic)} visitas
          </p>
          <p>
            Receita {money(view.base.totalRevenue)} → {money(current.revenue)}
          </p>
          <div className="max-h-52 space-y-1 overflow-auto">
            {view.rows.map((r) => (
              <button
                key={r.id}
                type="button"
                className="block w-full rounded-lg p-2 text-left aria-pressed:bg-primary-500/15"
                aria-pressed={r === current}
                onClick={() => choose(r.id)}
              >
                {r.label} · {money(r.net)}
                <progress
                  className="block w-full"
                  max={Math.max(1, view.rows[0].net)}
                  value={Math.max(0, r.net)}
                />
              </button>
            ))}
          </div>
        </>
      ) : (
        <p>Conecte uma fonte de tráfego a uma etapa com conversão abaixo de 100%.</p>
      )}
      <p>
        Variação após mídia, uma etapa por vez. O funil original não muda.{' '}
        {view.base.skippedEdges > 0 ? 'Retornos e conexões inválidas foram ignorados.' : ''}
      </p>
    </div>
  );
}
