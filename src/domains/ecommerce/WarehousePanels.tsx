import { useState } from 'react';
import { createPortal } from 'react-dom';
import { HubSelect } from '@/shared/components/HubSelect';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import {
  brl,
  cents,
  tracksInventory,
  type CommerceData,
  type InventoryItem,
  type CommerceOrder,
} from './contracts';
import { saveLayout, savePackaging } from './commerceRepository';
import { abc, expired, todaySP } from './warehouse';
import { demand } from './Replenishment';

type Props = { data: CommerceData; org: string };
function positions(data: CommerceData) {
  const byId = new Map(data.inventory.map((i) => [JSON.stringify([i.productId, i.variantId]), i]));
  return data.products
    .filter((p) => p.status !== 'archived' && tracksInventory(p))
    .flatMap((p) =>
      p.variants.flatMap((v) => {
        const key = JSON.stringify([p.id, v.id]);
        const stock = byId.get(key);
        return stock ? [{ key, stock, v, p }] : [];
      }),
    )
    .sort((a, b) => a.stock.location.localeCompare(b.stock.location, 'pt-BR', { numeric: true }));
}
function useSave() {
  const [status, set] = useState('');
  async function submit(action: () => Promise<void>) {
    set('Salvando…');
    try {
      await action();
      set('Alterações salvas.');
    } catch (e) {
      set(e instanceof Error ? e.message : 'Falha ao salvar.');
    }
  }
  return {
    submit,
    feedback: (
      <div className="flex gap-3 items-center">
        <button className="ecom-button" disabled={status === 'Salvando…'}>
          Salvar
        </button>
        <span role="status">{status}</span>
      </div>
    ),
  };
}
function Layout({ stock, org }: { stock: InventoryItem; org: string }) {
  const [lots, set] = useState(stock.lots ?? []);
  const { submit, feedback } = useSave();
  const today = todaySP();
  return (
    <form
      className="ecom-form mt-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        void submit(() => saveLayout(org, stock, String(f.get('location')), Number(f.get('slots')), lots));
      }}
    >
      <div className="ecom-form-grid">
        <label className="ecom-field">
          Endereço da posição
          <input
            name="location"
            placeholder="Ala A · Prateleira 02"
            defaultValue={stock.location}
            maxLength={100}
          />
        </label>
        <label className="ecom-field">
          Capacidade deste SKU (zero para indefinida)
          <input type="number" min="0" name="slots" defaultValue={stock.slots ?? 0} />
        </label>
      </div>
      <p>
        {stock.onHand} unidades · {stock.onHand - lots.reduce((n, l) => n + l.quantity, 0)} sem lote. Associe
        entradas e devoluções aqui. A expedição usa os lotes válidos com vencimento mais próximo primeiro e o
        saldo sem lote por último.
      </p>
      {lots.map((l, i) => (
        <div key={i} className="flex flex-wrap gap-2 items-end">
          <label className="ecom-field">
            Lote
            <input
              required
              maxLength={60}
              value={l.code}
              onChange={(e) => set(lots.map((r, j) => (i === j ? { ...r, code: e.target.value } : r)))}
            />
          </label>
          <label className="ecom-field">
            Quantidade
            <input
              type="number"
              required
              min={1}
              value={l.quantity}
              onChange={(e) =>
                set(lots.map((r, j) => (i === j ? { ...r, quantity: Number(e.target.value) } : r)))
              }
            />
          </label>
          <label className="ecom-field">
            Validade {l.expires && l.expires < today ? '· vencido' : ''}
            <input
              type="date"
              value={l.expires}
              onChange={(e) => set(lots.map((r, j) => (i === j ? { ...r, expires: e.target.value } : r)))}
            />
          </label>
          <button
            type="button"
            className="ecom-button ecom-button-secondary"
            onClick={() => set(lots.filter((_, j) => i !== j))}
          >
            Desvincular
          </button>
        </div>
      ))}
      <button
        type="button"
        className="ecom-button ecom-button-secondary self-start"
        onClick={() => set([...lots, { code: '', quantity: 1, expires: '' }])}
      >
        + Vincular lote
      </button>
      {feedback}
    </form>
  );
}
export function Warehouse({ data, org }: Props) {
  const [key, select] = useState('');
  const [search, filter] = useState('');
  if (useHubPrivacy()) return null;
  const today = todaySP();
  const rows = positions(data).filter(({ stock, v, p }) =>
    [stock.location, p.name, v.sku, v.barcode, ...(stock.lots ?? []).map((l) => l.code)]
      .join(' ')
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const row = rows.find((r) => r.key === key) ?? rows[0];
  return (
    <details className="ecom-panel mb-4">
      <summary className="cursor-pointer font-semibold">Mapa do depósito · posições e lotes</summary>
      <label className="ecom-field my-4">
        Buscar por posição, produto, SKU, código de barras ou lote
        <input value={search} onChange={(e) => filter(e.target.value)} />
      </label>
      <div
        className="grid gap-3 max-h-80 overflow-auto p-1"
        style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,180px),1fr))' }}
      >
        {rows.map(({ stock: s, v, key: k }) => {
          const due = expired(s, today);
          const free = (s.slots ?? 0) - s.onHand;
          return (
            <button
              type="button"
              key={k}
              aria-pressed={row.key === k}
              onClick={() => select(k)}
              className="rounded-xl border p-3 text-left text-xs break-words"
              style={{ borderColor: row.key === k ? 'currentColor' : '#8885' }}
            >
              <strong>{s.location || 'Sem posição'}</strong>
              <p>
                {v.sku} · {s.onHand} un.
              </p>
              <div className="flex gap-1 py-2 border-b-2 border-current mb-2">
                {Array.from({ length: 10 }, (_, i) => (
                  <span
                    key={i}
                    className="h-5 rounded-sm flex-1"
                    style={{
                      background: !s.slots
                        ? '#8883'
                        : i * s.slots < s.onHand * 10
                          ? free < 0
                            ? '#f59e0b'
                            : '#14b8a6'
                          : '#8883',
                    }}
                  />
                ))}
              </div>
              {s.slots ? (free < 0 ? -free + ' em excesso' : free + ' livres') : 'Capacidade indefinida'}
              {due > 0 && <p className="text-rose-400">{due} vencidos</p>}
            </button>
          );
        })}
      </div>
      {row ? (
        <>
          <h3 className="mt-4">
            {row.p.name} · {row.v.sku}
          </h3>
          <Layout key={row.key + row.stock.updatedAt} stock={row.stock} org={org} />
        </>
      ) : (
        <p>Nenhuma posição encontrada.</p>
      )}
    </details>
  );
}

