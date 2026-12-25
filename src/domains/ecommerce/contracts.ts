export type CommerceStatus = 'draft' | 'active' | 'archived';
export type CommerceProductType = 'physical' | 'bundle';
export type VariantStock = { id: string; sku: string; barcode?: string; color: string; size: string; costCents: number; priceCents: number; minPriceCents: number; reorderPoint: number; imageUrl?: string; channelPrices?: Record<string, number> };
export type BundleComponent = { productId: string; variantId: string; quantity: number };
export type CommerceChannelMapping = { channelId: string; externalProductId: string; externalVariantIds?: Record<string, string>; lastSyncedPriceCents?: number; lastSyncedAvailable?: number; syncState?: 'not_connected' | 'in_sync' | 'price_conflict' | 'stock_conflict' | 'error'; checkedAt?: number };
export type CommerceProduct = { priceHistory?: {at:number;sku:string;from:number|null;to:number}[]; id: string; name: string; description: string; category: string; brand: string; supplierId: string; status: CommerceStatus; variants: VariantStock[]; imageUrls: string[]; tags: string[]; material: string; composition: string; weightGrams: number; productType?: CommerceProductType; salesModel?: 'owned' | 'affiliate'; trackInventory?: boolean; affiliateUrl?: string; affiliateCommissionPercent?: number; bundleComponents?: BundleComponent[]; channelMappings?: CommerceChannelMapping[]; publicSlug?: string; seoTitle?: string; seoDescription?: string; storefrontEnabled?: boolean; fulfillmentInstructions?: string; createdAt: number; updatedAt: number };
export type StockLot = {code:string; quantity:number; expires:string};
export type InventoryItem = { lots?: StockLot[]; slots?:number; id: string; productId: string; variantId: string; onHand: number; reserved: number; location: string; updatedAt: number };
export type CommerceSupplier = { id: string; name: string; contact: string; email: string; phone: string; taxId: string; leadDays: number; minimumOrderCents: number; notes: string; createdAt: number; updatedAt: number };
export type PurchaseOrder = { id: string; supplierId: string; supplierName: string; status: 'ordered' | 'partial' | 'received' | 'cancelled'; lines: { productId: string; variantId: string; sku: string; productName: string; qtyOrdered: number; qtyReceived: number; unitCostCents: number }[]; freightCents: number; notes: string; createdAt: number; updatedAt: number };
export type CommerceOrderLine = { productId: string; variantId: string; sku: string; productName: string; qty: number; unitPriceCents: number; unitCostCents: number; affiliateCommissionPercent?: number; inventoryComponents?: { productId: string; variantId: string; sku: string; qty: number }[] };
export type CommerceReturnDetails = { reason: string; condition: 'resellable' | 'damaged' | 'not_applicable'; refundCents: number; note: string; processedAt: number };
export type CommerceOrder = { packaging?:{name:string; quantity:number; unitCostCents:number}; id: string; paidAt?: number; code: string; channel: string; source?: string; campaign?: string; content?: string; customerName: string; customerContact?: string; shippingAddress?: string; shippingMethod?: string; status: 'awaiting_payment' | 'paid' | 'picking' | 'shipped' | 'delivered' | 'cancelled' | 'returned'; lines: CommerceOrderLine[]; subtotalCents: number; discountCents: number; shippingCents: number; totalCents: number; refundCents?: number; returnDetails?: CommerceReturnDetails; notes: string; trackingCode: string; createdAt: number; updatedAt: number };
export type InventoryMovement = { id: string; productId: string; variantId: string; sku: string; kind: 'receipt' | 'sale' | 'adjustment' | 'return' | 'reservation_release'; quantity: number; note: string; referenceId: string; createdAt: number };
export type CommerceChannelSettings = { id: string; name: string; marketplacePercent: number; paymentPercent: number; taxPercent: number; packingCents: number; shippingSubsidyCents: number; returnRatePercent: number; updatedAt: number };
export type CommerceStoreLink = { id: string; name: string; platform: 'own_store' | 'marketplace' | 'mercado_livre' | 'amazon' | 'shopee' | 'tiktok_shop' | 'magalu' | 'shopify' | 'nuvemshop' | 'woocommerce' | 'other'; storefrontUrl: string; adminUrl: string; notes: string; integrationStatus: 'not_connected' | 'connected' | 'attention'; createdAt: number; updatedAt: number };
export type CommerceData = { products: CommerceProduct[]; inventory: InventoryItem[]; suppliers: CommerceSupplier[]; purchases: PurchaseOrder[]; orders: CommerceOrder[]; movements: InventoryMovement[]; channelSettings: CommerceChannelSettings[] };

export const tracksInventory = (product: CommerceProduct) => product.productType === 'bundle' ? false : product.trackInventory ?? product.salesModel !== 'affiliate';
export const productTypeLabel = (type?: CommerceProductType) => type === 'bundle' ? 'Kit físico' : 'Produto físico';

export const cents = (value: string | number) => {
  const number = typeof value === 'number' ? value : Number(value.replace(',', '.'));
  return Number.isFinite(number) ? Math.round(number * 100) : 0;
};
export const storedCents = (value: string | number) => typeof value === 'string' ? cents(value) : Math.round(value);
export const brl = (value: number) => (value / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const marginPercent = (costCents: number, priceCents: number) => priceCents > 0 ? ((priceCents - costCents) / priceCents) * 100 : 0;
