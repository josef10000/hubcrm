import { describe, it, expect } from 'vitest';
import { logPrices, available } from './catalog19';
import type { CommerceProduct, InventoryItem, VariantStock } from './contracts';
const variant = { sku: 'camisa', id: 'a', priceCents: 2000 } as VariantStock;
const product = { id: 'p', variants: [variant] } as CommerceProduct;
describe('Catálogo 19.1', () => {
  it('preserva preços anteriores e ignora edições sem troca de preço', () => {
    const priceHistory = logPrices(undefined, [variant], 1);
    expect(logPrices({ ...product, priceHistory }, [variant], 2)).toEqual(priceHistory);
    const next = logPrices({ ...product, priceHistory }, [{ ...variant, priceCents: 2500 }], 3);
    expect(next[0]).toEqual({ from: 2000, to: 2500, at: 3, sku: 'camisa' });
    expect(next[1]).toEqual(priceHistory[0]);
  });
  it('desconta reservas e não inventa saldo para SKU sem registro', () => {
    expect(available(product, new Map())).toBeNull();
    const inventory = new Map([['p:a', { onHand: 8, reserved: 2 } as InventoryItem]]);
    expect(available(product, inventory)).toBe(6);
    expect(available({ ...product, salesModel: 'affiliate' }, inventory)).toBeNull();
  });
});
