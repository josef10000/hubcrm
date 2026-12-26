import { useProductContext } from '@/shared/context26';
import { useState } from 'react';
import type { Transaction, Offer } from '@/types';
import { HubSelect } from '@/shared/components/HubSelect';
import { PrivateMoney } from '@/shared/components/PrivateValues';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { today } from '../personal/ledger';
const panels = { review: 'Comparativo mensal', totals: 'Totais acumulados', calendar: 'Agenda do caixa' };
type Panel = keyof typeof panels;
const all = Object.keys(panels) as Panel[];
interface Preferences {
  hidden: Panel[];
  brands: Record<string, string>;
}
function read(key: string): Preferences {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (data && Array.isArray(data.hidden) && data.brands && typeof data.brands === 'object') return data;
  } catch {
    /* local state only */
  }
  return { hidden: ['totals'], brands: {} };
}
export function useFinancialDesk(org: string, uid: string, ledger: Transaction[], offers: Offer[]) {
  const key = 'hub-finance-24:' + org + ':' + uid;
  const [byId, save] = useState<Record<string, Preferences>>({});
  const prefs = byId[key] ?? read(key);
  const [error, setError] = useState(false);
  const [brand, selectBrand] = useState('');
  const {
    productId: product,
    setProductId: selectProduct,
    brandId,
    brandProductIds,
    brands: portfolio,
    selectBrand: selectGlobalBrand,
  } = useProductContext();
  const [previous, undo] = useState<{ key: string; value: Preferences }>();
  const masked = useHubPrivacy();
  function update(value: Preferences) {
    undo({ key, value: prefs });
    save({ ...byId, [key]: value });
    try {
      localStorage.setItem(key, JSON.stringify(value));
      setError(false);
    } catch {
      setError(true);
    }
  }
  const brands = [...new Set(offers.map((o) => prefs.brands[o.id]?.trim()).filter(Boolean))].sort();
  const scope = !brandId && !product && brands.includes(brand) ? brand : '';
  const choices = offers.filter((o) =>
    brandId ? brandProductIds.includes(o.id) : !scope || prefs.brands[o.id]?.trim() === scope,
  );
  const selected = choices.find((o) => o.id === product);
  const ids = new Set(choices.map((o) => o.id));
  const filtered = ledger.filter((t) =>
    product ? t.offerId === product : (!scope && !brandId) || (!!t.offerId && ids.has(t.offerId)),
  );
  const visible = (p: Panel) => !prefs.hidden.includes(p);
  const controls = (
    <div className="flex flex-wrap gap-3 text-sm mb-4 items-center">
      {!masked && (
        <>
          {brandId ? (
            <span>
              Marca · {portfolio.find((b) => b.id === brandId)?.name || 'Sem dados'} · {choices.length}{' '}
              produtos vinculados
            </span>
          ) : (
            <HubSelect
              aria-label="Marca do resumo"
              value={scope}
              onChange={(e) => {
                selectBrand(e.target.value);
                selectProduct('');
              }}
            >
              <option value="">Toda a empresa</option>
              {brands.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </HubSelect>
          )}
          <HubSelect
            aria-label="Produto do resumo"
            value={selected?.id ?? ''}
            onChange={(e) => selectProduct(e.target.value)}
          >
            <option value="">Todos os produtos</option>
            {choices.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </HubSelect>
        </>
      )}
      <details className="min-w-0">
        <summary className="cursor-pointer text-primary-400">Personalizar resumo</summary>
        <div className="hub-panel p-3 space-y-2 mt-2">
          <p className="text-xs">Preferências neste dispositivo</p>
          {all.map((p) => (
            <label key={p} className="flex gap-2">
              <input
                type="checkbox"
                checked={visible(p)}
                disabled={visible(p) && all.filter(visible).length === 1}
                onChange={() =>
                  update({
                    ...prefs,
                    hidden: visible(p) ? [...prefs.hidden, p] : prefs.hidden.filter((x) => x !== p),
                  })
                }
              />
              {panels[p]}
            </label>
          ))}
          {!masked &&
            !brandId &&
            (selected ? (
              <label className="grid gap-1">
                Grupo local do produto selecionado
                <input
                  value={prefs.brands[selected.id] ?? ''}
                  maxLength={65}
                  className="rounded-lg border border-white/15 p-2 bg-transparent"
                  onChange={(e) => {
                    selectBrand('');
                    update({ ...prefs, brands: { ...prefs.brands, [selected.id]: e.target.value } });
                  }}
                />
              </label>
            ) : (
              <p>Selecione um produto para agrupá-lo neste dispositivo.</p>
            ))}
          {previous?.key === key && (
            <button
              className="text-primary-400"
              onClick={() => {
                update(previous.value);
                undo(undefined);
              }}
            >
              Desfazer última alteração
            </button>
          )}
          {error && <p role="alert">Preferências válidas apenas nesta sessão.</p>}
        </div>
      </details>
      {(brandId || scope || selected) && (
        <button
          onClick={() => {
            selectBrand('');
            selectGlobalBrand('');
          }}
        >
          Limpar filtros do resumo
        </button>
      )}
    </div>
  );
  return { controls, filtered, visible, segmented: !!(brandId || scope || product) };
}
export function CashCalendar({ transactions }: { transactions: Transaction[] }) {
  const [days, select] = useState(7);
  const hidden = useHubPrivacy();
  const start = today();
  const rows = Array.from({ length: days }, (_, n) => ({
    date: new Date(Date.parse(start) + 86400000 * n).toISOString().slice(0, 10),
    income: 0,
    expense: 0,
  }));
  for (const t of transactions) {
    if (t.status !== 'PENDING' || !Number.isFinite(t.date) || !Number.isFinite(t.amount)) continue;
    const row = rows.find((d) => d.date === new Date(t.date).toISOString().slice(0, 10));
    if (row) row[t.type === 'INCOME' ? 'income' : 'expense'] += t.amount;
  }
  let net = 0;
  return (
    <section className="hub-panel p-4 mb-4">
      <header className="flex flex-wrap items-center gap-4">
        <h2 className="font-semibold">Agenda do caixa</h2>
        {[7, 15, 30].map((n) => (
          <button
            key={n}
            aria-pressed={n === days}
            className={n === days ? 'text-primary-400' : 'text-text-muted'}
            onClick={() => select(n)}
          >
            {n} dias
          </button>
        ))}
      </header>
      <p className="text-xs text-text-muted my-2">
        Lançamentos pendentes por vencimento · variação prevista sem saldo inicial
      </p>
      {!hidden && (
        <div className="max-h-56 overflow-y-auto text-sm">
          {rows
            .filter((r) => r.income || r.expense)
            .map((r) => {
              net += r.income - r.expense;
              return (
                <details key={r.date}>
                  <summary className="cursor-pointer py-2">
                    {r.date.slice(5).split('-').reverse().join('/')} · acumulado <PrivateMoney value={net} />
                  </summary>
                  Entradas <PrivateMoney value={r.income} /> · saídas <PrivateMoney value={r.expense} />
                </details>
              );
            })}
          {!rows.some((r) => r.income || r.expense) && <p>Nenhum vencimento registrado neste intervalo.</p>}
        </div>
      )}
    </section>
  );
}
