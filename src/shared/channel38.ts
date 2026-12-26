export type Costs38 = {
  source: string;
  month: string;
  media: number;
  unit: number;
  fee: number;
  tax: number;
  fixed: number;
};
export type Sales38 = { month: string; source: string; gross: number; refund: number; count: number };
type Payment = {
  amount?: number;
  currency?: string;
  status?: string;
  paidAt?: number;
  paymentId?: string;
  refundCents?: number;
  attribution?: { utmSource?: string };
  journey?: { identityConflict?: boolean; lastTouch?: { source?: string; at?: number } };
};
export function monthly38(orders: Payment[]) {
  const groups = new Map<string, Sales38>();
  const seen = new Set<string>();
  let skipped = 0;
  for (const o of orders) {
    if (!['paid', 'refunded', 'returned', 'chargeback'].includes(o.status || '')) continue;
    const gross = Math.round(Number(o.amount) * 100);
    const refund = o.status === 'paid' ? (o.refundCents ?? 0) : gross;
    if (
      (o.currency && o.currency !== 'BRL') ||
      !Number.isFinite(o.amount) ||
      !Number.isSafeInteger(gross) ||
      gross < 0 ||
      !Number.isSafeInteger(refund) ||
      refund < 0 ||
      refund > gross ||
      !o.paidAt ||
      o.paidAt < 1 ||
      o.paidAt > 8.64e15 ||
      !Number.isFinite(o.paidAt)
    ) {
      skipped++;
      continue;
    }
    if (o.paymentId && seen.has(o.paymentId)) {
      skipped++;
      continue;
    }
    if (o.paymentId) seen.add(o.paymentId);
    const touch = o.journey?.lastTouch;
    const raw = o.journey?.identityConflict
      ? 'origem conflitante'
      : o.attribution?.utmSource || (touch?.at && touch.at <= o.paidAt ? touch.source : '');
    const source =
      typeof raw === 'string' && raw.trim() ? raw.trim().toLowerCase().slice(0, 100) : 'sem origem';
    const month = new Date(o.paidAt - 10800000).toISOString().slice(0, 7);
    const key = JSON.stringify([source, month]);
    const row = groups.get(key) ?? { source, month, count: 0, gross: 0, refund: 0 };
    row.gross += gross;
    row.refund += refund;
    row.count++;
    groups.set(key, row);
  }
  return { sales: [...groups.values()], skipped };
}
export function contribution38(s: Sales38, c: Costs38) {
  const revenue = s.gross - s.refund;
  const fees = Math.round((s.gross * c.fee) / 10000);
  const taxes = Math.round((revenue * c.tax) / 10000);
  const expense = c.media + c.fixed + s.count * c.unit + fees + taxes;
  const profit = revenue - expense;
  return { revenue, fees, taxes, expense, profit, margin: revenue ? profit / revenue : null };
}
