import {HubSelect} from '@/shared/components/HubSelect';
import { HistoryReplay } from './components/HistoryReplay';
import { useState } from 'react';
import { currency, type Intelligence } from '@/shared/intelligence';

export function HistoryChart({
  data,
  selected,
  select,
}: {
  data: Intelligence;
  selected: string;
  select: (day: string) => void;
}) {
  const [metric, setMetric] = useState<'cents' | 'orders' | 'sessions'>('cents');
  const [compare,change]=useState('')
  const days = data.daily;
  if (!days?.length) return null;
  const peak = Math.max(1, ...days.map((row) => row[metric]));
  const current = days.find((row) => row.day === selected);
  const prior=days.find(d=>d.day===compare)
  const date = (day: string) => day.slice(5).split('-').reverse().join('/');
  return (
    <section className="hub-panel space-y-4 p-5" aria-label="Máquina do tempo">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">Máquina do tempo</h3>
        <div className="flex gap-1 text-sm">
          {(
            [
              ['cents', 'Receita'],
              ['orders', 'Vendas'],
              ['sessions', 'Sessões'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className="rounded-xl px-3 py-2 aria-pressed:bg-primary-500/15 aria-pressed:text-primary-400"
              aria-pressed={metric === key}
              onClick={() => setMetric(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </header>
      {days.length > 1 && <HistoryReplay key={days[0].day + data.to} days={days} select={select} />}
      <div className="overflow-x-auto">
        <div className="flex h-32 gap-1" style={{ minWidth: days.length * 32 }}>
          {days.map((row) => {
            const unavailable = metric === 'sessions' && !row.trafficRecorded;
            const title =
              date(row.day) +
              ' · ' +
              (unavailable
                ? 'Sem tráfego registrado'
                : metric === 'cents'
                  ? currency(row.cents)
                  : row[metric]);
            return (
              <button
                type="button"
                key={row.day}
                onClick={() => select(row.day === selected ? '' : row.day)}
                aria-label={title}
                title={title}
                aria-pressed={row.day === selected}
                className="flex flex-1 flex-col items-center justify-end gap-2 rounded-lg hover:bg-current/5 aria-pressed:bg-primary-500/10"
              >
                <span className="flex h-24 w-full items-end justify-center">
                  <span
                    className="w-3/4 max-w-14 rounded-t bg-primary-400 transition-all motion-reduce:transition-none"
                    style={{
                      height: Math.max(2, (96 * row[metric]) / peak),
                      opacity: row[metric] ? (selected && row.day !== selected ? 0.35 : 1) : 0.18,
                    }}
                  />
                </span>
                <span className="text-xs tabular-nums">{row.day.slice(-2)}</span>
              </button>
            );
          })}
        </div>
      </div>
      {current&&<div className="flex flex-wrap items-center gap-3 text-sm">
        <label>Comparar com <HubSelect value={compare} onChange={e=>change(e.target.value)}><option value="">Escolha outro dia</option>{days.filter(d=>d.day!==current.day).map(d=><option key={d.day} value={d.day}>{d.day}</option>)}</HubSelect></label>
        {prior&&prior!==current&&<><span>Receita · {currency(current.cents-prior.cents)}</span><span>Pedidos · {current.orders-prior.orders}</span>
        <span>Sessões · {current.trafficRecorded&&prior.trafficRecorded?current.sessions-prior.sessions:'sem cobertura'}</span>
        <span>Estornos · {current.refunds-prior.refunds}</span></>}
      </div>}
      {current ? (
        <div aria-live="polite" className="space-y-2 text-sm">
          <strong>
            {date(current.day)} · {currency(current.cents)} · {current.orders} vendas
          </strong>
          <p>
            {current.trafficRecorded
              ? current.sessions + ' sessões · ' + current.checkouts + ' checkouts iniciados'
              : 'Sem tráfego registrado'}{' '}
            · {current.refunds} estornos ou devoluções
          </p>
          {current.products.length > 0 && (
            <p className="text-text-muted">Produtos vendidos (até dez) · {current.products.join(' · ')}</p>
          )}
          <button className="text-primary-400" onClick={() => select('')}>
            Mostrar todos os dias
          </button>
        </div>
      ) : (
        <p className="text-sm text-text-muted">
          Escolha uma barra para consultar o dia e filtrar os eventos. Os totais do período permanecem abaixo.
        </p>
      )}
    </section>
  );
}
