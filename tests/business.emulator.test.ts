import { randomUUID } from 'node:crypto';
import { expect, test } from 'vitest';
import { admin, db } from '../api/_utils/firebase';
import { schedulePulse, handleInsights } from '../api/_growth/insights';
import { radar } from '../api/_growth/radar';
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
    expect(result.sales.filter((row) => row.estimated)).toHaveLength(1);
    expect(result.sales.reduce((sum, row) => sum + row.cents, 0)).toBe(5500);
  } finally {
    await app.delete();
  }
});

test('agenda do Pulse preserva o resumo, o alerta e o chat em reexecução concorrente', async () => {
  expect(process.env.FIRESTORE_EMULATOR_HOST).toMatch(/^(localhost|127\.0\.0\.1):\d+$/);
  const app = admin.initializeApp({ projectId: 'demo-hubcrm-rules' });
  try {
    const id = randomUUID();
    const org = db.collection('organizations').doc(id);
    const sample = {
      externalId: 'sample',
      source: 'Pesquisa',
      title: 'Teste',
      note: 'Evidência',
      url: 'https://example.org/',
    };
    await radar(id, 'worker-research', sample);
    await radar(id, 'worker-research', sample);
    const pending = await org.collection('enterpriseResearch').get();
    expect(pending.size).toBe(1);
    expect((await org.collection('ideas').get()).empty).toBe(true);
    await radar(id, 'review-research', { id: pending.docs[0].id, accept: true }, id);
    expect((await org.collection('ideas').get()).size).toBe(1);
    const now = Date.parse('2026-12-12T11:00:00Z');
    await org.collection('orders').add({ status: 'paid', paidAt: now - 86400000, amount: 27 });
    await org.collection('growth_daily').add({ day: '2026-12-11', steps: { session_started: 10 } });
    await handleInsights(id, id, 'pulse-save', { periods: ['daily', 'weekly', 'monthly'], channels: ['chat'] });
    await Promise.all([schedulePulse(id, now), schedulePulse(id, now)]);
    const snapshots = await org.collection('enterprisePulse').get();
    expect(snapshots.size).toBe(1);
    expect(snapshots.docs[0].get('summary')).toContain('27,00');
    expect(snapshots.docs[0].get('summary')).toContain('10 sessões');
    expect(snapshots.docs[0].get('deliveries.chat')).toBe('enviado');
    const alerts = await db.collection('system_alerts').where('orgId', '==', id).get();
    expect(alerts.size).toBe(1);
    const messages = await org
      .collection('chats')
      .doc('pulse_' + id)
      .collection('messages')
      .get();
    expect(messages.size).toBe(1);
    expect(messages.docs[0].get('text')).not.toContain('27,00');
  } finally {
    await app.delete();
  }
});
