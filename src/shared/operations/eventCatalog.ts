/** Shared between the private gateway, the dashboard and the VPS worker. */
export const streams = {
  journey: [
    'session_started',
    'page_view',
    'product_view',
    'link_click',
    'lead_created',
    'checkout_started',
    'message_received',
    'comment_received',
    'referral_registered',
  ],
  asaas: ['payment_confirmed', 'refund_confirmed', 'subscription_renewed', 'cancellation'],
  operations: [
    'task_started',
    'task_completed',
    'task_failed',
    'integration_error',
    'security_alert',
    'backup_completed',
    'task_review',
  ],
} as const;
export type Stream = keyof typeof streams;
export type Event20 = {
  version: 1;
  source: Stream;
  eventId: string;
  correlationId: string;
  type: (typeof streams)[Stream][number];
  occurredAt: number;
  retention: '90d';
  brand?: string;
  product?: string;
  campaign?: string;
  channel?: string;
  amountCents?: number;
  currency?: 'BRL';
};
const accepted = new Set([
  'eventId',
  'correlationId',
  'version',
  'source',
  'type',
  'occurredAt',
  'retention',
  'brand',
  'product',
  'channel',
  'campaign',
  'amountCents',
  'currency',
]);
const identifier = (s: unknown) => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
export function validEvent(value: unknown, now = Date.now()): value is Event20 {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).some((k) => !accepted.has(k))
  )
    return false;
  const e = value as Event20;
  if (
    e.version !== 1 ||
    e.retention !== '90d' ||
    !identifier(e.eventId) ||
    !identifier(e.correlationId) ||
    typeof e.source !== 'string' ||
    !Object.hasOwn(streams, e.source) ||
    !(streams[e.source] as readonly string[]).includes(e.type) ||
    !Number.isSafeInteger(e.occurredAt) ||
    e.occurredAt > now + 300000 ||
    e.occurredAt < now - 90 * 86400000
  )
    return false;
  for (const key of ['brand', 'product', 'channel', 'campaign'] as const)
    if (e[key] !== undefined && !identifier(e[key])) return false;
  const monetary = e.source === 'asaas' && e.type !== 'cancellation';
  return monetary
    ? e.currency === 'BRL' && Number.isSafeInteger(e.amountCents) && e.amountCents! >= 0
    : e.currency === undefined && e.amountCents === undefined;
}
export interface EventStatus {
  state: 'disabled' | 'offline' | 'ready';
  backlog?: number;
  more?: boolean;
  waiting?: number;
  failed?: number;
  done?: number;
  last?: string | null;
  groups?: { type: string; count: number }[];
}