export function StockAnalysis({ data }: { data: CommerceData }) {
  const [key, select] = useState('');
  const [discount, set] = useState(10);
  const [units, change] = useState(1);
  if (useHubPrivacy()) return null;
  const rows = positions(data),
    row = rows.find((r) => r.key === key) ?? rows[0];
  if (!row) return null;
  const { v, p, stock } = row;
  const totals = demand(data);
  const idle = rows.filter((r) => r.stock.onHand > 0 && !totals.get(r.key));
  const ranking = abc(data.orders);
  const history = data.purchases
    .filter((po) => po.status !== 'cancelled')
    .flatMap((po) =>
      po.lines.filter((l) => l.productId === p.id && l.variantId === v.id).map((l) => ({ po, l })),
    );
  const price = Math.round(v.priceCents * (1 - discount / 100));
  return (
    <details className="ecom-panel mb-4">
      <summary className="cursor-pointer font-semibold">
        Curva ABC, estoque parado, fornecedores e promoções
      </summary>
      <h3 className="mt-4">Participação na receita líquida positiva dos pedidos do período</h3>
      <p>Classe A até atingir 80%, B até 95% e C no restante.</p>
      <div className="max-h-60 overflow-auto">
        {ranking.map((r) => (
          <div key={r.id} className="py-2">
            <b>
              {r.group} · {r.name}
            </b>{' '}
            · {brl(r.revenue)} · {(r.share * 100).toFixed(1)}%
            <div className="h-1 rounded bg-teal-500" style={{ width: r.share * 100 + '%' }} />
          </div>
        ))}
        {!ranking.length && 'Sem receita no período.'}
      </div>
      <h3 className="my-3">
        Com saldo e sem vendas no período · {brl(idle.reduce((n, r) => n + r.stock.onHand * r.v.costCents, 0))}
      </h3>
      <div className="flex gap-2 flex-wrap max-h-40 overflow-auto">
        {idle.map((r) => (
          <button className="ecom-button ecom-button-secondary" key={r.key} onClick={() => select(r.key)}>
            {r.v.sku} · {r.stock.onHand} un.
          </button>
        ))}
      </div>
      <label className="ecom-field my-4">
        Comparar fornecedores e simular campanha
        <HubSelect value={row.key} onChange={(e) => select(e.target.value)}>
          {rows.map((r) => (
            <option key={r.key} value={r.key}>
              {r.p.name} · {r.v.sku}
            </option>
          ))}
        </HubSelect>
      </label>
      <div className="ecom-table-wrap max-h-64 overflow-auto">
        {history.length ? (
          <table className="ecom-table">
            <thead>
              <tr>
                <th>Compra</th>
                <th>Fornecedor</th>
                <th>Prazo atual</th>
                <th>Custo unitário sem frete</th>
                <th>Recebido / pedido</th>
              </tr>
            </thead>
            <tbody>
              {history.map(({ po, l }, i) => (
                <tr key={i}>
                  <td data-label="Compra">{new Date(po.createdAt).toLocaleDateString('pt-BR')}</td>
                  <td data-label="Fornecedor">{po.supplierName}</td>
                  <td data-label="Prazo atual">{data.suppliers.find((s) => s.id === po.supplierId)?.leadDays ?? '—'} dias</td>
                  <td data-label="Custo unitário sem frete">{brl(l.unitCostCents)}</td>
                  <td data-label="Recebido / pedido">
                    {l.qtyReceived} / {l.qtyOrdered}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          'Sem compras desse SKU no período.'
        )}
      </div>
      <div className="ecom-form-grid my-4">
        <label className="ecom-field">
          Desconto · {discount}%
          <input
            type="range"
            min={0}
            max={100}
            value={discount}
            onChange={(e) => set(Number(e.target.value))}
          />
        </label>
        <label className="ecom-field">
          Unidades
          <input
            type="number"
            min={1}
            value={units}
            onChange={(e) => change(Math.max(1, Math.floor(Number(e.target.value))))}
          />
        </label>
      </div>
      <p>
        Preço {brl(price)} · Receita {brl(price * units)} · Resultado antes de taxas, impostos e logística{' '}
        {brl((price - v.costCents) * units)}
      </p>
      {price < v.minPriceCents && <p>Preço abaixo do mínimo cadastrado.</p>}
      {units > stock.onHand - stock.reserved - expired(stock) && (
        <p>Saldo disponível insuficiente para essa campanha.</p>
      )}
    </details>
  );
}

function Packing({ order, org }: { order: CommerceOrder; org: string }) {
  const { feedback, submit } = useSave();
  const pack = order.packaging;
  return (
    <form
      className="flex flex-wrap gap-2 items-end my-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        void submit(() =>
          savePackaging(org, order, {
            name: String(f.get('name')),
            quantity: Number(f.get('qty')),
            unitCostCents: cents(String(f.get('cost'))),
          }),
        );
      }}
    >
      <label className="ecom-field">
        Embalagem
        <input name="name" required maxLength={80} defaultValue={pack?.name} placeholder="Caixa P" />
      </label>
      <label className="ecom-field">
        Quantidade
        <input name="qty" type="number" min="1" required defaultValue={pack?.quantity ?? 1} />
      </label>
      <label className="ecom-field">
        Custo unitário (R$)
        <input
          name="cost"
          type="number"
          step="0.01"
          min="0"
          required
          defaultValue={(pack?.unitCostCents ?? 0) / 100}
        />
      </label>
      {feedback}
    </form>
  );
}
export function Dispatch({ data, org }: Props) {
  const [id, set] = useState('');
  if (useHubPrivacy()) return null;
  const orders = data.orders.filter((o) => o.status === 'paid' || o.status === 'picking');
  const o = orders.find((x) => x.id === id) ?? orders[0];
  return (
    <details className="ecom-panel mb-4">
      <summary className="cursor-pointer font-semibold">
        Expedição · {orders.length} pedidos pagos ou em separação nesta página
      </summary>
      {o && (
        <>
          <label className="ecom-field my-4">
            Separar pedido
            <HubSelect value={o.id} onChange={(e) => set(e.target.value)}>
              {orders.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.code} · {x.customerName}
                </option>
              ))}
            </HubSelect>
          </label>
          {o.lines
            .flatMap((l) => l.inventoryComponents ?? [l])
            .map((l, i) => (
              <p key={i}>
                {l.qty} × {l.sku} ·{' '}
                {data.inventory.find((s) => s.productId === l.productId && s.variantId === l.variantId)
                  ?.location || 'Sem posição'}
              </p>
            ))}
          <Packing key={o.id + o.updatedAt} order={o} org={org} />
          <p>
            {o.customerName} · {o.shippingAddress || 'Endereço ausente'}
          </p>
          <button className="ecom-button mt-2" onClick={() => {
              document.body.classList.add('printing-commerce-label');
              try {
                window.print();
              } finally {
                document.body.classList.remove('printing-commerce-label');
              }
            }}>
            Imprimir etiqueta interna
          </button>
          {createPortal(
            <div className="commerce-internal-label" style={{ display: 'none' }}>
              <style>
                {
                  '@media print {body.printing-commerce-label>*:not(.commerce-internal-label){display:none!important}body.printing-commerce-label>.commerce-internal-label{display:block!important;color:black;background:white;width:95mm;padding:5mm;overflow-wrap:anywhere}}'
                }
              </style>
              <strong>Hub Commerce · {o.code}</strong>
              <h2>{o.customerName}</h2>
              <p>{o.shippingAddress || 'Endereço ausente'}</p>
              <p>
                {o.shippingMethod} · {o.trackingCode}
              </p>
              {o.packaging && (
                <p>
                  {o.packaging.quantity} × {o.packaging.name}
                </p>
              )}
              Uso interno · sem postagem
            </div>,
            document.body,
          )}
        </>
      )}
    </details>
  );
}
