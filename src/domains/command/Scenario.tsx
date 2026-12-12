import { useState } from 'react';
export function Scenario({ masked }: { masked: boolean }) {
  const [values, setValues] = useState([100000, 27, 2, 10, 0, 0, 0, 0]);
  const [goal, price, conversion, products, fee, cost, cpc, fixed] = values;
  const valid =
    goal > 0 &&
    price > 0 &&
    conversion > 0 &&
    conversion <= 100 &&
    products >= 1 &&
    Number.isInteger(products) &&
    fee <= 100 &&
    values.every((v) => Number.isFinite(v) && v >= 0);
  const orders = Math.ceil(goal / price);
  const visits = Math.ceil((orders * 100) / conversion);
  const margin = orders * (price * (1 - fee / 100) - cost) - visits * cpc - fixed;
  return (
    <section className="hub-panel p-5">
      <h2 className="font-semibold">Simulador de metas mensais</h2>
      <p className="mt-1 text-sm text-text-muted">
        Cenário ilustrativo com ticket e conversão médios iguais entre produtos. Nenhum lançamento será criado.
      </p>
      {masked ? (
        <p className="py-4">Simulação oculta no modo privacidade.</p>
      ) : (
        <>
          <div className="my-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              'Meta bruta (R$)',
              'Ticket (R$)',
              'Conversão (%)',
              'Produtos',
              'Taxas e impostos (%)',
              'Custo por venda (R$)',
              'Custo por visita (R$)',
              'Custos fixos (R$)',
            ].map((label, i) => (
              <label key={label} className="text-sm">
                {label}
                <input
                  type="number"
                  min="0"
                  step={i === 3 ? 1 : 'any'}
                  className="mt-1 block w-full rounded-lg border border-text-muted/20 p-2"
                  value={Number.isNaN(values[i]) ? '' : values[i]}
                  onChange={(e) => setValues(values.map((v, j) => (i === j ? e.target.valueAsNumber : v)))}
                />
              </label>
            ))}
          </div>
          {!valid ? (
            <p role="alert">
              Preencha os campos com valores válidos. Meta, ticket e conversão devem ser positivos e os percentuais
              não podem ultrapassar 100.
            </p>
          ) : (
            <div aria-live="polite" className="hub-metric-grid sm:grid-cols-2">
              {[
                ['Pedidos', orders],
                ['Visitas', visits],
                ['Visitas por produto', Math.ceil(visits / products)],
                ['Resultado estimado', margin.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })],
              ].map(([name, v]) => (
                <div key={name} className="hub-metric-tile">
                  <span data-hub-metric-label>{name}</span>
                  <strong data-hub-metric-value>{v.toLocaleString('pt-BR')}</strong>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
