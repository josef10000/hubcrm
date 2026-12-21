import { expired } from './warehouse';
import { useMemo, useState } from 'react';
import { Download, Pencil } from 'lucide-react';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { tracksInventory, type CommerceOrder, type CommerceProduct, type InventoryItem } from './contracts';
import { netOrderRevenue } from './orderEconomics';

function diagnostics(products: CommerceProduct[], inventory: InventoryItem[]) {
  const stocks = new Map(inventory.map(row => [row.productId + ':' + row.variantId, row]));
  const catalog = new Map(products.map(product => [product.id, product]));
  const skuCount = new Map<string, number>();
  const active = products.filter(item => item.status === 'active');
  for (const product of active) for (const variant of product.variants) {
    const sku = (variant.sku ?? '').trim().toUpperCase();
    skuCount.set(sku, (skuCount.get(sku) ?? 0) + 1);
  }
  return active.flatMap(product => {
    const issues = new Set<string>();
    if (!product.name?.trim() || !product.description?.trim()) issues.add('Complete o nome e a descrição');
    if (!product.imageUrls?.some(url => url?.trim())) issues.add('Adicione uma foto');
    if (!product.variants.length) issues.add('Inclua uma variante');
    if (product.salesModel === 'affiliate') {
      if (!/^https?:\/\//i.test(product.affiliateUrl ?? '')) issues.add('Confira o link de afiliado');
      if (product.affiliateCommissionPercent == null) issues.add('Informe a comissão');
    }
    for (const variant of product.variants) {
      const sku = (variant.sku ?? '').trim().toUpperCase();
      if (!sku) issues.add('Informe o SKU');
      else if ((skuCount.get(sku) ?? 0) > 1) issues.add('SKU duplicado');
      if (!Number.isFinite(variant.priceCents) || variant.priceCents <= 0 || variant.priceCents < variant.minPriceCents) issues.add('Revise o preço de venda');
      if (!tracksInventory(product)) continue;
      const stock = stocks.get(product.id + ':' + variant.id);
      if (!stock) issues.add('Saldo ausente');
      else if (stock.onHand < stock.reserved || stock.reserved < 0) issues.add('Reserva inconsistente');
      else if (stock.onHand === stock.reserved) issues.add('Sem unidades disponíveis');
      else if (stock.onHand - stock.reserved - expired(stock) <= variant.reorderPoint) issues.add('Reposição recomendada');
    }
    if (product.productType === 'bundle') {
      if (!product.bundleComponents?.length) issues.add('Kit sem componentes');
      const required = new Map<string, number>();
      for (const part of product.bundleComponents ?? []) {
        const child = catalog.get(part.productId);
        const key = part.productId + ':' + part.variantId;
        const stock = stocks.get(key);
        const needed = (required.get(key) ?? 0) + part.quantity;
        required.set(key, needed);
        if (!child || child.status !== 'active' || !tracksInventory(child) || !Number.isInteger(part.quantity) || part.quantity < 1 ||
            !child.variants.some(row => row.id === part.variantId)) issues.add('Revise os componentes do kit');
        else if (!stock || stock.onHand - stock.reserved - expired(stock) < needed) issues.add('Estoque insuficiente para o kit');
      }
    }
    return issues.size ? [{ product, issues: [...issues] }] : [];
  });
}

export function CommerceHealth({ products, inventory, edit, inspect }: {
  products: CommerceProduct[]; inventory: InventoryItem[];
  edit: (product: CommerceProduct) => void; inspect: () => void;
}) {
  const hidden = useHubPrivacy();
  const [visible, setVisible] = useState(5);
  const rows = useMemo(() => diagnostics(products, inventory), [products, inventory]);
  if (!products.some(item => item.status === 'active')) return null;
  return <details className="ecom-panel">
    <summary className="cursor-pointer font-semibold text-sm">
      Saúde do lançamento e estoque · {hidden ? '****' : rows.length ? rows.length + ' produto(s) para revisar' : 'Sem pendências detectadas'}
    </summary>
    <p className="mt-2 text-xs text-text-muted">Produtos ativos · cadastro, preços, variantes, reservas, kits e afiliados</p>
    {rows.slice(0, visible).map(({product, issues}) => <div key={product.id} className="flex flex-wrap items-center justify-between gap-2 py-3 border-b border-text-muted/15">
      <div className="text-sm"><strong>{product.name}</strong><p className="text-xs text-text-muted">{issues.join(' · ')}</p></div>
      <button className="ecom-text-button" onClick={() => edit(product)}><Pencil size={14}/> Revisar produto</button>
    </div>)}
    <div className="flex flex-wrap gap-4 mt-3">
      {visible < rows.length && <button className="ecom-text-button" onClick={() => setVisible(n => n + 10)}>Ver mais</button>}
      <button className="ecom-text-button" onClick={inspect}>Conferir estoque</button>
    </div>
  </details>;
}

function cell(value: string) {
  const clean = String(value ?? '').replace(/[\r\n\t]/g, ' ').replaceAll('"', '""');
  return '"' + (/^\s*[=+@-]/.test(clean) ? "'" : '') + clean + '"';
}

function download(orders: CommerceOrder[], days: number) {
  if (document.documentElement.dataset.hubPrivacy === 'active') return;
  const money = (amount: number) => (amount / 100).toFixed(2).replace('.', ',');
  const lines = orders.map(order => [
    order.code, new Date(order.createdAt).toLocaleString('pt-BR'), order.channel, order.source ?? '',
    order.campaign ?? '', order.status, money(order.totalCents),
    money(order.refundCents ?? order.returnDetails?.refundCents ?? (order.status === 'returned' ? order.totalCents : 0)),
    money(netOrderRevenue(order)),
  ].map(cell).join(';'));
  const headers = 'Pedido;Criação;Canal;Origem;Campanha;Status;Total (R$);Reembolsos (R$);Receita reconhecida (R$)';
  const blob = new Blob(['\uFEFF', [headers, ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const anchor = document.createElement('a');
  anchor.href = URL.createObjectURL(blob);
  anchor.download = 'commerce-pedidos-' + days + '-dias.csv';
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
}

export function OrderExport({orders, days}: {orders: CommerceOrder[]; days: number}) {
  const hidden = useHubPrivacy();
  return <button className="ecom-button ecom-button-secondary" disabled={hidden || !orders.length}
    onClick={() => download(orders, days)}>
    <Download size={15}/> {hidden ? 'CSV bloqueado por privacidade' : 'Exportar pedidos em CSV'}
  </button>;
}
