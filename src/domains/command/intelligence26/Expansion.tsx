import { Twin37 } from '../CashStress37';
import { useState } from 'react';
import { brl, percentage, type Plan } from '../laboratory';
import { reprice, expansion } from './model';

export function Expansion({ plan, actual }: { plan: Plan; actual?: number }) {
  const [values, set] = useState(['5', '20', '300']);
  const [price, editPrice] = useState('');
  const [rate, editRate] = useState('');
  const priced = reprice(plan, +price.replace(',', '.'), +rate.replace(',', '.'));
  const result = values.some((v) => !v) ? null : expansion(plan, +values[0], +values[1], +values[2]);
  return (
    <>
      <details className="hub-panel p-4">
        <summary className="font-semibold cursor-pointer">
          Simular expansão de produtos, tráfego e VPS
        </summary>
        <p className="my-3 text-sm text-text-muted">
          Comparação mensal usando o plano acima. Cada novo produto segue a média atual. O tráfego adicional
          mantém a conversão e o custo por clique do plano. Nenhuma compra será feita.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {['Novos produtos (0 a 100)', 'Mais tráfego em % (0 a 200)', 'VPS adicional em R$'].map(
            (label, i) => (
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
            ),
          )}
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
            <Twin37 plan={plan} actual={actual} more={+values[0]} traffic={+values[1]} server={+values[2]} />
          </div>
        ) : (
          <p role="alert">Confira os limites e valores do plano.</p>
        )}
      </details>
      <details className="hub-panel p-4">
        <summary className="cursor-pointer font-semibold">Comparar preço e conversão</summary>
        <p className="my-3 text-sm text-text-muted">
          Use o tráfego e o investimento mensais do plano original. Se houver vários produtos, informe a nova
          média ponderada de preço. A conversão é uma hipótese sua.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            Novo preço em R$
            <input
              className="mt-1 block w-full rounded-lg border border-current/15 bg-transparent p-2"
              inputMode="decimal"
              value={price}
              onChange={(e) => editPrice(e.target.value)}
            />
          </label>
          <label>
            Conversão esperada (%)
            <input
              className="mt-1 block w-full rounded-lg border border-current/15 bg-transparent p-2"
              inputMode="decimal"
              value={rate}
              onChange={(e) => editRate(e.target.value)}
            />
          </label>
        </div>
        {priced ? (
          <div className="mt-4 space-y-3">
            <p>
              {priced.traffic.toLocaleString('pt-BR')} visitas · resultado provável original de{' '}
              {brl(priced.base.profit)}
            </p>
            <div className="grid gap-3 md:grid-cols-3">
              {priced.scenarios.map((s) => (
                <section className="space-y-1" key={s.name}>
                  <h4 className="font-semibold">{s.name}</h4>
                  <p>
                    {s.orders} pedidos · {percentage(s.rate)}
                  </p>
                  <p>Receita após devoluções {brl(s.sales)}</p>
                  <strong>Resultado {brl(s.profit)}</strong>
                  <p className={s.profit < priced.base.profit ? 'text-amber-400' : 'text-primary-400'}>
                    Variação de {brl(s.profit - priced.base.profit)}
                  </p>
                </section>
              ))}
            </div>
          </div>
        ) : (
          <p className="mt-3 text-text-muted">
            Confira o plano, informe um preço positivo e uma conversão entre 0,01% e 100%.
          </p>
        )}
      </details>
    </>
  );
}
