import { useState } from 'react';
import { ArrowDown, ArrowUp, SlidersHorizontal } from 'lucide-react';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { usePreference, useScope19 } from './SectionNav';
import { Drawer } from './Drawer';

export type Cell = number | string;
type Order = { column: number; direction: 1 | -1 };
export function sortRows(rows: Cell[][], order: Order[]) {
  return [...rows].sort((a, b) => {
    for (const { column, direction } of order) {
      const l = a[column],
        r = b[column];
      const diff =
        typeof l === 'number' && typeof r === 'number'
          ? l - r
          : String(l).localeCompare(String(r), 'pt-BR', { numeric: true });
      if (diff) return diff * direction;
    }
    return 0;
  });
}
const defaults = { hidden: [] as number[], widths: {} as Record<number, number>, order: [] as Order[] };
export function ReportTable({ name, columns, rows }: { name: string; columns: string[]; rows: Cell[][] }) {
  const key = useScope19(name);
  const [pref, set] = usePreference(key, defaults);
  const [term, search] = useState('');
  const [detail, view] = useState<Cell[]>();
  const [selected, select] = useState<string[]>([]);
  const [message, tell] = useState('');
  const masked = useHubPrivacy();
  const visible = columns.map((_, i) => i).filter((i) => !pref.hidden.includes(i));
  const shown = sortRows(
    rows.filter((row) => String(row[0]).toLowerCase().includes(term.toLowerCase().trim())),
    pref.order,
  );
  const checked = shown.filter((row) => selected.includes(String(row[0])));
  function toggle(column: number, append: boolean) {
    const current = pref.order.find((item) => item.column === column);
    const order = append ? pref.order.filter((item) => item.column !== column) : [];
    if (current?.direction !== -1) order.push({ column, direction: current ? -1 : 1 });
    set({ ...pref, order });
  }
  function format(v: Cell, i: number) {
    if (i === 0) return v;
    if (masked) return '••••';
    if (typeof v === 'string') return v;
    const label = columns[i];
    return label.includes('MRR')
      ? v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
      : v.toLocaleString('pt-BR') + (/Retenção|Inadimplência|Cancelamento/.test(label) ? '%' : '');
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(
        [visible.map((i) => columns[i]), ...checked.map((row) => visible.map((i) => format(row[i], i)))]
          .map((row) => row.join(' · '))
          .join('\n'),
      );
      tell('Resumo copiado.');
    } catch {
      tell('O navegador bloqueou a cópia.');
    }
  }
  return (
    <section className="x19-report" aria-label={name}>
      <div className="flex flex-wrap items-center gap-3 pb-4">
        <input
          className="min-w-0 flex-1 rounded-xl border border-current/15 bg-transparent p-2 text-sm"
          type="search"
          aria-label={'Buscar em ' + name}
          placeholder={'Filtrar por ' + columns[0].toLowerCase()}
          value={term}
          onChange={(e) => search(e.target.value)}
        />
        <details className="text-xs">
          <summary className="flex cursor-pointer items-center gap-2 text-primary-400">
            <SlidersHorizontal size={16} />
            Colunas
          </summary>
          <p className="my-3">Clique para ordenar. Use Shift para combinar colunas.</p>
          {columns.map((label, i) => (
            <div key={label} className="flex flex-wrap items-center justify-between gap-2 py-1">
              <label>
                <input
                  type="checkbox"
                  disabled={!i}
                  checked={visible.includes(i)}
                  onChange={(e) =>
                    set({
                      ...pref,
                      hidden: e.target.checked ? pref.hidden.filter((n) => n !== i) : [...pref.hidden, i],
                    })
                  }
                />{' '}
                {label}
              </label>
              <input
                aria-label={'Largura de ' + label}
                type="range"
                min={1}
                max={5}
                value={pref.widths[i] || 2}
                onChange={(e) => set({ ...pref, widths: { ...pref.widths, [i]: Number(e.target.value) } })}
              />
            </div>
          ))}
          <button onClick={() => set(defaults)}>Restaurar padrão</button>
        </details>
      </div>
      {checked.length > 0 && (
        <div className="flex flex-wrap gap-3 py-2 text-sm">
          <button onClick={copy}>Copiar resumo ({checked.length})</button>
          <button onClick={() => select([])}>Limpar seleção</button>
          <span role="status">{message}</span>
        </div>
      )}
      <table className="w-full table-fixed text-left text-sm">
        <thead>
          <tr>
            <th className="w-6">
              <input
                type="checkbox"
                aria-label={'Selecionar linhas de ' + name}
                checked={!!shown.length && checked.length === shown.length}
                onChange={(e) => select(e.target.checked ? shown.map((r) => String(r[0])) : [])}
              />
            </th>
            {visible.map((i) => {
              const index = pref.order.findIndex((o) => o.column === i),
                Icon = pref.order[index]?.direction === 1 ? ArrowUp : ArrowDown;
              return (
                <th
                  key={i}
                  style={{
                    width:
                      ((pref.widths[i] || 2) * 93) / visible.reduce((n, j) => n + (pref.widths[j] || 2), 0) +
                      '%',
                  }}
                >
                  <button
                    className="flex flex-wrap items-center gap-1 text-left text-xs text-text-muted"
                    onClick={(e) => toggle(i, e.shiftKey)}
                  >
                    {columns[i]}
                    {index >= 0 && (
                      <>
                        <Icon size={13} />
                        {index + 1}
                      </>
                    )}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {shown.map((row) => {
            const id = String(row[0]);
            return (
              <tr key={id} className="border-t border-current/10">
                <td>
                  <input
                    aria-label={'Selecionar ' + id}
                    type="checkbox"
                    checked={selected.includes(id)}
                    onChange={(e) =>
                      select(e.target.checked ? [...selected, id] : selected.filter((k) => k !== id))
                    }
                  />
                </td>
                {visible.map((i) => (
                  <td key={i} data-label={columns[i]}>
                    {i ? (
                      format(row[i], i)
                    ) : (
                      <button className="text-left text-primary-400" onClick={() => view(row)}>
                        {row[i]} ↗
                      </button>
                    )}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      {!shown.length && <p className="py-4 text-sm text-text-muted">Nenhum resultado para esta consulta.</p>}
      {detail && (
        <Drawer title={String(detail[0])} onClose={() => view(undefined)}>
          <dl>
            {columns.map((label, i) => (
              <div key={label} className="flex flex-wrap justify-between gap-2 border-b border-current/10 py-3">
                <dt>{label}</dt>
                <dd>{format(detail[i], i)}</dd>
              </div>
            ))}
          </dl>
        </Drawer>
      )}
    </section>
  );
}
