import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { verifyHubOwner } from '../../_utils/authMiddleware.js';
import { db } from '../../_utils/firebase.js';
import { AsaasApiError, asaasRequest } from '../../_utils/asaas.js';

const request = z.object({
  orgId: z.string().min(1).max(128).regex(/^[^/]+$/),
  ids: z.array(z.string().min(1).max(256).regex(/^[^/]+$/)).min(1).max(8),
});
const payment = z.object({
  id: z.string().min(1),
  customer: z.string(),
  subscription: z.string().nullish(),
  status: z.string(),
  deleted: z.boolean().optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  invoiceUrl: z.string().nullish(),
});
const page = z.object({ data: z.array(payment), hasMore: z.boolean() });

async function reconcile(snapshot: FirebaseFirestore.DocumentSnapshot) {
  const client = snapshot.data();
  if (!client?.asaasCustomerId || client.isCourtesy || client.status === 'Cancelado') return 'skipped';
  const customer = client.asaasCustomerId;
  const subscription = client.asaasSubscriptionId || client.currentSubscriptionId;
  const paymentId = client.currentPaymentId || client.checkoutPaymentId;
  const params = new URLSearchParams({ customer, limit: '100' });
  if (subscription) params.set('subscription', subscription);
  // A customer may have multiple purchases. Never pick an unrelated invoice.
  const result = paymentId && !subscription
    ? { data: [payment.parse(await asaasRequest('/payments/' + encodeURIComponent(paymentId), 'GET'))], hasMore: false }
    : page.parse(await asaasRequest('/payments?' + params, 'GET'));
  if (result.hasMore) return 'review';
  const rows = result.data.filter(row => !row.deleted);
  if (!rows.length) return 'missing';
  if (rows.some(row => row.customer !== customer || (subscription ? row.subscription !== subscription : paymentId && row.id !== paymentId))) return 'review';
  if (!subscription && !paymentId) {
    if (rows.length !== 1) return 'review';
    const matches = await snapshot.ref.parent.where('asaasCustomerId', '==', customer).limit(2).get();
    if (matches.size !== 1 || matches.docs[0].id !== snapshot.id) return 'review';
  }
  rows.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const target = rows.find(row => row.status === 'OVERDUE') ?? rows.find(row => row.status === 'PENDING') ?? rows[rows.length - 1];
  const paid = ['RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH'].includes(target.status);
  if (!paid && !['OVERDUE', 'PENDING'].includes(target.status)) return 'review';
  const patch: Record<string, string> = { paymentStatus: paid ? 'RECEIVED' : target.status };
  if (target.status === 'OVERDUE') patch.status = 'Inadimplente';
  if (paid && client.status === 'Inadimplente') patch.status = 'Ativo';
  if (!paid) patch.nextDueDate = target.dueDate;
  if (target.invoiceUrl?.startsWith('https://')) patch.invoiceUrl = target.invoiceUrl;
  if (Object.entries(patch).every(([key, value]) => client[key] === value)) return 'unchanged';
  // Skip a concurrent edit or webhook instead of overwriting its fresher data.
  await snapshot.ref.update(patch, { lastUpdateTime: snapshot.updateTime! });
  return 'updated';
}

export default async function syncPayments(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  const uid = await verifyHubOwner(req, res);
  if (!uid) return;
  const input = request.safeParse(req.body);
  if (!input.success) return res.status(400).json({ error: 'Lote inválido.' });
  const { orgId, ids } = input.data;
  const profile = await db.collection('profiles').doc(uid).get();
  if ((profile.data()?.orgId || uid) !== orgId || orgId === 'pending') return res.status(403).end();
  const clients = db.collection('organizations').doc(orgId).collection('clients');
  const snapshots = await db.getAll(...Array.from(new Set(ids), id => clients.doc(id)));
  const results = await Promise.all(snapshots.map(async snapshot => {
    try {
      return { id: snapshot.id, status: await reconcile(snapshot) };
    } catch (error) {
      const status = error instanceof AsaasApiError && error.status === 429 ? 'limited' : 'failed';
      return { id: snapshot.id, status };
    }
  }));
  return res.status(200).json({ results });
}
