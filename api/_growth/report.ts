import { buyersInWindow } from "./cohorts14.js";
import { FieldPath, Filter, type CollectionReference } from "firebase-admin/firestore";
import { orgRef } from "../_operations/store.js";
import { OperationsError } from "../_operations/errors.js";
import { encryptionReady } from "../_operations/security.js";
import { expiringCache } from "../_utils/expiringCache.js";
import { d1FromDay, readD1Daily, readD1Events, readD1Sessions, readD1Visitor } from "./d1Journey.js";
import { trackingBudget } from "./ingestion.js";
import type {
  GrowthOverview,
  GrowthOrder,
  GrowthProduct,
} from "../../src/shared/growth/contracts.js";

const funnelCache = expiringCache<Awaited<ReturnType<typeof loadFunnelReport>>>(240_000, 64);
const productCache = expiringCache<GrowthProduct[]>(240_000, 16);

function legacyRange(range: ReturnType<typeof period>) {
  const fromDay = d1FromDay();
  if (!fromDay || range.to < fromDay) return range;
  if (range.from >= fromDay) return null;
  const lastDay = new Date(Date.parse(fromDay) - 86400000).toISOString().slice(0, 10);
  return period(range.from, lastDay);
}

function missingIndex(error: unknown) {
  return error instanceof Error && "code" in error && error.code === 9 && /index/i.test(error.message);
}

async function productPeriod(
  collection: CollectionReference,
  product: Filter,
  field: "day" | "paidAt",
  from: string | number,
  to: string | number,
  max: number,
) {
  const products = collection.where(product);
  try {
    const snapshot = await products.where(field, ">=", from).where(field, "<=", to).limit(max + 1).get();
    return { docs: snapshot.docs.slice(0, max), partial: snapshot.size > max };
  } catch (error) {
    if (!missingIndex(error)) throw error;
    // During index rollout, still bound the query to this product.
    const snapshot = await products.limit(max + 1).get();
    const docs = snapshot.docs.slice(0, max).filter(doc => {
      const value: unknown = doc.get(field);
      return typeof value === "string" || typeof value === "number" ? value >= from && value <= to : false;
    });
    return { docs, partial: snapshot.size > max };
  }
}

