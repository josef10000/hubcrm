import { expired } from './warehouse';
import { useState } from 'react';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { brl, tracksInventory, type CommerceData } from './contracts';
import { isSettled } from './orderEconomics';

export function demand(data: CommerceData) {
  const totals = new Map<string, number>();
  for (const order of data.orders) {
    if (!isSettled(order) || order.status === 'returned') continue;
    for (const line of order.lines)
      for (const item of line.inventoryComponents ?? [line]) {
        const key = JSON.stringify([item.productId, item.variantId]);
        totals.set(key, (totals.get(key) ?? 0) + item.qty);
      }
  }
  return totals;
}

export function Replenishment({ data, days }: { data: CommerceData; days: number }) {
  const [growth, setGrowth] = useState(0);
  const [cover, setCover] = useState(30);
  const [fallback, setFallback] = useState(7);
  const [search, setSearch] = useState('');
  const [onlyShort, setOnlyShort] = useState(false);
  const masked = useHubPrivacy();
  if (masked) return <p>Previsão oculta no modo privacidade.</p>;
  const totals = demand(data);
  const rows = data.products
    .filter((product) => product.status !== 'archived' && tracksInventory(product))
    .flatMap((product) => {
      const supplier = data.suppliers.find((item) => item.id === product.supplierId);
      const lead = supplier?.leadDays ?? fallback;
      return product.variants.map((variant) => {
        const stock = data.inventory.find(
          (item) => item.productId === product.id && item.variantId === variant.id,
        );
        const key = JSON.stringify([product.id, variant.id]);
        const available = stock ? Math.max(0, stock.onHand - stock.reserved - expired(stock)) : null;
        const units = totals.get(key) ?? 0;
        const rate = (units / days) * (1 + growth / 100);
        const target = Math.ceil((cover + lead) * rate) + variant.reorderPoint;
        const quantity = available === null ? null : Math.max(0, target - available);
        const deadline =
          available === null || !rate ? null : Math.floor((available - variant.reorderPoint) / rate - lead);
        return { key, product, variant, available, units, lead, deadline, quantity, target };
      });
    })
    .filter(
      (row) =>
        (!onlyShort || row.quantity) &&
        [row.product.name, row.variant.sku].join(' ').toLowerCase().includes(search.trim().toLowerCase()),
    )
    .sort((a, b) => (a.deadline ?? Infinity) - (b.deadline ?? Infinity) || (b.quantity ?? 0) - (a.quantity ?? 0));
  const investment = rows.reduce((sum, row) => sum + (row.quantity ?? 0) * row.variant.costCents, 0);
  return (
    <section className="ecom-panel space-y-4 mb-5">
      <div className="ecom-panel-heading">
        <div>
          <h3>Previsão de reposição</h3>
          <p>Pedidos liquidados no período, sem devolvidos. Kits usam os componentes registrados na venda.</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3 text-sm">
        <label>
          Demanda futura · {growth > 0 ? '+' : ''}
          {growth}%
          <input
            type="range"
            className="block w-full accent-primary-500"
            min={-80}
            max={300}
            step={5}
            value={growth}
            onChange={(e) => setGrowth(+e.target.value)}
          />
        </label>
        <label>
          Cobertura após entrega · {cover} dias
          <input
            type="range"
            className="block w-full accent-primary-500"
            min={1}
            max={180}
            value={cover}
            onChange={(e) => setCover(+e.target.value)}
          />
        </label>
        <label>
          Prazo sem fornecedor · {fallback} dias
          <input
            type="range"
            className="block w-full accent-primary-500"
            min={0}
            max={90}
            value={fallback}
            onChange={(e) => setFallback(+e.target.value)}
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-4 items-center text-sm">
        <input
          className="ecom-search p-2"
          type="search"
          aria-label="Filtrar previsão"
          placeholder="Produto ou SKU"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <label>
          <input type="checkbox" checked={onlyShort} onChange={(e) => setOnlyShort(e.target.checked)} /> Só para
          repor
        </label>
        <strong className="text-primary-400">{brl(investment)} em compras no filtro</strong>
      </div>
      <div className="ecom-table-wrap">
        <table className="ecom-table">
          <thead>
            <tr>
              <th>Produto · SKU</th>
              <th>Vendidas</th>
              <th>Disponível / meta</th>
              <th>Entrega</th>
              <th>Quando pedir</th>
              <th>Repor</th>
              <th>Custo</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ key, product, variant, available, target, units, lead, quantity, deadline }) => (
              <tr key={key}>
                <td data-label="Produto · SKU">
                  {product.name}
                  <small>{variant.sku}</small>
                </td>
                <td data-label="Vendidas">{units}</td>
                <td data-label="Disponível / meta">
                  {available ?? 'Sem saldo cadastrado'} / {target}
                  {available !== null && target > 0 && (
                    <progress
                      className="block h-1.5 w-full accent-primary-400"
                      max={target}
                      value={Math.min(target, available)}
                    />
                  )}
                </td>
                <td data-label="Entrega">{lead} dias</td>
                <td data-label="Quando pedir" className={deadline !== null && deadline <= 0 ? 'ecom-danger-text' : ''}>
                  {deadline === null ? 'Sem base' : deadline <= 0 ? 'Agora' : 'Em ' + deadline + ' dias'}
                </td>
                <td data-label="Repor">{quantity ?? '—'}</td>
                <td data-label="Custo">{quantity === null ? '—' : brl(quantity * variant.costCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && <p>Nenhuma variante neste filtro.</p>}
      <p className="text-xs text-text-muted">
        A meta usa a média diária dos {days} dias, o prazo de entrega e a cobertura desejada. O ponto de reposição
        entra como reserva. Sem vendas, só a reserva é considerada. Confira compras em trânsito, frete e mínimos do
        fornecedor antes de pedir.
      </p>
    </section>
  );
}
