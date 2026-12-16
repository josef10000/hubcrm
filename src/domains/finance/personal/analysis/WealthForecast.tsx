import { useState, useEffect, useRef } from 'react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { money, parseMoney, today } from '../ledger';
import { numberForInput, reportControl, reportHeading } from './analysisUtils';
import type { ReportSettings } from './analysisData';

const paths = [
  { label: 'Conservador', color: '#fbbf24', spread: -2 },
  { label: 'Base', color: 'var(--primary-400)', spread: 0 },
  { label: 'Otimista', color: '#34d399', spread: 2 },
];

type Props = { uid: string; discreet: boolean; period: string; worth: number; settings: ReportSettings };
export function WealthForecast(props: Props) {
  const privacy = useHubPrivacy();
  if (privacy || props.discreet) return <p className="mt-4 text-sm">Projeção patrimonial · ****</p>;
  return <Projection key={props.uid + props.period} {...props} />;
}

function Projection({ uid, period, worth, settings }: Props) {
  const [years, setYears] = useState(30);
  const [contribution, setContribution] = useState(numberForInput(settings.monthlyContributionCents));
  const [rate, setRate] = useState(settings.annualRealReturnPercent);
  const [spread, setSpread] = useState(2);
  const [erasing, setErasing] = useState(false);
  const [failure, setFailure] = useState(false);
  const key = 'hub.wealth.v1:' + uid;
  const [history, setHistory] = useState<Record<string, number> | null>(() => {
    try {
      const data = JSON.parse(localStorage.getItem(key) ?? 'null');
      if (
        data &&
        typeof data === 'object' &&
        !Array.isArray(data) &&
        Object.entries(data).every(([d, n]) => /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isSafeInteger(n))
      )
        return data;
    } catch {
      return null;
    }
    return null;
  });
  const day = today();
  const enabled = history !== null;
  useEffect(() => {
    if (!enabled || !uid || day.slice(0, 7) !== period || !Number.isSafeInteger(worth)) return;
    setHistory((old) =>
      old && old[day] !== worth
        ? Object.fromEntries(
            Object.entries({ ...old, [day]: worth })
              .sort(([a], [b]) => b.localeCompare(a))
              .slice(0, 1826),
          )
        : old,
    );
  }, [day, period, worth, enabled, uid]);
  useEffect(() => {
    if (!history) return;
    try {
      localStorage.setItem(key, JSON.stringify(history));
      setFailure(false);
    } catch {
      setFailure(true);
    }
  }, [key, history]);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (location.hash === '#wealth') ref.current?.scrollIntoView({ block: 'start' });
  }, []);
  const cents = parseMoney(contribution);
  const scenarios = paths.map((path) => ({ ...path, rate: rate + (path.spread * spread) / 2 }));
  const series = Array.from({ length: years + 1 }, (_, year) => {
    const row: Record<string, number> = { year };
    for (const path of scenarios) {
      const factor = Math.pow(1 + path.rate / 100, year);
      const monthly = Math.pow(1 + path.rate / 100, 1 / 12) - 1;
      row[path.label] = Math.round(worth * factor + (cents ?? 0) * (monthly ? (factor - 1) / monthly : year * 12));
    }
    return row;
  });
  const valid =
    cents !== null && cents >= 0 && series.every((row) => Object.values(row).every(Number.isSafeInteger));
  return (
    <section id="wealth" ref={ref} className="mt-6 space-y-4 border-t border-current/10 pt-5">
      <h3 className={reportHeading}>Projeção patrimonial</h3>
      <p className="text-xs text-text-muted">
        Simulação em reais de hoje com base em {period.split('-').reverse().join('/')}. Considera retorno real
        constante sobre o patrimônio líquido inteiro e aportes ao fim de cada mês. Não inclui novos financiamentos
        nem retiradas.
      </p>
      <div className="grid gap-4 text-sm sm:grid-cols-2 xl:grid-cols-4">
        <label>
          Aporte mensal (R$)
          <input
            className={reportControl}
            inputMode="decimal"
            value={contribution}
            onChange={(e) => setContribution(e.target.value)}
          />
        </label>
        <label>
          Horizonte · {years} {years === 1 ? 'ano' : 'anos'}
          <input
            className="block w-full accent-primary-500"
            type="range"
            min={1}
            max={30}
            value={years}
            onChange={(e) => setYears(+e.target.value)}
          />
        </label>
        <label>
          Retorno anual · {rate}%
          <input
            className="block w-full accent-primary-500"
            type="range"
            min={-30}
            max={40}
            step={0.1}
            value={rate}
            onChange={(e) => setRate(+e.target.value)}
          />
        </label>
        <label>
          Variação · ±{spread} p.p.
          <input
            className="block w-full accent-primary-500"
            type="range"
            min={0}
            max={10}
            step={0.5}
            value={spread}
            onChange={(e) => setSpread(+e.target.value)}
          />
        </label>
      </div>
      {worth < 0 ? (
        <p>O patrimônio líquido atual está negativo. Revise as dívidas antes de simular rendimentos.</p>
      ) : !valid ? (
        <p role="alert">Confira o valor do aporte e reduza os parâmetros da projeção.</p>
      ) : (
        <>
          <dl className="hub-metric-grid grid sm:grid-cols-3">
            {scenarios.map((path) => (
              <div key={path.label} className="hub-metric-tile">
                <dt data-hub-metric-label style={{ color: path.color }}>
                  {path.label} · {path.rate.toFixed(1)}%
                </dt>
                <dd data-hub-metric-value>{money(series[years][path.label])}</dd>
              </div>
            ))}
          </dl>
          <div className="h-56">
            <ResponsiveContainer minWidth={0} width="100%" height="100%">
              <LineChart data={series}>
                <XAxis dataKey="year" fontSize={11} tickFormatter={(n) => '+' + n + 'a'} />
                <YAxis
                  width={62}
                  fontSize={11}
                  tickFormatter={(n) => new Intl.NumberFormat('pt-BR', { notation: 'compact' }).format(n / 100)}
                />
                <Tooltip
                  formatter={(n) => money(Number(n))}
                  labelFormatter={(n) => 'Ano ' + n}
                  contentStyle={{ background: 'var(--surface-elevated)', borderRadius: 12 }}
                />
                {scenarios.map((path) => (
                  <Line
                    key={path.label}
                    dataKey={path.label}
                    stroke={path.color}
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
      <details className="space-y-2 text-sm">
        <summary className="cursor-pointer">Histórico privado neste dispositivo</summary>
        <p className="text-xs text-text-muted">
          Ao ativar, o último patrimônio estimado para o mês atual fica registrado por dia de consulta neste
          navegador, por até 1.826 registros. Os dados locais não são criptografados. A simulação não altera o
          histórico.
        </p>
        {failure && <p role="alert">Não foi possível atualizar o histórico local.</p>}
        {history ? (
          <>
            <div className="max-h-48 overflow-auto">
              {Object.entries(history).map(([d, n]) => (
                <p key={d} className="flex justify-between py-1">
                  <span>{d.split('-').reverse().join('/')}</span>
                  <b>{money(n)}</b>
                </p>
              ))}
            </div>
            {erasing ? (
              <div className="space-y-2">
                <p>Apagar todo o histórico local e desativar novos registros?</p>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setErasing(false)}>
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="text-rose-400"
                    onClick={() => {
                      try {
                        localStorage.removeItem(key);
                        setHistory(null);
                        setFailure(false);
                        setErasing(false);
                      } catch {
                        setFailure(true);
                      }
                    }}
                  >
                    Confirmar exclusão
                  </button>
                </div>
              </div>
            ) : (
              <button className="text-rose-400" type="button" onClick={() => setErasing(true)}>
                Desativar e apagar histórico
              </button>
            )}
          </>
        ) : (
          <button className="text-primary-400" type="button" onClick={() => setHistory({})}>
            Ativar histórico local
          </button>
        )}
      </details>
    </section>
  );
}