export function period(from: unknown, to: unknown) {
  if (
    typeof from !== "string" ||
    typeof to !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(from) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(to)
  )
    throw new OperationsError(
      400,
      "invalid_period",
      "Selecione um período válido.",
    );
  const start = Date.parse(from + "T00:00:00-03:00"),
    end = Date.parse(to + "T23:59:59.999-03:00");
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    end < start ||
    end - start > 90 * 86400000
  )
    throw new OperationsError(
      400,
      "invalid_period",
      "O período deve ter até 90 dias.",
    );
  return { from, to, start, end };
}
export async function growthOverview(
  orgId: string,
  from: unknown,
  to: unknown,
): Promise<GrowthOverview> {
  const range = period(from, to),
    root = orgRef(orgId),
    legacy = legacyRange(range);
  const [
    offers,
    publications,
    daily,
    orders,
    sessions,
    connections,
    sites,
    queue,
    metadata,
    affiliateOrders,
    observations,
    d1Daily,
    d1Sessions,
  ] = await Promise.all([
    root.collection("offers").limit(1001).get(),
    root.collection("content_publications").limit(5001).get(),
    legacy ? root
      .collection("growth_daily")
      .where("day", ">=", legacy.from)
      .where("day", "<=", legacy.to)
      .limit(15001)
      .get() : null,
    root
      .collection("orders")
      .where("paidAt", ">=", range.start)
      .where("paidAt", "<=", range.end)
      .limit(10001)
      .get(),
    legacy ? root
      .collection("growth_sessions")
      .where("day", ">=", legacy.from)
      .where("day", "<=", legacy.to)
      .orderBy("day", "desc")
      .limit(1001)
      .get() : null,
    root.collection("growth_connections").limit(101).get(),
    root.collection("growth_sites").limit(101).get(),
    root
      .collection("growth_queue")
      .orderBy("createdAt", "desc")
      .limit(101)
      .get(),
    root.collection("growth_products").limit(1001).get(),
    root
      .collection("growth_affiliate_orders")
      .where("paidAt", ">=", range.start)
      .where("paidAt", "<=", range.end)
      .limit(10001)
      .get(),
    root
      .collection("growth_channel_metrics")
      .where("day", ">=", range.from)
      .where("day", "<=", range.to)
      .limit(15001)
      .get(),
    readD1Daily(orgId, range),
    readD1Sessions(orgId, range),
  ]);
  const products: GrowthProduct[] = offers.docs.slice(0, 1000).map((doc) => ({
    id: doc.id,
    name: String(doc.get("name") || doc.id),
    niche: String(doc.get("niche") || doc.get("productConfig.businessNiche") || ""),
    kind: doc.get("productType") === "affiliate" ? "affiliate" : "own",
  }));
  for (const post of publications.docs.slice(0, 5000)) {
    const product = products.find((p) => p.id === post.get("product"));
    if (product) {
      if (!product.niche) product.niche = String(post.get("niche") || "");
    } else if (typeof post.get("product") === "string" && post.get("product"))
      products.push({
        id: post.get("product"),
        name: String(post.get("product")).replace(/^affiliate:/, ""),
        niche: String(post.get("niche") || ""),
        kind: String(post.get("product")).startsWith("affiliate:")
          ? "affiliate"
          : "own",
      });
  }
  for (const doc of [...orders.docs, ...affiliateOrders.docs]) {
    const id = String(doc.get("offerId") || doc.get("productId") || "");
    if (id && !products.some((product) => product.id === id))
      products.push({
        id,
        name: String(doc.get("productName") || id),
        niche: "",
        kind: doc.get("commissionCents") !== undefined ? "affiliate" : "own",
      });
  }
  for (const doc of metadata.docs) {
    const existing = products.find((p) => p.id === doc.id);
    if (existing) {
      existing.niche = String(doc.get("niche") || "");
    }
  }
  const customers = buyersInWindow();
  for (const doc of orders.docs.slice(0, 10000)) {
    const cents = Math.round(Number(doc.get("amount")) * 100);
    const at = Number(doc.get("paidAt"));
    if (doc.get("status") === "paid" && Number.isSafeInteger(cents) && cents > 0 && at >= range.start && at <= range.end)
      customers.add("Digital", doc.get("clientId"), at, cents);
  }
  const cleanOrders: GrowthOrder[] = orders.docs.slice(0, 10000).map((doc) => ({
    id: doc.id,
    offerId: String(doc.get("offerId") || doc.get("productId") || ""),
    productName: String(doc.get("productName") || ""),
    amount: Number(doc.get("amount")) || 0,
    status: String(doc.get("status") || ""),
    paidAt: Number(doc.get("paidAt")) || 0,
    firstTouchAt: Number(doc.get("journey.firstTouch.at")) || 0,
    visitorKey: String(doc.get("journey.visitorKey") || ""),
    createdAt: Number(doc.get("createdAt")) || 0,
    attribution: doc.get("attribution") || {},
    kind: "own",
  }));
  cleanOrders.push(
    ...affiliateOrders.docs.slice(0, 10000).map((doc) => ({
      id: doc.id,
      offerId: String(doc.get("productId") || ""),
      productName: String(doc.get("productName") || ""),
      amount: Number(doc.get("saleAmount")) || 0,
      commissionCents: Number(doc.get("commissionCents")) || 0,
      status: String(doc.get("status")),
      paidAt: Number(doc.get("paidAt")) || 0,
      attribution: doc.get("attribution") || {},
      kind: "affiliate" as const,
    })),
  );
  return {
    cohorts: customers.summary(),
    observations: observations.docs.slice(0, 15000).map((d) => ({
      id: d.id,
      ...d.data(),
    })) as GrowthOverview["observations"],
    products,
    publications: publications.docs.slice(0, 5000).map((d) => ({
      id: d.id,
      ...d.data(),
    })) as GrowthOverview["publications"],
    daily: [...d1Daily, ...(daily?.docs ?? []).map((d) => ({ id: d.id, ...d.data() }) as GrowthOverview["daily"][number])]
      .slice(0, 15000),
    orders: cleanOrders,
    sessions: [...d1Sessions, ...(sessions?.docs ?? []).map((d) => ({ id: d.id, ...d.data() }) as GrowthOverview["sessions"][number])]
      .slice(0, 1000),
    connections: connections.docs
      .slice(0, 100)
      .map((d) => ({ id: d.id, ...d.data() })) as GrowthOverview["connections"],
    sites: sites.docs
      .slice(0, 100)
      .map((d) => ({ id: d.id, ...d.data() })) as GrowthOverview["sites"],
    queue: queue.docs
      .slice(0, 100)
      .map((d) => ({ id: d.id, ...d.data() })) as GrowthOverview["queue"],
    partial:
      offers.size > 1000 ||
      publications.size > 5000 ||
      d1Daily.length + (daily?.size ?? 0) > 15000 ||
      orders.size > 10000 ||
      affiliateOrders.size > 10000 ||
      observations.size > 15000,
    secretsReady: encryptionReady(),
    trackingBudget: trackingBudget(),
    from: range.from,
    to: range.to,
  };
}

