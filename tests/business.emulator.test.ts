import { randomUUID } from 'node:crypto';
import { expect, test } from 'vitest';
import { admin, db } from '../api/_utils/firebase';
import { business } from '../api/_growth/business';

test('consolida receitas com pagamento repetido, estorno e pedido sem paidAt', async () => {
  expect(process.env.FIRESTORE_EMULATOR_HOST).toMatch(/^(localhost|127\.0\.0\.1):\d+$/);
  const app = admin.initializeApp({ projectId: 'demo-hubcrm-rules' });
  try {
    const id = randomUUID();
    const org = db.collection('organizations').doc(id);
    const paidAt = Date.parse('2026-12-11T12:00:00Z');
    const status = 'paid';
    const digital = { paidAt, status, paymentId: 'abc', amount: 15 };
    const physical = { createdAt: paidAt, status, lines: [], totalCents: 2000 };
    await Promise.all([
      org.collection('orders').add(digital),
      org.collection('orders').add(digital),
      org.collection('growth_affiliate_orders').add({ paidAt, status, commissionCents: 500 }),
      org.collection('ecommerce_orders').add({ ...physical, refundCents: 500 }),
      org.collection('ecommerce_orders').add({ ...physical, paidAt }),
    ]);
    const result = await business(id, '2026-12-11', '2026-12-11');
    expect(result.sales).toHaveLength(4);
    expect(result.duplicates).toBe(1);
    expect(result.sales.filter(row => row.estimated)).toHaveLength(1);
    expect(result.sales.reduce((sum, row) => sum + row.cents, 0)).toBe(5500);
  } finally {
    await app.delete();
  }
});
