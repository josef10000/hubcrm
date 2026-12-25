import { useMemo, useState } from 'react';
import type { Transaction, Offer } from '@/types';
import { PrivateMoney } from '@/shared/components/PrivateValues';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { HubSelect } from '@/shared/components/HubSelect';
import { Button } from '@shared/design-system';
import { today, shiftMonth } from '../personal/ledger';
import { ChevronDown, ListFilter } from 'lucide-react';

const dimensions = { product: 'Produto', niche: 'Nicho', category: 'Categoria' } as const;
const metrics = { income: 'Receitas', expense: 'Despesas', result: 'Resultado' } as const;
type Dimension = keyof typeof dimensions;
type Metric = keyof typeof metrics;
type Row = {
  transaction: Transaction;
  product: string;
  niche: string;
  category: string;
  date: string;
  amount: number;
};

function details(transactions: Transaction[], offers: Offer[]): Row[] {
  const registry = new Map(offers.map((item) => [item.id, item]));
  return transactions.flatMap((transaction) => {
    if (
      String(transaction.status).toUpperCase() !== 'PAID' ||
      !['INCOME', 'EXPENSE'].includes(transaction.type)
    )
      return [];
    const date = new Date(transaction.paymentDate ?? transaction.date);
    if (!Number.isFinite(date.getTime())) return [];
    const product = transaction.offerId ? registry.get(transaction.offerId) : undefined;
    return [
      {
        transaction,
        date: date.toISOString().slice(0, 10),
        amount: Math.round((Number(transaction.amount) || 0) * 100),
        product: product?.name || 'Sem produto vinculado',
        niche: product?.productConfig?.businessNiche?.trim() || 'Sem nicho vinculado',
        category: transaction.categoryName || 'Sem categoria',
      },
    ];
  });
}

function sum(rows: Row[], key: Metric) {
  return (
    rows.reduce((acc, row) => {
      const income = row.transaction.type === 'INCOME';
      if (key === 'result') return acc + (income ? row.amount : -row.amount);
      return key === (income ? 'income' : 'expense') ? acc + row.amount : acc;
    }, 0) / 100
  );
}