export function funnelProducts(orgId: string): Promise<GrowthProduct[]> {
  return productCache.get(orgId, () => loadFunnelProducts(orgId));
}

export function invalidateFunnelProducts(orgId: string) {
  productCache.invalidate(orgId);
}

async function loadFunnelProducts(orgId: string): Promise<GrowthProduct[]> {
  const root = orgRef(orgId);
  const [offers, publications, metadata, affiliateOrders] = await Promise.all([
    root.collection("offers").limit(1001).get(),
    root.collection("content_publications").limit(5001).get(),
    root.collection("growth_products").limit(1001).get(),
    root.collection("growth_affiliate_orders").limit(1001).get(),
  ]);
  const products: GrowthProduct[] = offers.docs.slice(0, 1000).map((doc) => ({
    id: doc.id,
    name: String(doc.get("name") || doc.id),
    niche: String(doc.get("niche") || doc.get("productConfig.businessNiche") || ""),
    kind: doc.get("productType") === "affiliate" ? "affiliate" : "own",
  }));
  for (const post of publications.docs.slice(0, 5000)) {
    const id = String(post.get("product") || "");
    if (!id) continue;
    const product = products.find((item) => item.id === id);
    if (product) {
      if (!product.niche) product.niche = String(post.get("niche") || "");
    } else products.push({
      id,
      name: id.replace(/^affiliate:/, ""),
      niche: String(post.get("niche") || ""),
      kind: id.startsWith("affiliate:") ? "affiliate" : "own",
    });
  }
  for (const order of affiliateOrders.docs.slice(0, 1000)) {
    const id = String(order.get("productId") || "");
    if (id && !products.some((item) => item.id === id)) products.push({
      id,
      name: String(order.get("productName") || id),
      niche: "",
      kind: "affiliate",
    });
  }
  for (const doc of metadata.docs) {
    const product = products.find((item) => item.id === doc.id);
    if (product) product.niche = String(doc.get("niche") || product.niche);
  }
  return products;
}

/** A small, product-scoped live report used by the funnel editor. */
export async function funnelLiveReport(
  orgId: string,
  productId: unknown,
  from: unknown,
  to: unknown,
) {
  const range = period(from, to);
  if (typeof productId !== "string" || !/^[a-zA-Z0-9_.:@%-]{1,160}$/.test(productId))
    throw new OperationsError(400, "invalid_product", "Produto inválido.");
  return funnelCache.get(JSON.stringify([orgId, productId, range.from, range.to]), () => loadFunnelReport(orgId, productId, range));
}

