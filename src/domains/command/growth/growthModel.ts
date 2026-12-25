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
  publication?: string;
  campaign?: string;
  partner?: string;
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
  return (
    String(value || "")
      .trim()
      .toLowerCase() || "unknown"
  );
}
export function orderCampaign(order: GrowthOrder) {
  return String(
    order.attribution?.utmCampaign || order.attribution?.campaign || "",
  ).trim();
}
export function orderPartner(order: GrowthOrder) {
  return String(
    order.attribution?.partnerId || order.attribution?.referralCode || "",
  ).trim();
}
const saleValue = (o: GrowthOrder) =>
  o.kind === "affiliate" ? (o.commissionCents || 0) / 100 : o.amount;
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
      (!filters.profile || p.profile === filters.profile) &&
      (!filters.publication || p.id === filters.publication),
  );
  const postIds = new Set(posts.map((p) => p.id));
  const match = (product: string, channel: string, publication: string) =>
    ((!filters.product && !filters.niche) || productIds.has(product)) &&
    (!filters.channel || source(channel) === filters.channel) &&
    (!filters.profile || postIds.has(publication)) &&
    (!filters.publication || filters.publication === publication);
  // Daily aggregates have no campaign or partner dimension. Never mix full traffic with filtered sales.
  const orderOnly = Boolean(filters.campaign || filters.partner);
  const daily = orderOnly
    ? []
    : data.daily.filter((d) => match(d.productId, d.source, d.publicationId));
  const seen = new Set<string>();
  const orders = data.orders
    .filter((o) => {
      const key = JSON.stringify([o.kind || "own", o.id]);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .filter(
      (o) =>
        (!filters.campaign || orderCampaign(o) === filters.campaign) &&
        (!filters.partner || orderPartner(o) === filters.partner) &&
        match(
          o.offerId,
          o.attribution?.utmSource || "unknown",
          o.attribution?.utmContent || "",
        ),
    );
  const sessions = orderOnly
    ? []
    : data.sessions.filter((s) =>
        match(s.productId, s.source, s.publicationId),
      );
  const publications = orderOnly
    ? []
    : posts.filter(
        (p) =>
          (!filters.channel || source(p.channel) === filters.channel) &&
          p.published >= data.from &&
          p.published <= data.to,
      );
  const observations = orderOnly
    ? []
    : (data.observations ?? []).filter((o) =>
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
    (o) =>
      !["direct", "unknown", "(direct)", "(not set)"].includes(
        source(o.attribution?.utmSource || ""),
      ),
  ).length;
  const firstBySession = new Map<string, number>();
  for (const session of data.sessions) {
    if (!session.siteId || !session.sourceSessionId || !session.firstAt)
      continue;
    const key = JSON.stringify([session.siteId, session.sourceSessionId]);
    firstBySession.set(
      key,
      Math.min(firstBySession.get(key) ?? Infinity, session.firstAt),
    );
  }
  const durations = paid
    .flatMap((o) => {
      const first =
        o.firstTouchAt ||
        firstBySession.get(
          JSON.stringify([
            o.attribution?.journeySiteId,
            o.attribution?.sessionId,
          ]),
        );
      return first && o.paidAt && o.paidAt >= first ? [o.paidAt - first] : [];
    })
    .sort((a, b) => a - b);
  const mid = Math.floor(durations.length / 2);
  const median = durations.length
    ? (durations[mid] + durations[Math.floor((durations.length - 1) / 2)]) / 2
    : null;
  return {
    orderOnly,
    duplicates: data.orders.length - seen.size,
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
  const create = (channel: string) => ({
    channel,
    impressions: null as number | null,
    clicks: null as number | null,
    spend: null as number | null,
    visits: null as number | null,
    sales: 0,
    revenue: 0,
    refunds: 0,
    matchedRevenue: 0,
    matchedOrders: 0,
  });
  const groups = new Map<string, ReturnType<typeof create>>();
  function group(name: string) {
    const key = source(name);
    const row = groups.get(key) ?? create(key);
    groups.set(key, row);
    return row;
  }
  const paidPosts = new Set<string>();
  for (const item of observations) {
    const row = group(item.channel);
    row.impressions = (row.impressions ?? 0) + item.impressions;
    row.clicks = (row.clicks ?? 0) + item.clicks;
    if (item.mode === "paid") {
      row.spend = (row.spend ?? 0) + item.spendCents / 100;
      if (item.publicationId && item.productId)
        paidPosts.add(
          JSON.stringify([row.channel, item.productId, item.publicationId]),
        );
    }
  }
  for (const d of daily) {
    const row = group(d.source);
    if (d.steps.session_started !== undefined)
      row.visits = (row.visits ?? 0) + d.steps.session_started;
  }
  for (const o of orders) {
    const row = group(o.attribution?.utmSource || "unknown");
    if (["refunded", "chargeback", "reversed"].includes(o.status))
      row.refunds += saleValue(o);
    if (o.status !== "paid") continue;
    row.sales++;
    row.revenue += saleValue(o);
    if (
      paidPosts.has(
        JSON.stringify([row.channel, o.offerId, o.attribution?.utmContent]),
      ) &&
      /^(cpc|ppc|paid|paid_social|paid_search|cpm)$/i.test(
        o.attribution?.utmMedium || "",
      )
    ) {
      row.matchedRevenue += saleValue(o);
      row.matchedOrders++;
    }
  }
  return [...groups.values()]
    .map((row) => ({
      ...row,
      roas:
        row.spend && row.matchedOrders ? row.matchedRevenue / row.spend : null,
    }))
    .sort(
      (a, b) => b.revenue - a.revenue || Number(b.visits) - Number(a.visits),
    );
}
export function previousRange(from: string, to: string) {
  const day = 86400000,
    before = Date.parse(from) - day;
  return {
    from: new Date(before - (Date.parse(to) - Date.parse(from)))
      .toISOString()
      .slice(0, 10),
    to: new Date(before).toISOString().slice(0, 10),
  };
}

export function channelCsv(
  rows: ReturnType<typeof channelRows>,
  from: string,
  to: string,
  partial: boolean,
) {
  function cell(value: string | number | null) {
    if (value === null) return "";
    if (typeof value === "number")
      return value.toLocaleString("pt-BR", {
        useGrouping: false,
        maximumFractionDigits: 4,
      });
    const safe = /^[\s]*[=+@-]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  }
  return [
    [
      "Início",
      "Fim",
      "Parcial",
      "Canal",
      "Impressões",
      "Cliques",
      "Sessões por produto",
      "Pedidos pagos",
      "Receita própria e comissões (BRL)",
      "Estornos (BRL)",
      "Mídia paga (BRL)",
      "ROAS observado",
    ],
    ...rows.map((r) => [
      from,
      to,
      partial ? "sim" : "não",
      r.channel,
      r.impressions,
      r.clicks,
      r.visits,
      r.sales,
      r.revenue,
      r.refunds,
      r.spend,
      r.roas,
    ]),
  ]
    .map((row) => row.map(cell).join(";"))
    .join("\r\n");
}
export function sessionsAtStage(sessions: GrowthSession[], stage: FunnelStage) {
  return stage === "paid" || stage === "impressions"
    ? []
    : sessions.filter((session) => session.steps[stage]);
}
