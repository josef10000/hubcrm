import { createHmac } from 'node:crypto';
import { validEvent, type Event20, type EventStatus } from '../../src/shared/operations/eventCatalog.js';
import { keyOf } from '../_growth/journeyKeys.js';
import type { JourneyEvent } from '../../src/shared/growth/contracts.js';

type Input = Omit<Event20, 'version' | 'retention' | 'eventId' | 'correlationId'> & {
  id: string;
  correlation: string;
};
export function envelope(org: string, item: Input): Event20 {
  const id = (field: string, s: string) => keyOf(JSON.stringify([org, field, s]));
  const event: Event20 = {
    version: 1,
    source: item.source,
    type: item.type,
    retention: '90d',
    occurredAt: item.occurredAt,
    eventId: id(item.source, item.id),
    correlationId: id('trace', item.correlation),
  };
  for (const k of ['brand', 'product', 'channel', 'campaign'] as const)
    if (item[k]) event[k] = id(k, String(item[k]));
  if (item.amountCents !== undefined) {
    event.amountCents = item.amountCents;
    event.currency = item.currency;
  }
  return event;
}
function target(org: string) {
  const url = process.env.HUB_EVENTS_ORIGIN,
    key = process.env.HUB_EVENTS_SIGNING_KEY;
  if (!org || org !== process.env.HUB_EVENTS_ORG || !url || !key || key.length < 32) return;
  try {
    const u = new URL(url);
    if (u.protocol === 'https:' && u.origin === url) return { url, key };
  } catch {
    /* fail closed */
  }
}
async function send(org: string, op: 'push' | 'status' | 'retry', event?: Event20) {
  const cfg = target(org);
  if (!cfg) return { state: 'disabled' } as const;
  const payload = Buffer.from(JSON.stringify({ org, exp: Math.floor(Date.now() / 1000) + 30 })).toString(
    'base64url',
  );
  const token = payload + '.' + createHmac('sha256', cfg.key).update(payload).digest('base64url');
  const res = await fetch(cfg.url + '/events/v1/' + op, {
    method: 'POST',
    body: JSON.stringify(event || {}),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    redirect: 'error',
    signal: AbortSignal.timeout(2500),
  });
  if (!res.ok) throw Error('events_unavailable');
  return res.json();
}
// Delivery failures only. A successful projection incurs no additional Firestore write.
async function pending(org: string) {
  const { db } = await import('../_utils/firebase.js');
  return db.collection('operationsGateways').doc(org).collection('eventDelivery20');
}
export async function eventsStatus(org: string, retry = false): Promise<EventStatus> {
  try {
    if (!target(org)) return { state: 'disabled' };
    const data = await send(org, retry ? 'retry' : 'status');
    if (data.state === 'disabled') return { state: 'disabled' };
    if (data.state !== 'ready' || ![data.done, data.failed, data.waiting].every(Number.isSafeInteger))
      throw Error();
    const queue = await pending(org);
    const pendingSet = await queue.limit(11).get();
    let backlog = pendingSet.size;
    if (retry) {
      await Promise.all(
        pendingSet.docs.slice(0, 10).map(async (snap) => {
          const e = snap.data().event;
          if (!validEvent(e)) {
            if (Number.isSafeInteger(e?.occurredAt) && e.occurredAt < Date.now() - 90 * 86400000) {
              await snap.ref.delete();
              backlog--;
            }
            return;
          }
          try {
            const ack = await send(org, 'push', e);
            if (ack.accepted) {
              await snap.ref.delete();
              backlog--;
            }
          } catch {
            /* keep failed delivery */
          }
        }),
      );
    }
    return {
      state: 'ready',
      backlog,
      more: pendingSet.size > 10,
      done: data.done,
      failed: data.failed,
      waiting: data.waiting,
      last: typeof data.last === 'string' ? data.last : null,
      groups: Array.isArray(data.groups)
        ? data.groups
            .filter(
              (g: { type: string; count: number }) =>
                typeof g.type === 'string' && /^[a-z_]{1,48}$/.test(g.type) && Number.isSafeInteger(g.count),
            )
            .map(({ type, count }: { type: string; count: number }) => ({ type, count }))
        : [],
    };
  } catch {
    return { state: 'offline' };
  }
}
// The event mirror cannot change payment, tracking or execution outcomes.
export async function emit20(org: string, item: Input) {
  if (!target(org)) return;
  const event = envelope(org, item);
  if (!validEvent(event)) {
    console.warn('hub_events_contract_rejected', item.source, item.type);
    return;
  }
  try {
    const ack = await send(org, 'push', event);
    if (!ack.accepted) throw Error();
  } catch {
    try {
      const queue = await pending(org);
      await queue.doc(event.eventId).create({ event, expiresAt: new Date(event.occurredAt + 90 * 86400000) });
    } catch (e) {
      if ((e as { code?: number }).code !== 6)
        console.warn('hub_events_delivery_failed', item.source, item.type);
    }
  }
}
export function journey20(org: string, e: JourneyEvent) {
  return emit20(org, {
    source: 'journey',
    id: JSON.stringify([e.siteId, e.id]),
    type: e.kind,
    correlation: JSON.stringify([e.siteId, e.sessionId]),
    occurredAt: e.occurredAt,
    product: e.productId,
    channel: e.source,
    campaign: e.campaign,
  });
}
