import { FieldPath } from "firebase-admin/firestore";
import { orgRef } from "../_operations/store.js";
import { OperationsError } from "../_operations/errors.js";
import { encryptionReady } from "../_operations/security.js";
import type {
  GrowthOverview,
  GrowthOrder,
  GrowthProduct,
} from "../../src/shared/growth/contracts.js";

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
    root = orgRef(orgId);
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
  ] = await Promise.all([
    root.collection("offers").limit(1001).get(),
    root.collection("content_publications").limit(5001).get(),
    root
      .collection("growth_daily")
      .where("day", ">=", range.from)
      .where("day", "<=", range.to)
      .limit(15001)
      .get(),
    root
      .collection("orders")
      .where("paidAt", ">=", range.start)
      .where("paidAt", "<=", range.end)
      .limit(10001)
      .get(),
    root
      .collection("growth_sessions")
      .where("day", ">=", range.from)
      .where("day", "<=", range.to)
      .orderBy("day", "desc")
      .limit(1001)
      .get(),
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
  ]);
  const products: GrowthProduct[] = offers.docs.slice(0, 1000).map((doc) => ({
    id: doc.id,
    name: String(doc.get("name") || doc.id),
    niche: String(doc.get("niche") || ""),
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
  const cleanOrders: GrowthOrder[] = orders.docs.slice(0, 10000).map((doc) => ({
    id: doc.id,
    offerId: String(doc.get("offerId") || ""),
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
    observations: observations.docs.slice(0, 15000).map((d) => ({
      id: d.id,
      ...d.data(),
    })) as GrowthOverview["observations"],
    products,
    publications: publications.docs.slice(0, 5000).map((d) => ({
      id: d.id,
      ...d.data(),
    })) as GrowthOverview["publications"],
    daily: daily.docs
      .slice(0, 15000)
      .map((d) => ({ id: d.id, ...d.data() })) as GrowthOverview["daily"],
    orders: cleanOrders,
    sessions: sessions.docs
      .slice(0, 1000)
      .map((d) => ({ id: d.id, ...d.data() })) as GrowthOverview["sessions"],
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
      daily.size > 15000 ||
      orders.size > 10000 ||
      affiliateOrders.size > 10000 ||
      observations.size > 15000,
    secretsReady: encryptionReady(),
    from: range.from,
    to: range.to,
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
  const touches = [data, ...linked.map((doc) => doc.data())];
  const firstTouches = touches
    .map((item) => item.firstTouch)
    .filter((item) => item && typeof item.at === "number")
    .sort((a, b) => a.at - b.at);
  const lastTouches = touches
    .map((item) => item.lastTouch)
    .filter((item) => item && typeof item.at === "number")
    .sort((a, b) => b.at - a.at);
  let query = root
    .collection("growth_events")
    .where("visitorKey", "in", keys)
    .orderBy("occurredAt", "desc")
    .orderBy(FieldPath.documentId(), "desc")
    .limit(51);
  if (before) {
    const cursor = /^(\d{10,16})~([a-f0-9]{64})$/.exec(before);
    if (!cursor)
      throw new OperationsError(400, "invalid_cursor", "Cursor inválido.");
    query = query.startAfter(Number(cursor[1]), cursor[2]);
  }
  const events = await query.get();
  const orders = await root
    .collection("orders")
    .where(
      identified ? "clientId" : "attribution.visitorId",
      "==",
      identified ? data.clientId : data.visitorId || "missing",
    )
    .limit(101)
    .get();
  const sameSite = identified
    ? orders.docs
    : orders.docs.filter(
        (doc) => doc.get("attribution.journeySiteId") === data.siteId,
      );
  return {
    visitor: {
      id: visitorKey,
      firstTouch: firstTouches[0] ?? null,
      lastTouch: lastTouches[0] ?? null,
      clientId: identified ? data.clientId : null,
    },
    events: events.docs.slice(0, 50).map((d) => ({ ...d.data(), id: d.id })),
    orders: sameSite.map((d) => ({
      id: d.id,
      productName: d.get("productName") || "",
      amount: d.get("amount") || 0,
      status: d.get("status") || "",
      paidAt: d.get("paidAt") || null,
    })),
    nextBefore:
      events.size > 50
        ? events.docs[49].get("occurredAt") + "~" + events.docs[49].id
        : null,
    ordersPartial: orders.size > 100,
    relatedPartial: Boolean(related && related.size > 19),
  };
}
