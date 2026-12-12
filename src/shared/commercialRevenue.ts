type RevenueLine = {
  unitCostCents?: number;
  unitPriceCents: number;
  qty: number;
  affiliateCommissionPercent?: number;
};
type RevenueOrder = {
  status: string;
  subtotalCents: number;
  shippingCents: number;
  discountCents: number;
  totalCents: number;
  refundCents?: number;
  returnDetails?: { refundCents: number; condition?: string };
  lines: RevenueLine[];
};

export const isSettled = (order: { status: string }) =>
  ['paid', 'picking', 'shipped', 'delivered', 'returned'].includes(order.status);

export function lineRevenue(line: RevenueLine) {
  const amount = line.unitPriceCents * line.qty;
  return line.affiliateCommissionPercent === undefined
    ? amount
    : Math.round((amount * line.affiliateCommissionPercent) / 100);
}

// Allocate discounts and refunds proportionally. A refund of an affiliate sale
// reverses only our share. Legacy returns without an amount are full refunds.
export function netOrderRevenue(order: RevenueOrder) {
  if (!isSettled(order)) return 0;
  const refund =
    order.refundCents ?? order.returnDetails?.refundCents ?? (order.status === 'returned' ? order.totalCents : 0);
  const net = Math.max(0, order.totalCents - refund);
  if (!order.lines.some((line) => line.affiliateCommissionPercent !== undefined)) return net;
  const base = order.lines.reduce((sum, line) => sum + lineRevenue(line), 0);
  const items = Math.max(0, order.subtotalCents - order.discountCents);
  const earned = (order.subtotalCents ? (base * items) / order.subtotalCents : 0) + order.shippingCents;
  return order.totalCents ? Math.round((earned * net) / order.totalCents) : 0;
}

type Expenses = {
  marketplacePercent: number;
  paymentPercent: number;
  taxPercent: number;
  packingCents: number;
  shippingSubsidyCents: number;
};
export function contributionCents(order: RevenueOrder, settings: Expenses) {
  if (!isSettled(order)) return 0;
  const net = netOrderRevenue(order);
  const costs = order.lines.reduce(
    (sum, line) =>
      sum +
      (order.returnDetails?.condition === 'resellable' || line.affiliateCommissionPercent !== undefined
        ? 0
        : line.qty * Number(line.unitCostCents)),
    0,
  );
  const variable = Math.round(
    (net * (settings.marketplacePercent + settings.paymentPercent + settings.taxPercent)) / 100,
  );
  return net - costs - variable - settings.packingCents - settings.shippingSubsidyCents;
}
