import { tracksInventory, type CommerceProduct, type InventoryItem, type VariantStock } from './contracts';
import { expired } from './warehouse';

export function logPrices(
  previous: Pick<CommerceProduct, 'variants' | 'priceHistory'> | undefined,
  next: VariantStock[],
  at: number,
) {
  const history = previous?.priceHistory ?? [];
  const before = new Map(previous?.variants.map((v) => [v.id, v.priceCents]));
  const changes = next
    .filter((v) => v.priceCents !== before.get(v.id))
    .map((v) => ({ at, sku: v.sku, from: before.get(v.id) ?? null, to: v.priceCents }));
  return [...changes, ...history].slice(0, 100);
}

export function available(product: CommerceProduct, balances: Map<string, InventoryItem>) {
  if (!tracksInventory(product) || !product.variants.length) return null;
  let total = 0;
  for (const v of product.variants) {
    const row = balances.get(product.id + ':' + v.id);
    if (!row) return null;
    total += Math.max(0, row.onHand - row.reserved - expired(row));
  }
  return total;
}
