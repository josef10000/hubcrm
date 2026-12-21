import { useState } from 'react';
import { project, brl, type Plan } from '../laboratory';

export default function Future({ plan }: { plan: Plan }) {
  const [growth, setGrowth] = useState(10);
  const [inflation, setInflation] = useState(5);
  const [years, setYears] = useState(5);
  const series = Array.from({ length: years }, (_, i) => {
    const factor = (1 + inflation / 100) ** i;
    return project(
      {
        ...plan,
        daily: plan.daily * (1 + growth / 100) ** i,
        unit: plan.unit * factor,
        cpc: plan.cpc * factor,
        fixed: plan.fixed * factor,
        hosting: plan.hosting * factor,
        ai: plan.ai * factor,
      },
      'year',
    );
  });
  const values = series.flatMap((s) => s?.results.map((r) => r.profit) || []);
  const min = Math.min(...values, 0),
    max = Math.max(...values, 1);
  const y = (value: number) => 114 - (108 * (value - min)) / (max - min);
  const colors = ['#fb7185', '#22d3ee', '#34d399'];
  return (
    <details className="hub-panel space-y-4 p-4 text-sm">
      <summary className="cursor-pointer font-semibold">Projeção de longo prazo</summary>
      <p>
        Primeiro ano com o plano atual. A partir do segundo, variam o volume e os custos. Preço constante, 365
        dias de operação por ano. Ajustes temporários.
      </p>
      <div className="flex flex-wrap gap-5">
        <label>
          Anos · {years}
          <input
            className="block"
            type="range"
            min="2"
            max="10"
            value={years}
            onChange={(e) => setYears(+e.target.value)}
          />
        </label>
        <label>
          Volume anual · {growth}%
          <input
            className="block"
            type="range"
            min="-50"
            max="100"
            value={growth}
            onChange={(e) => setGrowth(+e.target.value)}
          />
        </label>
        <label>
          Custos anuais · {inflation}%
          <input
            className="block"
            type="range"
            min="0"
            max="40"
            value={inflation}
            onChange={(e) => setInflation(+e.target.value)}
          />
        </label>
      </div>
      {series.some((s) => !s) ? (
        <p role="alert">Reduza o horizonte ou os valores.</p>
      ) : (
        <>
          <svg aria-hidden viewBox="0 0 500 120" className="w-full max-w-3xl">
            <path d={'M4 ' + y(0) + ' H496'} stroke="currentColor" strokeDasharray="4 6" opacity=".4" />
            {colors.map((color, j) => (
              <polyline
                key={color}
                points={series
                  .map((s, i) => [4 + (i * 492) / (years - 1), y(s!.results[j].profit)].join(','))
                  .join(' ')}
                fill="none"
                stroke={color}
                strokeWidth="2"
              />
            ))}
          </svg>
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-left">
              <caption>Lucro anual estimado</caption>
              <thead>
                <tr>
                  <th>Ano</th>
                  {series[0]!.results.map((r, i) => (
                    <th key={i} className="p-2" style={{ color: colors[i] }}>
                      {r.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {series.map((s, i) => (
                  <tr key={i}>
                    <th>{i + 1}</th>
                    {s!.results.map((r) => (
                      <td key={r.name} className="p-2">
                        {brl(r.profit)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </details>
  );
}
