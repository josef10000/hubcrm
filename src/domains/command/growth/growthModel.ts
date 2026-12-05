import type {
  DailyMetric,
  EventKind,
  GrowthOrder,
  GrowthOverview,
  GrowthSession,
  ChannelObservation,
} from "@/shared/growth/contracts";
export interface GrowthFilters {
  product: string;
  niche: string;
  channel: string;
  profile: string;
}
export type FunnelStage = EventKind | "paid" | "impressions";
export const money = (amount: number) =>
  amount.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const number = (value: number) => value.toLocaleString("pt-BR");
export const pct = (numerator: number, denominator: number) =>
  denominator > 0
    ? ((numerator / denominator) * 100).toLocaleString("pt-BR", {
        maximumFractionDigits: 1,
      }) + "%"
    : "—";
export function source(value: string) {
  return (value || "direct").trim().toLowerCase();
}
export function selectGrowth(data: GrowthOverview, filters: GrowthFilters) {
  const productIds = new Set(
    data.products
      .filter(
        (p) =>
          (!filters.product || p.id === filters.product) &&
          (!filters.niche || p.niche === filters.niche),
      )
      .map((p) => p.id),
  );
  const posts = data.publications.filter(
    (p) =>
      productIds.has(p.product) &&
      (!filters.profile || p.profile === filters.profile),
  );
  const postIds = new Set(posts.map((p) => p.id));
  const match = (product: string, channel: string, publication: string) =>
    ((!filters.product && !filters.niche) || productIds.has(product)) &&
    (!filters.channel || source(channel) === filters.channel) &&
    (!filters.profile || postIds.has(publication));
  const daily = data.daily.filter((d) =>
    match(d.productId, d.source, d.publicationId),
  );
  const orders = data.orders.filter((o) =>
    match(
      o.offerId,
      o.attribution?.utmSource || "unknown",
      o.attribution?.utmContent || "",
    ),
  );
  const sessions = data.sessions.filter((s) =>
    match(s.productId, s.source, s.publicationId),
  );
  const publications = posts.filter(
    (p) =>
      (!filters.channel || source(p.channel) === filters.channel) &&
      p.published >= data.from &&
      p.published <= data.to,
  );
  const observations = (data.observations ?? []).filter((o) =>
    match(o.productId, o.channel, o.publicationId),
  );
  const count = (kind: EventKind) =>
    daily.reduce((sum, d) => sum + (d.steps[kind] || 0), 0);
  const paid = orders.filter((o) => o.status === "paid");
  const refunds = orders.filter((o) =>
    ["refunded", "chargeback", "reversed"].includes(o.status),
  );
  const gross = paid
    .filter((o) => o.kind !== "affiliate")
    .reduce((sum, o) => sum + o.amount, 0);
  const commissions = paid
    .filter((o) => o.kind === "affiliate")
    .reduce((sum, o) => sum + (o.commissionCents || 0) / 100, 0);
  const refundAmount = refunds.reduce(
    (sum, o) =>
      sum +
      (o.kind === "affiliate" ? (o.commissionCents || 0) / 100 : o.amount),
    0,
  );
  const known = paid.filter(
    (o) => o.attribution?.utmSource && o.attribution.utmSource !== "direct",
  ).length;
  const durations = paid
    .flatMap((o) => {
      const session = sessions.find(
        (s) =>
          s.sourceSessionId === o.attribution?.sessionId &&
          s.siteId === o.attribution?.journeySiteId,
      );
      const first = o.firstTouchAt || session?.firstAt;
      return first && o.paidAt && o.paidAt >= first ? [o.paidAt - first] : [];
    })
    .sort((a, b) => a - b);
  const median = durations.length
    ? durations[Math.floor(durations.length / 2)]
    : null;
  return {
    observations,
    daily,
    orders,
    sessions,
    publications,
    count,
    paid,
    refunds,
    gross,
    commissions,
    refundAmount,
    known,
    median,
    medianSamples: durations.length,
  };
}
export function channelRows(
  daily: DailyMetric[],
  orders: GrowthOrder[],
  observations: ChannelObservation[] = [],
) {
  const keys = new Set([
    ...observations.map((o) => source(o.channel)),
    ...daily.map((d) => source(d.source)),
    ...orders.map((o) => source(o.attribution?.utmSource || "unknown")),
  ]);
  return [...keys]
    .map((channel) => {
      const visits = daily
        .filter((d) => source(d.source) === channel)
        .reduce((s, d) => s + (d.steps.session_started || 0), 0);
      const sales = orders.filter(
        (o) =>
          source(o.attribution?.utmSource || "unknown") === channel &&
          o.status === "paid",
      );
      return {
        impressions: observations.some((o) => source(o.channel) === channel)
          ? observations
              .filter((o) => source(o.channel) === channel)
              .reduce((sum, o) => sum + o.impressions, 0)
          : null,
        spend: observations.some(
          (o) => source(o.channel) === channel && o.mode === "paid",
        )
          ? observations
              .filter((o) => source(o.channel) === channel && o.mode === "paid")
              .reduce((sum, o) => sum + o.spendCents / 100, 0)
          : null,
        channel,
        visits,
        sales: sales.length,
        revenue: sales.reduce(
          (sum, o) =>
            sum +
            (o.kind === "affiliate"
              ? (o.commissionCents || 0) / 100
              : o.amount),
          0,
        ),
      };
    })
    .sort((a, b) => b.revenue - a.revenue || b.visits - a.visits);
}
export function sessionsAtStage(sessions: GrowthSession[], stage: FunnelStage) {
  return stage === "paid" || stage === "impressions"
    ? []
    : sessions.filter((session) => session.steps[stage]);
}
