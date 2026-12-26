export type Scope = { org: string; brandId: string; contactId: string };
type Click = Scope & { at: number; campaignId: string; eligible: boolean };
type Order = Scope & {
  orderId: string;
  paidAt: number;
  gross: number;
  refund: number;
  fees: number;
  tax: number;
  cost: number;
};
const day = 86400000;
export function attribute(orders: Order[], clicks: Click[], days = 7) {
  const seen = new Set<string>();
  if (!Number.isInteger(days) || days < 1 || days > 365) throw Error('Janela inválida');
  return orders.flatMap((o) => {
    const key = JSON.stringify([o.org, o.orderId]);
    if (seen.has(key)) return [];
    const hit = clicks
      .filter(
        (c) =>
          c.eligible &&
          c.org === o.org &&
          c.brandId === o.brandId &&
          c.contactId === o.contactId &&
          c.at <= o.paidAt &&
          c.at >= o.paidAt - days * day,
      )
      .sort((a, b) => b.at - a.at || a.campaignId.localeCompare(b.campaignId))[0];
    if (!hit) return [];
    seen.add(key);
    return [
      {
        orderId: o.orderId,
        brandId: o.brandId,
        campaignId: hit.campaignId,
        net: o.gross - o.refund,
        contribution: o.gross - o.refund - o.tax - o.fees - o.cost,
      },
    ];
  });
}
export type Job = Scope & { campaignId: string; version: number; purpose: string; scheduledAt: number };
export type Gate = {
  confirmed: boolean;
  authorized: boolean;
  suppressed: boolean;
  lastRevokedAt: number;
  approvedAt: number;
  approvedVersion: number;
  ready: boolean;
  sent24h: number;
  limit: number;
  alreadyProcessed: boolean;
};
export function evaluate(job: Job, g: Gate, now: number) {
  return (
    g.ready &&
    g.confirmed &&
    g.authorized &&
    !g.suppressed &&
    !g.alreadyProcessed &&
    g.approvedAt > g.lastRevokedAt &&
    g.approvedVersion === job.version &&
    job.scheduledAt <= now &&
    g.sent24h < g.limit
  );
}
export interface Providers28 {
  email: { deliver: (job: Job, key: string) => Promise<{ providerId: string }> };
  validation: { check: (email: string) => Promise<'valid' | 'invalid' | 'unknown'> };
  automation: { enqueue: (job: Job, key: string) => Promise<void> };
  inbox: { sync: (brandId: string, cursor?: string) => Promise<{ cursor: string }> };
  analytics: { clicks: (brandId: string, since: number) => Promise<Click[]> };
  commerce: { paid: (brandId: string, since: number) => Promise<Order[]> };
  ai: {
    draft: (input: {
      brandId: string;
      article: string;
      productId: string;
      tone: string;
      budgetCents: number;
    }) => Promise<{ subject: string; text: string; costCents: number }>;
  };
}
