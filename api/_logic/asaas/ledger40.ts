import { FieldValue } from 'firebase-admin/firestore';
export function ledger40(
  t: FirebaseFirestore.Transaction,
  root: FirebaseFirestore.DocumentReference,
  offer: unknown,
  paidAt: number,
  gross: number,
  refund: number,
  count: number,
) {
  if (typeof offer !== 'string' || !offer || offer.includes('/') || !Number.isFinite(paidAt)) return false;
  const day = new Date(paidAt).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
  const totals = root.collection('offers').doc(offer).collection('ledger40');
  for (const key of [day, day.slice(0, 7)]) {
    t.set(
      totals.doc(key),
      {
        period: key,
        unit: key === day ? 'day' : 'month',
        gross: FieldValue.increment(gross),
        refund: FieldValue.increment(refund),
        orders: FieldValue.increment(count),
        updatedAt: Date.now(),
      },
      { merge: true },
    );
  }
  return true;
}
