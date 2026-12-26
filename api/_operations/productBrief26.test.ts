import { expect, it, vi } from 'vitest';
import { orderedCounts, periodEnd, privateThread } from './productBrief26';
vi.mock('./store.js', () => ({ orgRef: vi.fn() }));
it('isolates direct conversations by agent and owner', () => {
  const thread = { type: 'direct', routingMode: 'agent', members: ['owner'], agentId: 'davinci' };
  expect(privateThread(thread, 'owner', 'davinci')).toBe(true);
  expect(privateThread({ ...thread, members: ['owner', 'other'] }, 'owner', 'davinci')).toBe(false);
  expect(privateThread(thread, 'other', 'davinci')).toBe(false);
  expect(privateThread(thread, 'owner', 'other')).toBe(false);
});
it('uses complete days in São Paulo and excludes duplicates, other statuses and incomplete results', () => {
  const end = periodEnd(Date.parse('2026-05-01T02:59:00Z'));
  expect(end).toBe(Date.parse('2026-04-30T03:00:00Z'));
  const paid = { status: 'paid', paymentId: 'p1', paidAt: end - 1 };
  expect(
    orderedCounts(
      [
        paid,
        paid,
        { ...paid, paymentId: 'p2', paidAt: end - 14 * 86400000 },
        { ...paid, status: 'refunded', paymentId: 'p3' },
        { ...paid, paymentId: 'p4', paidAt: end },
      ],
      end,
    ),
  ).toEqual({ current: 1, previous: 1 });
  expect(orderedCounts(Array(301).fill(paid), end)).toBeNull();
});
