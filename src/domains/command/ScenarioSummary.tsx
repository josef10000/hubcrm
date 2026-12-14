import { useState } from 'react';
import { CalendarRange, Pin, PinOff } from 'lucide-react';
import { action, MetricTile } from './LabRecords';
import { brl, percentage, project, quantity, type Horizon, type Plan } from './laboratory';

const periods = ['day', 'month', 'year'] as const;
const labels = { day: 'Dia', month: 'Mês', year: 'Ano' };

export function HorizonPicker({ value, onChange, days }: {
  value: Horizon;
  onChange: (next: Horizon) => void;
  days: number;
}) {
  return (
    <div className="my-4 border-t border-text-muted/15 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold">
          <CalendarRange size={17} aria-hidden /> Comparar cenários
        </h3>
        <div role="group" aria-label="Período da projeção" className="flex gap-1">
          {periods.map(key => (
            <button type="button" key={key} aria-pressed={value === key} onClick={() => onChange(key)}
              className="rounded-xl px-4 py-2 text-sm font-medium hover:bg-primary-500/10 aria-pressed:bg-primary-500/15 aria-pressed:text-primary-400">
              {labels[key]}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-2 text-sm text-text-muted">
        {value === 'day' && 'Os pedidos representam uma média diária. A meta e as despesas fixas mensais são divididas pelos dias de venda do mês.'}
        {value === 'month' && 'A projeção considera ' + days + ' dias de venda e um mês de despesas fixas.'}
        {value === 'year' && 'O ano simula vendas durante 365 dias, com 12 metas mensais e 12 meses de despesas fixas.'}
      </p>
    </div>
  );
}

function summarize(plan: Plan) {
  const day = project(plan, 'day')?.results[1];
  const month = project(plan)?.results[1];
  const year = project(plan, 'year')?.results[1];
  if (!month || !day) return null;
  return { day, month, year };
}

export function ScenarioSummary({ plan }: { plan: Plan }) {
  const [pinned, setPinned] = useState<ReturnType<typeof summarize>>(null);
  const current = summarize(plan);
  if (!current) return null;
  const {day, month, year} = current;
  return (
    <section aria-label="Projeção de vendas" className="mb-5 border-b border-text-muted/15 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Cenário provável</h3>
        <button type="button" className={action + ' inline-flex items-center gap-2'} onClick={() => setPinned(pinned ? null : current)}>
          {pinned ? <PinOff size={15} aria-hidden /> : <Pin size={15} aria-hidden />}
          {pinned ? 'Remover comparação' : 'Fixar para comparar'}
        </button>
      </div>
      <div className="hub-metric-grid my-3 sm:grid-cols-2 lg:grid-cols-4" aria-live="polite">
        <MetricTile label="Bruto diário" value={brl(day.gross)} note={quantity(day.orders) + ' pedidos em média'} />
        <MetricTile label="Bruto mensal" value={brl(month.gross)} note={quantity(plan.days) + ' dias de venda'} />
        <MetricTile label="Bruto anual" value={year ? brl(year.gross) : '—'} note={year ? '365 dias de venda' : 'Acima do limite de cálculo'} />
        <MetricTile label="Resultado mensal" value={brl(month.profit)} note={month.margin === null ? 'Sem receita líquida' : 'Margem de ' + percentage(month.margin)} />
      </div>
      {pinned && (
        <div className="space-y-2 text-sm" aria-live="polite">
          <p className="text-text-muted">Ajuste os campos deste registro para comparar com os valores fixados. A referência vale até sair dele.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {(['gross','profit'] as const).map(key => {
              const delta = Math.round((month[key] - pinned.month[key]) * 100) / 100;
              return <p key={key} className="tabular-nums">
                {key === 'gross' ? 'Bruto mensal' : 'Resultado mensal'} de {brl(pinned.month[key])}
                <strong className="ml-2">{delta === 0 ? 'Sem alteração' : (delta > 0 ? '+' : '') + brl(delta)}</strong>
              </p>;
            })}
          </div>
        </div>
      )}
      <p className="mt-2 text-xs text-text-muted">
        O ano pressupõe vendas todos os dias. O resultado considera apenas os custos informados.
      </p>
    </section>
  );
}