async function loadFunnelReport(orgId: string, productId: string, range: ReturnType<typeof period>) {
  const root = orgRef(orgId);
  const legacy = legacyRange(range);
  const filter = Filter.where("productId", "==", productId);
  const [daily, orders, affiliateOrders, observations, sites, d1Daily] = await Promise.all([
    legacy ? productPeriod(root.collection("growth_daily"), filter, "day", legacy.from, legacy.to, 15000) : null,
    productPeriod(root.collection("orders"), Filter.or(Filter.where("offerId", "==", productId), filter), "paidAt", range.start, range.end, 10000),
    productPeriod(root.collection("growth_affiliate_orders"), filter, "paidAt", range.start, range.end, 10000),
    productPeriod(root.collection("growth_channel_metrics"), filter, "day", range.from, range.to, 15000),
    root.collection("growth_sites").where("productIds", "array-contains", productId).limit(101).get(),
    readD1Daily(orgId, range, productId),
  ]);

  const productDaily = [
    ...(daily?.docs ?? []).map(doc => ({
      source: doc.get("source"),
      steps: doc.get("steps") as Record<string, unknown> | undefined,
      updatedAt: Number(doc.get("updatedAt")) || 0,
    })),
    ...d1Daily.slice(0, 15000),
  ];
  const productOrders = orders.docs.filter((doc) =>
    String(doc.get("offerId") || doc.get("productId") || "") === productId,
  );
  const productAffiliateOrders = affiliateOrders.docs;
  const productObservations = observations.docs;
  const stages: Record<string, number> = {};
  const channelMap = new Map<string, {
    channel: string; sessions: number; paidOrders: number; revenue: number;
    impressions: number; clicks: number; spendCents: number; hasObservation: boolean;
  }>();
  const channel = (value: unknown) => String(value || "direct").trim().toLowerCase() || "direct";
  const ensureChannel = (name: string) => {
    let row = channelMap.get(name);
    if (!row) {
      row = { channel: name, sessions: 0, paidOrders: 0, revenue: 0, impressions: 0, clicks: 0, spendCents: 0, hasObservation: false };
      channelMap.set(name, row);
    }
    return row;
  };
  let updatedAt = 0;
  for (const metric of productDaily) {
    const row = ensureChannel(channel(metric.source));
    for (const [kind, count] of Object.entries(metric.steps || {})) {
      if (typeof count !== "number" || !Number.isFinite(count)) continue;
      stages[kind] = (stages[kind] || 0) + count;
      if (kind === "session_started") row.sessions += count;
    }
    updatedAt = Math.max(updatedAt, metric.updatedAt);
  }
  const paidOwnOrders = productOrders.filter((doc) => doc.get("status") === "paid");
  const refundedOrders = productOrders.filter((doc) => ["refunded", "reversed"].includes(String(doc.get("status"))));
  const chargebacks = productOrders.filter((doc) => doc.get("status") === "chargeback");
  const paidAffiliateOrders = productAffiliateOrders.filter((doc) => doc.get("status") === "paid");
  const affiliateRefunded = productAffiliateOrders.filter((doc) => doc.get("status") === "refunded");
  const affiliateChargebacks = productAffiliateOrders.filter((doc) => doc.get("status") === "chargeback");
  for (const doc of [...paidOwnOrders, ...paidAffiliateOrders]) {
    const row = ensureChannel(channel(doc.get("attribution") && (doc.get("attribution") as Record<string, unknown>).utmSource));
    row.paidOrders += 1;
    updatedAt = Math.max(updatedAt, Number(doc.get("updatedAt")) || Number(doc.get("paidAt")) || 0);
  }
  for (const doc of paidOwnOrders) {
    const row = ensureChannel(channel((doc.get("attribution") as Record<string, unknown> | undefined)?.utmSource));
    row.revenue += Number(doc.get("amount")) || 0;
  }
  for (const doc of paidAffiliateOrders) {
    const row = ensureChannel(channel((doc.get("attribution") as Record<string, unknown> | undefined)?.utmSource));
    row.revenue += (Number(doc.get("commissionCents")) || 0) / 100;
  }
  for (const doc of productObservations) {
    const row = ensureChannel(channel(doc.get("channel")));
    row.impressions += Number(doc.get("impressions")) || 0;
    row.clicks += Number(doc.get("clicks")) || 0;
    row.spendCents += Number(doc.get("spendCents")) || 0;
    row.hasObservation = true;
    updatedAt = Math.max(updatedAt, Number(doc.get("updatedAt")) || 0);
  }
  const trackingSites = sites.docs.filter((doc) => {
    const data = doc.data();
    return data.enabled === true && Array.isArray(data.productIds) && data.productIds.includes(productId);
  }).length;
  return {
    productId,
    from: range.from,
    to: range.to,
    updatedAt: updatedAt || null,
    trackingSites,
    partial: Boolean(daily?.partial) || productDaily.length > 15000 || d1Daily.length > 15000 || orders.partial || affiliateOrders.partial || observations.partial || sites.size > 100,
    stages,
    paidOrders: paidOwnOrders.length + paidAffiliateOrders.length,
    refundedOrders: refundedOrders.length + affiliateRefunded.length,
    chargebacks: chargebacks.length + affiliateChargebacks.length,
    grossRevenue: paidOwnOrders.reduce((sum, doc) => sum + (Number(doc.get("amount")) || 0), 0),
    affiliateCommissions: paidAffiliateOrders.reduce((sum, doc) => sum + (Number(doc.get("commissionCents")) || 0), 0) / 100,
    channels: [...channelMap.values()]
      .sort((a, b) => b.sessions - a.sessions || b.paidOrders - a.paidOrders)
      .map((row) => ({
        channel: row.channel,
        sessions: row.sessions,
        paidOrders: row.paidOrders,
        revenue: row.revenue,
        impressions: row.hasObservation ? row.impressions : null,
        clicks: row.hasObservation ? row.clicks : null,
        spendCents: row.hasObservation ? row.spendCents : null,
      })),
  };
}

