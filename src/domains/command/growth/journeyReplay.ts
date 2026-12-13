import type { JourneyEvent } from '@/shared/growth/contracts';
export interface JourneyOrder { id: string; productName: string; amount: number; status: string; paidAt: number | null }
export type ReplayStep = { id: string; at: number; kind: 'event'; event: JourneyEvent } | { id: string; at: number; kind: 'sale'; order: JourneyOrder };
export function journeySteps(events: JourneyEvent[], orders: JourneyOrder[]): ReplayStep[] {
  const steps: ReplayStep[] = [
    ...events.filter(event => Number.isFinite(event.occurredAt)).map(event => ({ id: `event-${event.id}`, at: event.occurredAt, kind: 'event' as const, event })),
    ...orders.filter(order => order.status === 'paid' && Number.isFinite(order.paidAt) && (order.paidAt ?? 0) > 0).map(order => ({ id: `sale-${order.id}`, at: order.paidAt!, kind: 'sale' as const, order })),
  ];
  return steps.sort((a,b) => a.at - b.at || a.id.localeCompare(b.id));
}
export function gapLabel(milliseconds: number): string {
  const minutes = Math.floor(milliseconds / 60000);
  if (minutes < 1) return 'menos de 1 min';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ${minutes % 60} min`;
  return `${Math.floor(hours / 24)} d ${hours % 24} h`;
}
