import {journey20} from '../_operations/events20.js';
import { db } from "../_utils/firebase.js";
import { orgRef } from "../_operations/store.js";
import { OperationsError } from "../_operations/errors.js";
import { expiringCache } from "../_utils/expiringCache.js";
import { d1FromDay, storeD1Event } from "./d1Journey.js";
import { firebaseQuotaDay, keyOf, reportDay } from "./journeyKeys.js";
import {
  eventSchema,
  type JourneyEvent,
} from "../../src/shared/growth/contracts.js";
export { keyOf, reportDay } from "./journeyKeys.js";

const legacyEventBudget = 1000;

export function trackingBudget() {
  const cutover = d1FromDay();
  const activeD1 = Boolean(cutover && reportDay(Date.now()) >= cutover);
  return { backend: activeD1 ? "d1" as const : "firestore" as const, dailyLimit: activeD1 ? 5000 : legacyEventBudget, cutover };
}

type Site = { enabled?: boolean; origin?: string; productIds: string[]; dailyLimit?: number };
const siteCache = expiringCache<{ orgId: string; site: Site } | null>(60_000, 256);

export function invalidateTrackingSite(siteId: string) {
  siteCache.invalidate(siteId);
}

export function trackingSite(siteId: string) {
  return siteCache.get(siteId, async () => {
    const directory = await db.collection("growthSiteDirectory").doc(siteId).get();
    const orgId: unknown = directory.get("orgId");
    if (typeof orgId !== "string" || !orgId) return null;
    const site = (await orgRef(orgId).collection("growth_sites").doc(siteId).get()).data();
    return site ? { orgId, site: site as Site } : null;
  });
}
export function safePath(raw: string) {
  try {
    return new URL(raw, "https://local.invalid").pathname.slice(0, 500);
  } catch {
    return "/";
  }
}
export function parsePublicEvent(input: unknown) {
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success)
    throw new OperationsError(
      400,
      "invalid_event",
      "Evento inválido ou consentimento ausente.",
    );
  if (
    parsed.data.kind === "message_received" ||
    parsed.data.kind === "comment_received"
  )
    throw new OperationsError(
      400,
      "trusted_event_required",
      "Este evento deve vir de uma integração autenticada.",
    );
  return parsed.data;
}

