export type CommerceStatus = 'draft' | 'active' | 'archived';
export type VariantStock = { id: string; sku: string; barcode?: string; color: string; size: string; costCents: number; priceCents: number; minPriceCents: number; reorderPoint: number; imageUrl?: string };
export type CommerceProduct = { id: string; name: string; description: string; category: string; brand: string; supplierId: string; status: CommerceStatus; variants: VariantStock[]; imageUrls: string[]; tags: string[]; material: string; composition: string; weightGrams: number; createdAt: number; updatedAt: number };
export type InventoryItem = { id: string; productId: string; variantId: string; onHand: number; reserved: number; location: string; updatedAt: number };
export type CommerceSupplier = { id: string; name: string; contact: string; email: string; phone: string; taxId: string; leadDays: number; minimumOrderCents: number; notes: string; createdAt: number; updatedAt: number };
export type PurchaseOrder = { id: string; supplierId: string; supplierName: string; status: 'ordered' | 'partial' | 'received' | 'cancelled'; lines: { productId: string; variantId: string; sku: string; productName: string; qtyOrdered: number; qtyReceived: number; unitCostCents: number }[]; freightCents: number; notes: string; createdAt: number; updatedAt: number };
export type CommerceOrder = { id: string; code: string; channel: string; customerName: string; customerContact?: string; shippingAddress?: string; shippingMethod?: string; status: 'awaiting_payment' | 'paid' | 'picking' | 'shipped' | 'delivered' | 'cancelled' | 'returned'; lines: { productId: string; variantId: string; sku: string; productName: string; qty: number; unitPriceCents: number; unitCostCents: number }[]; subtotalCents: number; discountCents: number; shippingCents: number; totalCents: number; notes: string; trackingCode: string; createdAt: number; updatedAt: number };
export type InventoryMovement = { id: string; productId: string; variantId: string; sku: string; kind: 'receipt' | 'sale' | 'adjustment' | 'return' | 'reservation_release'; quantity: number; note: string; referenceId: string; createdAt: number };
export type CommerceData = { products: CommerceProduct[]; inventory: InventoryItem[]; suppliers: CommerceSupplier[]; purchases: PurchaseOrder[]; orders: CommerceOrder[]; movements: InventoryMovement[] };

export const cents = (value: string | number) => {
  const number = typeof value === 'number' ? value : Number(value.replace(',', '.'));
  return Number.isFinite(number) ? Math.round(number * 100) : 0;
};
export const storedCents = (value: string | number) => typeof value === 'string' ? cents(value) : Math.round(value);
export const brl = (value: number) => (value / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const marginPercent = (costCents: number, priceCents: number) => priceCents > 0 ? ((priceCents - costCents) / priceCents) * 100 : 0;
