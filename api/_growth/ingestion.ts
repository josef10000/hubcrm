import { createHash } from "node:crypto";
import { db } from "../_utils/firebase.js";
import { orgRef } from "../_operations/store.js";
import { OperationsError } from "../_operations/errors.js";
import {
  eventSchema,
  type JourneyEvent,
} from "../../src/shared/growth/contracts.js";
export const keyOf = (...parts: string[]) =>
  createHash("sha256").update(parts.join("|")).digest("hex");
export function safePath(raw: string) {
  try {
    return new URL(raw, "https://local.invalid").pathname.slice(0, 500);
  } catch {
    return "/";
  }
}
export function reportDay(time: number) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(time);
}
export async function collectEvent(
  orgId: string,
  input: unknown,
  origin: string,
) {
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
  const event = parsed.data,
    root = orgRef(orgId),
    siteRef = root.collection("growth_sites").doc(event.siteId);
  const site = (await siteRef.get()).data();
  if (!site?.enabled || site.origin !== origin)
    throw new OperationsError(403, "origin_forbidden", "Site não autorizado.");
  if (event.productId && !site.productIds.includes(event.productId))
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
      productId:
        event.productId ||
        (site.productIds.length === 1 ? site.productIds[0] : ""),
      path: safePath(event.path),
      referrer: safeReferrer(event.referrer),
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
  event: JourneyEvent,
  dailyLimit = 10000,
) {
  const root = orgRef(orgId),
    day = reportDay(event.occurredAt),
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
  return db.runTransaction(async (tx) => {
    const [existing, visitor, session, quota] = await Promise.all([
      tx.get(eventRef),
      tx.get(visitorRef),
      tx.get(sessionRef),
      tx.get(quotaRef),
    ]);
    if (existing.exists) return { accepted: true, duplicate: true };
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
    const metric = await tx.get(metricRef);
    const steps = { ...(previous?.steps ?? {}), [event.kind]: true };
    const counts = { ...(metric.data()?.steps ?? {}) };
    if (!previous?.steps?.[event.kind])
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
    tx.set(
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
    tx.set(sessionRef, {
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
    tx.set(metricRef, {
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
    return { accepted: true, duplicate: false };
  });
}
