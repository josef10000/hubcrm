import { useState } from 'react';
import { brl, percentage, type Plan } from '../laboratory';
import { expansion } from './model';

export function Expansion({ plan }: { plan: Plan }) {
  const [values, set] = useState(['5', '20', '300']);
  const result = values.some((v) => !v) ? null : expansion(plan, +values[0], +values[1], +values[2]);
  return (
    <details className="hub-panel p-4">
      <summary className="font-semibold cursor-pointer">Simular expansão de produtos, tráfego e VPS</summary>
      <p className="my-3 text-sm text-text-muted">
        Comparação mensal usando o plano acima. Cada novo produto segue a média atual. O tráfego adicional
        mantém a conversão e o custo por clique do plano. Nenhuma compra será feita.
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        {['Novos produtos (0 a 100)', 'Mais tráfego em % (0 a 200)', 'VPS adicional em R$'].map((label, i) => (
          <label key={label} className="text-xs">
            {label}
            <input
              className="block w-full rounded-xl border border-current/15 p-2 mt-2"
              type="number"
              min={0}
              step={i === 0 ? 1 : 'any'}
              max={[100, 200, undefined][i]}
              value={values[i]}
              onChange={(e) => set(values.map((v, j) => (j === i ? e.target.value : v)))}
            />
          </label>
        ))}
      </div>
      {result ? (
        <div className="mt-4 space-y-3 text-sm">
          <dl className="grid gap-3 sm:grid-cols-2">
            {[
              ['Receita após devoluções', brl(result.base.sales), brl(result.sales.sales)],
              [
                'Custos totais',
                brl(result.base.sales - result.base.profit),
                brl(result.sales.sales - result.sales.profit),
              ],
              ['Resultado', brl(result.base.profit), brl(result.sales.profit)],
              [
                'Margem',
                ...[result.base, result.sales].map((s) => (s.margin === null ? '—' : percentage(s.margin))),
              ],
            ].map(([name, a, b]) => (
              <div key={name}>
                <dt className="text-text-muted">{name}</dt>
                <dd className="break-words">
                  {a} → <strong>{b}</strong>
                </dd>
              </div>
            ))}
          </dl>
          <p>
            {result.even === null
              ? 'Sem contribuição positiva por pedido.'
              : 'Equilíbrio estimado em ' + result.even + ' pedidos.'}{' '}
            Mídia projetada em {brl(result.changed.advertising)}.{' '}
            {plan.cpc === 0 ? 'Informe o custo por clique no plano para considerar gastos de mídia.' : ''}
          </p>
          <p className={result.changed.results[0].profit < 0 ? 'text-rose-400' : 'text-text-muted'}>
            Se a conversão cair {plan.variation}%, o resultado estimado será de{' '}
            {brl(result.changed.results[0].profit)}.
          </p>
        </div>
      ) : (
        <p role="alert">Confira os limites e valores do plano.</p>
      )}
    </details>
  );
}
