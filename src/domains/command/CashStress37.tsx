import { useState } from 'react';
import { brl, type Plan } from './laboratory';
import { defaults37, twin } from './twin37';
const labels = {
  lost: 'Parcela de tráfego perdida (%)',
  priceChange: 'Variação de preço (%)',
  draw: 'Retirada mensal (R$)',
  cash: 'Caixa inicial (R$)',
};
export function Twin37({
  plan,
  actual,
  more,
  traffic,
  server,
}: {
  plan: Plan;
  actual?: number;
  more: number;
  traffic: number;
  server: number;
}) {
  const [v, set] = useState(defaults37);
  const out = twin(plan, { ...v, more, traffic, server });
  return (
    <details className="my-5 rounded-2xl border border-current/10 p-4">
      <summary className="cursor-pointer font-semibold">Testar retirada, risco e caixa após expansão</summary>
      <p className="my-3 text-sm">
        Usa a expansão acima. Novos produtos repetem a média do mix. Tráfego varia com gasto proporcional, CPC
        e conversão constantes. Simulação temporária, sem alterar o plano.
      </p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
          <label key={k} className="text-xs">
            {labels[k]}
            <input
              className="mt-1 w-full rounded-lg border border-current/20 bg-transparent p-2"
              type="number"
              step="any"
              value={Number.isFinite(v[k]) ? v[k] : ''}
              onChange={(e) => set({ ...v, [k]: e.currentTarget.valueAsNumber })}
            />
          </label>
        ))}
        <button className="text-primary-400" onClick={() => set(defaults37)} type="button">
          Restaurar premissas
        </button>
      </div>
      {out ? (
        <>
          <div className="my-4 grid gap-4 lg:grid-cols-3">
            {out.rows.map((r) => (
              <article key={r.name} className="space-y-1">
                <h4>
                  {r.name} · {r.orders} pedidos/mês
                </h4>
                <strong className={r.net < 0 ? 'text-red-400' : 'text-emerald-400'}>
                  {brl(r.net)} após retirada
                </strong>
                <p>Receita líquida de estornos {brl(r.sales)}</p>
                <p>Reserva tributária {brl(r.taxes)}</p>
                <p>Resultado {brl(r.profit)}</p>
                <p>Caixa em 12 meses {brl(r.year)}</p>
                {r.months !== null && (
                  <p className="text-amber-400">Caixa cobre {r.months} meses completos.</p>
                )}
              </article>
            ))}
          </div>
          <p>
            Publicidade {brl(out.advertising)} · Equilíbrio com retirada{' '}
            {out.target === null ? 'inviável com a margem atual' : out.target + ' pedidos/mês'}
          </p>
          {actual !== undefined && <p>Referência da empresa no mês até hoje {brl(actual / 100)}</p>}
          <details>
            <summary>Contribuição unitária e equilíbrio por produto</summary>
            {out.mix.map((m, i) => (
              <p key={i}>
                {m.name} · {brl(m.unit)} ·{' '}
                {m.orders === null ? 'sem cobertura' : m.orders + ' pedidos se vendido sozinho'}
              </p>
            ))}
          </details>
          <p className="text-xs">
            Estimativa mensal repetida por 12 meses, sem juros ou prazos de recebimento. O equilíbrio usa
            conversão central e valores médios antes dos arredondamentos.
          </p>
        </>
      ) : (
        <p role="alert">
          Confira o plano, os percentuais e as quantidades. A perda deve ficar entre 0 e 100%.
        </p>
      )}
    </details>
  );
}
