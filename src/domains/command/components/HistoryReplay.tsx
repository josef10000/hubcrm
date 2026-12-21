import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { currency, type Intelligence } from '@/shared/intelligence';

type Days = NonNullable<Intelligence['daily']>;

export function HistoryReplay({ days, select }: { days: Days; select: (day: string) => void }) {
  const [running, setRunning] = useState(false);
  const [index, setIndex] = useState(0);
  const cursor = Math.min(index, days.length - 1);
  const last = days.length - 1;
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      if (cursor >= last) {
        setRunning(false);
        return;
      }
      setIndex(cursor + 1);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [running, cursor, last]);
  const day = days[cursor];
  const cumulative = days.slice(0, cursor + 1);
  const products = new Set(cumulative.flatMap((row) => row.products));
  const orders = cumulative.reduce((n, row) => n + row.orders, 0);
  const peak = Math.max(1, ...days.map((row) => row.orders));
  const towers = cumulative.slice(-15);
  return (
    <details
      onToggle={(event) => {
        if (!event.currentTarget.open) setRunning(false);
      }}
    >
      <summary className="cursor-pointer text-sm text-primary-400">Rever o período · Cidade de vendas</summary>
      <div className="mt-3 grid items-center gap-4 text-sm md:grid-cols-2">
        <div>
          <svg className="w-full text-primary-400" viewBox="0 0 300 102" aria-hidden="true">
            <path d="M0 99H300" stroke="currentColor" opacity=".35" />
            {towers.map((row, i) => {
              const h = Math.round((90 * row.orders) / peak);
              const x = i * 20 + 3,
                y = 99 - h;
              return (
                <g key={row.day} opacity={row === day ? 1 : 0.5}>
                  <rect x={x} y={y} width="16" height={h} rx="1" fill="currentColor" />
                  <rect x={x + 11} y={y} width="5" height={h} fill="#000" opacity=".22" />
                  {Array.from({ length: Math.floor(h / 8) }, (_, n) => (
                    <path
                      key={n}
                      d={`M${x + 2} ${94 - 8 * n}h3m2 0h3`}
                      stroke="var(--surface-bg)"
                      strokeWidth="3"
                    />
                  ))}
                  <path d={`M${x} 99h16`} stroke="currentColor" strokeWidth="2" />
                </g>
              );
            })}
          </svg>
          <p className="text-xs text-text-muted">
            Ilustração dos últimos 15 dias exibidos. Cada prédio representa as vendas de um dia, em ordem
            cronológica. A maior altura é o pico do período.
          </p>
        </div>
        <div className="space-y-2">
          <strong>
            {day.day.split('-').reverse().join('/')} · {currency(day.cents)} · {day.orders} vendas
          </strong>
          <p className="break-words">{day.products.join(' · ') || 'Sem produto identificado no dia'}</p>
          <p className="text-xs text-text-muted">
            Acumulado de {orders} vendas e {products.size} nomes de produto observados, com até dez nomes por
            dia.
          </p>
          <input
            type="range"
            min={0}
            max={last}
            value={cursor}
            aria-label="Dia da reprodução"
            aria-valuetext={day.day}
            className="w-full"
            onChange={(event) => {
              setRunning(false);
              setIndex(Number(event.target.value));
            }}
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="flex items-center gap-2 py-2 text-primary-400"
              onClick={() => {
                if (cursor === last && !running) setIndex(0);
                setRunning(!running);
              }}
            >
              {running ? <Pause size={14} /> : cursor === last ? <RotateCcw size={14} /> : <Play size={14} />}
              {running ? 'Pausar' : cursor === last ? 'Rever' : 'Reproduzir'}
            </button>
            <button
              type="button"
              className="py-2"
              onClick={() => {
                setRunning(false);
                select(day.day);
              }}
            >
              Abrir dia no arquivo ↑
            </button>
          </div>
        </div>
      </div>
    </details>
  );
}