export async function journey(
  orgId: string,
  visitorKey: string,
  before?: string,
) {
  if (!/^[a-f0-9]{64}$/.test(visitorKey))
    throw new OperationsError(400, "invalid_visitor", "Visitante inválido.");
  const root = orgRef(orgId),
    visitor = await root.collection("growth_visitors").doc(visitorKey).get();
  const data = visitor.data() || {};
  const identified =
    typeof data.clientId === "string" && !data.identityConflict;
  const related = identified
    ? await root
        .collection("growth_visitors")
        .where("clientId", "==", data.clientId)
        .limit(21)
        .get()
    : null;
  const linked = (related?.docs ?? []).filter(
    (doc) => !doc.get("identityConflict"),
  );
  const keys = [
    ...new Set([visitorKey, ...linked.slice(0, 19).map((doc) => doc.id)]),
  ];
  let query = root
    .collection("growth_events")
    .where("visitorKey", "in", keys)
    .orderBy("occurredAt", "desc")
    .orderBy(FieldPath.documentId(), "desc")
    .limit(51);
  let pagination: [number, string] | undefined;
  if (before) {
    const cursor = /^(\d{10,16})~([a-f0-9]{64})$/.exec(before);
    if (!cursor)
      throw new OperationsError(400, "invalid_cursor", "Cursor inválido.");
    pagination = [Number(cursor[1]), cursor[2]];
    query = query.startAfter(...pagination);
  }
  const [legacyEvents, d1Events, d1Visitor] = await Promise.all([
    query.get(), readD1Events(orgId, keys, pagination), readD1Visitor(orgId, keys),
  ]);
  const eventMap = new Map<string, Record<string, unknown>>();
  for (const doc of legacyEvents.docs) eventMap.set(doc.id, { ...doc.data(), id: doc.id });
  for (const event of d1Events) eventMap.set(event.id, event);
  const events = [...eventMap.values()].sort((a, b) =>
    Number(b.occurredAt) - Number(a.occurredAt) || String(b.id).localeCompare(String(a.id)));
  const touches = [data, ...linked.map((doc) => doc.data()), ...(d1Visitor ? [d1Visitor] : [])];
  const firstTouches = touches
    .map((item) => item.firstTouch)
    .filter((item) => item && typeof item.at === "number")
    .sort((a, b) => a.at - b.at);
  const lastTouches = touches
    .map((item) => item.lastTouch)
    .filter((item) => item && typeof item.at === "number")
    .sort((a, b) => b.at - a.at);

  const siteId = data.siteId || d1Visitor?.siteId;
  const sourceVisitorId = data.visitorId || d1Visitor?.visitorId;
  const orders = await root
    .collection("orders")
    .where(
      identified ? "clientId" : "attribution.visitorId",
      "==",
      identified ? data.clientId : sourceVisitorId || "missing",
    )
    .limit(101)
    .get();
  const sameSite = identified
    ? orders.docs
    : orders.docs.filter(
        (doc) => doc.get("attribution.journeySiteId") === siteId,
      );
  return {
    visitor: {
      id: visitorKey,
      firstTouch: firstTouches[0] ?? null,
      lastTouch: lastTouches[0] ?? null,
      clientId: identified ? data.clientId : null,
    },
    events: events.slice(0, 50),
    orders: sameSite.map((d) => ({
      id: d.id,
      productName: d.get("productName") || "",
      amount: d.get("amount") || 0,
      status: d.get("status") || "",
      paidAt: d.get("paidAt") || null,
    })),
    nextBefore:
      events.length > 50
        ? events[49].occurredAt + "~" + events[49].id
        : null,
    ordersPartial: orders.size > 100,
    relatedPartial: Boolean(related && related.size > 19),
  };
}
