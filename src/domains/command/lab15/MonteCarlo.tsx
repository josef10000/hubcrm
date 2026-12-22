import { useEffect, useState } from 'react';
import { brl, percentage, type Plan } from '../laboratory';
import { assumptions, type forecast } from './model';
const controls = {
  cash: ['Caixa inicial (R$)', 0, 1e9],
  growth: ['Crescimento mensal (%)', -100, 100],
  loss: ['Tráfego perdido (%)', 0, 100],
  ads: ['CPC em % do atual', 0, 500],
  extra: ['Custo mensal adicional (R$)', 0, 1e7],
  reinvest: ['Lucro em mídia no mês seguinte (%)', 0, 100],
  months: ['Meses', 1, 36],
  launches: ['Novos produtos por mês', 0, 500],
} as const;
type Result = ReturnType<typeof forecast>;
export default function MonteCarlo({ plan }: { plan: Plan }) {
  const [settings, set] = useState(assumptions);
  const [run, start] = useState('');
  const [result, finish] = useState<Result | null>();
  const input = JSON.stringify({ plan, settings });
  const keys = Object.keys(controls) as (keyof typeof controls)[];
  const valid =
    keys.every(
      (k) =>
        settings[k] >= controls[k][1] &&
        settings[k] <= controls[k][2] &&
        (!['months', 'launches'].includes(k) || Number.isInteger(settings[k])),
    ) &&
    (!settings.reinvest || plan.cpc * settings.ads > 0);
  useEffect(() => {
    if (!run || run !== input) return;
    let worker: Worker;
    try {
      worker = new Worker(new URL('./monte.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (e) => {
        finish(e.data);
        worker.terminate();
      };
      worker.onerror = () => {
        finish(null);
        worker.terminate();
      };
      worker.postMessage(JSON.parse(run));
    } catch {
      finish(null);
    }
    return () => worker?.terminate();
  }, [run, input]);
  return (
    <details className="hub-panel space-y-4 p-4 text-sm">
      <summary className="cursor-pointer font-semibold">Monte Carlo · caixa e risco</summary>
      <p>
        Mil trajetórias locais com conversão mensal uniforme dentro da variação do plano. O cenário base repete
        o plano atual. Na crise, o CPC do cenário dobra e a perda de tráfego sobe 25 pontos. As probabilidades
        dependem dessas hipóteses.
      </p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {keys.map((k) => (
          <label className="flex flex-col justify-between gap-2" key={k}>
            {controls[k][0]}
            <input
              className="w-full rounded-xl p-2"
              type="number"
              min={controls[k][1]}
              max={controls[k][2]}
              value={settings[k]}
              onChange={(e) => set({ ...settings, [k]: Number(e.target.value) })}
            />
          </label>
        ))}
      </div>
      {!valid && (
        <p role="alert">Revise os limites. Reinvestimento exige CPC positivo e períodos e produtos inteiros.</p>
      )}
      <button
        type="button"
        disabled={!valid || (run === input && result === undefined)}
        onClick={() => {
          if (run !== input) {
            finish(undefined);
            start(input);
          }
        }}
        className="rounded-xl bg-primary-500/15 px-4 py-2 text-primary-400"
      >
        Simular estratégias
      </button>
      {run === input &&
        (result === undefined ? (
          <p role="status">Calculando…</p>
        ) : result === null ? (
          <p role="alert">Cálculo indisponível. Reduza os valores ou o horizonte.</p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <p>
                Meta de receita no último mês <strong>{percentage(result.goal)}</strong>
              </p>
              <p>
                Caixa negativo em algum mês <strong>{percentage(result.risk)}</strong>
              </p>
            </div>
            <p>
              Caixa final entre os percentis 10 e 90 · {brl(result.p10)} a {brl(result.p90)} · mediana{' '}
              {brl(result.median)}
            </p>
            <p>Impacto isolado no saldo final</p>
            {result.sensitivity.map(([name, value]) => (
              <p key={name}>
                {name} · {brl(value)}
              </p>
            ))}
            <div className="overflow-auto">
              <table className="w-full whitespace-nowrap text-left">
                <caption>Trajetórias de caixa com conversão central</caption>
                <thead>
                  <tr>
                    <th>Mês</th>
                    <th>Base</th>
                    <th>Estratégia</th>
                    <th>Crise</th>
                  </tr>
                </thead>
                <tbody>
                  {result.result.curve.map((_, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      {[result.baseline, result.result, result.stress].map((s, j) => (
                        <td key={j} className={'py-1 pr-4 ' + (s.curve[i].balance < 0 ? 'text-rose-400' : '')}>
                          {brl(s.curve[i].balance)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ))}
    </details>
  );
}
