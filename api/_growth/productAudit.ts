import { orgRef } from '../_operations/store.js';
import { expiringCache } from '../_utils/expiringCache.js';
import type { Audit } from '../../src/shared/products/productAudit.js';
import { period } from './report.js';
import { brDay } from '../../src/shared/intelligence.js';
import { aggregate } from './productAuditModel.js';
const cache = expiringCache<Audit>(300000, 16);
export function productAudit(orgId: string) {
  const at = Date.now();
  const range = period(brDay(at - 29 * 86400000), brDay(at));
  return cache.get(JSON.stringify([orgId, range.to]), async () => {
    const root = orgRef(orgId);
    const max = 500;
    const [products, orders, transactions, clients] = await Promise.all([
      root
        .collection('ecommerce_products')
        .select(
          'name',
          'category',
          'variants',
          'channelMappings',
          'supplierId',
          'updatedAt',
          'status',
          'salesModel',
        )
        .limit(max + 1)
        .get(),
      root
        .collection('ecommerce_orders')
        .where('paidAt', '>=', range.start)
        .where('paidAt', '<=', range.end)
        .select('status', 'lines', 'channel')
        .limit(max + 1)
        .get(),
      root
        .collection('transactions')
        .where('date', '>=', range.start)
        .where('date', '<=', range.end)
        .select('offerId', 'status', 'amount', 'type')
        .limit(max + 1)
        .get(),
      root
        .collection('clients')
        .select('name', 'email', 'whatsapp')
        .limit(max + 1)
        .get(),
    ]);
    return aggregate({
      at,
      partial: [products, orders, transactions, clients].some((s) => s.size > max),
      products: products.docs.slice(0, max).map((d) => ({ ...d.data(), id: d.id })),
      orders: orders.docs.slice(0, max).map((d) => d.data()),
      transactions: transactions.docs.slice(0, max).map((d) => d.data()),
      clients: clients.docs.slice(0, max).map((d) => d.data()),
    });
  });
}