export function BusinessReview({ transactions, offers }: { transactions: Transaction[]; offers: Offer[] }) {
  const hidden = useHubPrivacy();
  const [month, setMonth] = useState(() => today().slice(0, 7));
  const [metric, setMetric] = useState<Metric>('result');
  const [dimension, setDimension] = useState<Dimension>('product');
  const [accounting, setAccounting] = useState(false);
  const [expanded, expand] = useState(false);
  const [query, search] = useState('');
  const [sort, sortBy] = useState<'date' | 'amount'>('date');
  const [limit, more] = useState(12);
  const rows = useMemo(() => details(transactions, offers), [transactions, offers]);
  if (hidden)
    return <p className="mb-4 text-sm text-text-muted">Comparativo mensal oculto pelo modo privacidade.</p>;
  const previous = month === '1900-01' ? '' : shiftMonth(month, -1);
  const current = rows.filter((row) => row.date.startsWith(month));
  const before = previous ? rows.filter((row) => row.date.startsWith(previous)) : [];
  const selected = current.filter(
    (row) =>
      (metric === 'result' || row.transaction.type === metric.toUpperCase()) &&
      [row.transaction.description, row.product, row.niche, row.category]
        .join(' ')
        .toLocaleLowerCase('pt-BR')
        .includes(query.trim().toLocaleLowerCase('pt-BR')),
  );
  const groups = new Map<string, Row[]>();
  for (const row of selected) {
    const key = row[dimension];
    const list = groups.get(key) || [];
    list.push(row);
    groups.set(key, list);
  }
  const summaries = Array.from(groups, ([name, items]) => ({ name, value: sum(items, metric) })).sort(
    (a, b) => Math.abs(b.value) - Math.abs(a.value),
  );
  const max = Math.max(Math.abs(summaries[0]?.value || 0), 1);
  return (
    <section className="hub-panel mb-5 p-4 sm:p-5" aria-label="Comparativo mensal">
      <header className="flex flex-wrap gap-3 justify-between items-center">
        <div>
          <h2 className="font-semibold">Comparativo mensal</h2>
          <p className="text-xs text-text-muted">
            Movimentos pagos · valores brutos por data de pagamento ou lançamento
          </p>
        </div>
        <input
          type="month"
          className="border border-text-muted/20 rounded-lg px-2 py-1 text-sm max-w-full"
          aria-label="Período da comparação"
          min="1900-01"
          max="9999-12"
          value={month}
          onChange={(e) => {
            if (e.target.value && e.target.validity.valid) setMonth(e.target.value);
          }}
        />
      </header>
      <div className="hub-metric-grid grid sm:grid-cols-3 my-3">
        {(Object.keys(metrics) as Metric[]).map((key) => {
          const value = sum(current, key);
          return (
            <button
              key={key}
              type="button"
              className="hub-metric-tile text-left"
              aria-expanded={expanded && metric === key}
              onClick={() => {
                setMetric(key);
                expand(!expanded || metric !== key);
                more(12);
              }}
            >
              <span data-hub-metric-label className="flex gap-1 items-center">
                {metrics[key]}
                <ChevronDown
                  size={14}
                  className={expanded && metric === key ? 'text-primary-500 rotate-180' : ''}
                />
              </span>
              <span data-hub-metric-value>
                <PrivateMoney value={value} />
              </span>
              <span data-hub-metric-note>
                {before.length ? (
                  <>
                    <PrivateMoney value={value - sum(before, key)} /> vs. mês anterior
                  </>
                ) : (
                  'Sem base anterior'
                )}
              </span>
            </button>
          );
        })}
      </div>
      {expanded && (
        <div className="border-t border-text-muted/15 pt-4 text-sm">
          <div className="flex flex-wrap gap-2 items-center mb-4">
            <ListFilter size={15} />
            <b className="mr-auto">{metrics[metric]}</b>
            <input
              type="search"
              className="min-w-0 w-full sm:w-56 rounded-lg border border-text-muted/20 p-2"
              aria-label="Filtrar detalhamento"
              placeholder="Produto, nicho ou categoria"
              value={query}
              onChange={(e) => {
                search(e.target.value);
                more(12);
              }}
            />
            <Button
              size="sm"
              variant="ghost"
              aria-pressed={accounting}
              onClick={() => setAccounting(!accounting)}
            >
              {accounting ? 'Visão executiva' : 'Visão contábil'}
            </Button>
            <HubSelect
              aria-label="Dimensão do detalhamento"
              value={dimension}
              onChange={(e) => setDimension(e.target.value as Dimension)}
            >
              {Object.entries(dimensions).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </HubSelect>
          </div>
          {!selected.length ? (
            <p className="text-text-muted">Nenhum lançamento pago neste recorte.</p>
          ) : accounting ? (
            <div className="divide-y divide-text-muted/15">
              <Button variant="ghost" size="sm" onClick={() => sortBy(sort === 'amount' ? 'date' : 'amount')}>
                {sort === 'date' ? 'Mais recentes ↓' : 'Maior valor ↓'}
              </Button>
              {selected
                .sort((a, b) => (sort === 'date' ? b.date.localeCompare(a.date) : b.amount - a.amount))
                .slice(0, limit)
                .map((row) => (
                  <div
                    key={row.transaction.id}
                    className="flex items-center justify-between gap-3 py-3 flex-wrap"
                  >
                    <div className="min-w-0 break-words">
                      <p>{row.transaction.description}</p>
                      <small className="text-text-muted">
                        {row.date.split('-').reverse().join('/')} · {row[dimension]}
                      </small>
                    </div>
                    <PrivateMoney value={((row.transaction.type === 'INCOME' ? 1 : -1) * row.amount) / 100} />
                  </div>
                ))}
              {selected.length > limit && (
                <Button variant="ghost" onClick={() => more(limit + 12)}>
                  Mostrar mais
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-3 max-h-72 overflow-y-auto overscroll-contain">
              {summaries.map((row) => (
                <div key={row.name}>
                  <div className="flex justify-between gap-2 flex-wrap">
                    <span className="break-words min-w-0">{row.name}</span>
                    <PrivateMoney value={row.value} />
                  </div>
                  <div className="mt-1 rounded-full h-1 bg-text-muted/10">
                    <div
                      className={
                        'rounded-full h-full ' + (row.value < 0 ? 'bg-accent-error' : 'bg-primary-500')
                      }
                      style={{ width: (Math.abs(row.value) / max) * 100 + '%' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
