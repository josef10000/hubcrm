import type { CommerceChannelSettings, CommerceOrder, CommerceOrderLine } from './contracts';

import { contributionCents, lineRevenue, netOrderRevenue, isSettled } from '@/shared/commercialRevenue';
export { netOrderRevenue, isSettled };

function lineCost(order: CommerceOrder, line: CommerceOrderLine) {
  return order.returnDetails?.condition === 'resellable' || line.affiliateCommissionPercent !== undefined
    ? 0 : line.qty * line.unitCostCents;
}

export function orderContribution(order: CommerceOrder, settings: CommerceChannelSettings) {
  return contributionCents(order, order.packaging ? { ...settings, packingCents: order.packaging.quantity * order.packaging.unitCostCents } : settings);
}

export function productTotals(orders: CommerceOrder[]) {
  const rows = new Map<string, { name: string; units: number; revenue: number; cost: number }>();
  for (const order of orders) {
    if (!isSettled(order)) continue;
    const revenue = netOrderRevenue(order);
    const weight = order.lines.reduce((sum, line) => sum + lineRevenue(line), 0);
    let cumulative = 0;
    let allocated = 0;
    // Cumulative rounding keeps product rows in exact agreement with the order.
    for (const line of order.lines) {
      const item = rows.get(line.productId) ?? { name: line.productName || line.sku, units: 0, revenue: 0, cost: 0 };
      cumulative += weight ? lineRevenue(line) : 1;
      const next = Math.round(revenue * cumulative / (weight || order.lines.length));
      item.units += line.qty;
      item.revenue += next - allocated;
      item.cost += lineCost(order, line);
      allocated = next;
      rows.set(line.productId, item);
    }
  }
  return rows;
}
