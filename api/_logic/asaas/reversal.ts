import { emit20 } from '../../_operations/events20.js';
import { ledger40 } from './ledger40.js';
import { db } from '../../_utils/firebase.js';
import type { WebhookPayment } from './webhookPayload.js';

export function reversal(event: string, p: WebhookPayment, gross: number, previous = 0) {
  const dispute = event === 'PAYMENT_CHARGEBACK_REQUESTED';
  const partial = event === 'PAYMENT_PARTIALLY_REFUNDED';
  const cents = partial
    ? (p.refunds || []).filter((r) => r.status === 'DONE').reduce((a, r) => a + Math.round(r.value * 100), 0)
    : gross;
  if (
    !Number.isSafeInteger(gross) ||
    gross <= 0 ||
    !Number.isSafeInteger(cents) ||
    cents <= 0 ||
    cents > gross
  )
    throw Error('Estorno exige conciliação');
  const refundCents = Math.max(cents, previous);
  return { refundCents, status: dispute ? 'chargeback' : refundCents === gross ? 'refunded' : 'paid' };
}

export async function reversePayment(
  client: FirebaseFirestore.QueryDocumentSnapshot,
  p: WebhookPayment,
  event: string,
  id?: string,
) {
  const root = client.ref.parent.parent;
  if (!root || !p.customer || client.get('asaasCustomerId') !== p.customer) throw Error('Cliente divergente');
  const order = root.collection('orders').doc(p.id);
  const finance = root.collection('transactions').doc('asaas_' + p.id);
  const change = await db.runTransaction(async (t) => {
    const [o, f] = await t.getAll(order, finance);
    if (
      !o.exists ||
      !f.exists ||
      o.get('clientId') !== client.id ||
      f.get('clientId') !== client.id ||
      o.get('paymentId') !== p.id
    )
      throw Error('Pagamento pendente de conciliação');
    const gross = Math.round(o.get('amount') * 100);
    const previous = o.get('refundCents') ?? 0;
    const next = reversal(event, p, gross, previous);
    if (previous >= next.refundCents && !(o.get('status') === 'chargeback' && event === 'PAYMENT_REFUNDED'))
      return;
    const updatedAt = Date.now();
    const tracked = o.get('ledger40');
    const recorded = ledger40(
      t,
      root,
      o.get('offerId'),
      o.get('paidAt'),
      tracked ? 0 : gross,
      next.refundCents - (tracked ? previous : 0),
      tracked ? 0 : 1,
    );
    t.update(order, { ...next, updatedAt, ledger40: recorded });
    t.set(order.collection('reversals').doc(id || event + '_' + next.refundCents), {
      ...next,
      event,
      updatedAt,
      delta: next.refundCents - previous,
    });
    const originalNet = f.get('originalNet') ?? f.get('netAmount') ?? o.get('amount');
    t.update(finance, {
      originalNet,
      originalAmount: o.get('amount'),
      amount: (gross - next.refundCents) / 100,
      netAmount: Math.max(0, Math.round(originalNet * 100) - next.refundCents) / 100,
      refundCents: next.refundCents,
      reversalStatus: next.status,
      updatedAt,
    });
    return {
      amountCents: next.refundCents - previous,
      total: next.refundCents,
      at: updatedAt,
      product: o.get('offerId'),
      attribution: o.get('attribution') || {},
    };
  });
  if (change?.amountCents && event !== 'PAYMENT_CHARGEBACK_REQUESTED') {
    const a = change.attribution;
    await emit20(root.id, {
      id: 'refund_' + p.id + '_' + change.total,
      type: 'refund_confirmed',
      source: 'asaas',
      occurredAt: change.at,
      correlation:
        a.journeySiteId && a.sessionId ? JSON.stringify([a.journeySiteId, a.sessionId]) : 'asaas_' + p.id,
      product: change.product,
      channel: a.utmSource || a.source,
      campaign: a.utmCampaign || a.campaign,
      amountCents: change.amountCents,
      currency: 'BRL',
    });
  }
}