export async function collectEvent(
  orgId: string,
  event: JourneyEvent,
  origin: string,
  site: Site | null,
) {
  if (!site?.enabled || site.origin !== origin)
    throw new OperationsError(403, "origin_forbidden", "Site não autorizado.");
  const productIds = Array.isArray(site.productIds) ? site.productIds : [];
  if (event.productId && !productIds.includes(event.productId))
    throw new OperationsError(
      400,
      "product_forbidden",
      "Produto não cadastrado neste site.",
    );
  const now = Date.now();
  if (Math.abs(now - event.occurredAt) > 86400000)
    throw new OperationsError(
      400,
      "event_expired",
      "O horário do evento está fora da janela de ingestão.",
    );
  return storeEvent(
    orgId,
    {
      ...event,
      productId: event.productId || (productIds.length === 1 ? productIds[0] : ""),
    },
    Number(site.dailyLimit) || 10000,
  );
}
function safeReferrer(raw: string) {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.origin + url.pathname
      : "";
  } catch {
    return "";
  }
}
export async function storeEvent(
  orgId: string,
  input: JourneyEvent,
  dailyLimit = 10000,
) {
  const event = { ...input, path: safePath(input.path), referrer: safeReferrer(input.referrer) };
  const day = reportDay(event.occurredAt);
  const cutover = d1FromDay();
  if (cutover && day >= cutover) {
    const result=await storeD1Event(orgId,event,dailyLimit,day);
    if(!result.duplicate)await journey20(orgId,event);
    return result;
  }

  const budgetDay = firebaseQuotaDay(Date.now());
  const budgetRef = db.collection("growthTrackerBudgets").doc(budgetDay);
  const budgetExceeded = () => new OperationsError(
    429, "daily_limit", "Limite diário de rastreamento do Hub atingido.",
  );
  const root = orgRef(orgId),
    visitorKey = keyOf(event.siteId, event.visitorId);
  const eventRef = root
    .collection("growth_events")
    .doc(keyOf(event.siteId, event.id));
  const visitorRef = root.collection("growth_visitors").doc(visitorKey);
  const sessionRef = root
    .collection("growth_sessions")
    .doc(keyOf(event.siteId, event.sessionId, event.productId, day));
  const quotaRef = root
    .collection("growth_quotas")
    .doc(keyOf(event.siteId, day));
  const result=await db.runTransaction(async (tx) => {
    const [existing, budget] = await Promise.all([
      tx.get(eventRef),
      tx.get(budgetRef),
    ]);
    if (existing.exists) return { accepted: true, duplicate: true };
    const budgetCount = Number(budget.data()?.count) || 0;
    if (budgetCount >= legacyEventBudget) throw budgetExceeded();
    const [visitor, session, quota] = await Promise.all([
      tx.get(visitorRef),
      tx.get(sessionRef),
      tx.get(quotaRef),
    ]);
    if ((quota.data()?.count ?? 0) >= dailyLimit)
      throw new OperationsError(
        429,
        "daily_limit",
        "Limite diário de eventos do site atingido.",
      );
    const previous = session.data(),
      source = previous?.source || event.source || "direct",
      publicationId =
        previous?.publicationId || event.publicationId || event.content;
    const metricRef = root
      .collection("growth_daily")
      .doc(keyOf(day, event.productId, source, publicationId));
    const isNewStep = !previous?.steps?.[event.kind];
    const metric = isNewStep ? await tx.get(metricRef) : null;
    const steps = { ...(previous?.steps ?? {}), [event.kind]: true };
    const counts = { ...(metric?.data()?.steps ?? {}) };
    if (isNewStep)
      counts[event.kind] = (counts[event.kind] ?? 0) + 1;
    tx.create(eventRef, {
      ...event,
      visitorKey,
      receivedAt: Date.now(),
      expiresAt: new Date(Date.now() + 90 * 86400000),
    });
    const touch = {
      at: event.occurredAt,
      source: event.source,
      medium: event.medium,
      campaign: event.campaign,
      publicationId: event.publicationId || event.content,
      path: event.path,
    };
    const first = visitor.data()?.firstTouch,
      last = visitor.data()?.lastTouch;
    if (!first || !last || touch.at < first.at || touch.at > last.at) tx.set(
      visitorRef,
      {
        siteId: event.siteId,
        visitorId: event.visitorId,
        firstTouch: !first || touch.at < first.at ? touch : first,
        lastTouch: !last || touch.at > last.at ? touch : last,
        updatedAt: Date.now(),
        expiresAt: new Date(Date.now() + 90 * 86400000),
      },
      { merge: true },
    );
    if (isNewStep || !previous || event.occurredAt < previous.firstAt || event.occurredAt > previous.lastAt) tx.set(sessionRef, {
      visitorKey,
      sourceSessionId: event.sessionId,
      siteId: event.siteId,
      day,
      productId: event.productId,
      source,
      publicationId,
      steps,
      firstAt: Math.min(
        previous?.firstAt ?? event.occurredAt,
        event.occurredAt,
      ),
      lastAt: Math.max(previous?.lastAt ?? 0, event.occurredAt),
      expiresAt: new Date(Date.now() + 90 * 86400000),
    });
    if (isNewStep) tx.set(metricRef, {
      day,
      productId: event.productId,
      source,
      publicationId,
      steps: counts,
      updatedAt: Date.now(),
    });
    tx.set(quotaRef, {
      count: (quota.data()?.count ?? 0) + 1,
      expiresAt: new Date(Date.now() + 3 * 86400000),
    });
    tx.set(budgetRef, { count: budgetCount + 1, expiresAt: new Date(Date.now() + 3 * 86400000) });
    return { accepted: true, duplicate: false };
  });
  if(!result.duplicate)await journey20(orgId,event);
  return result;
}
