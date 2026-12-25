import { afterEach, expect, it, vi } from 'vitest';
import { validEvent } from '../../src/shared/operations/eventCatalog';
import { emit20, envelope, eventsStatus } from './events20';

const db = vi.hoisted(() => ({ create: vi.fn(), get: vi.fn() }));
vi.mock('../_utils/firebase.js', () => ({
  db: { collection: () => ({ doc: () => ({ collection: () => ({ doc: () => db, limit: () => db }) }) }) },
}));
const input = {
  source: 'asaas',
  type: 'payment_confirmed',
  id: 'payment-reference',
  correlation: 'customer-id',
  product: 'my-product',
  amountCents: 123,
  currency: 'BRL',
  occurredAt: Date.now(),
} as const;
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
function configure() {
  vi.stubEnv('HUB_EVENTS_ORG', 'org');
  vi.stubEnv('HUB_EVENTS_ORIGIN', 'https://example.test');
  vi.stubEnv('HUB_EVENTS_SIGNING_KEY', 'x'.repeat(32));
  const send = vi.fn();
  vi.stubGlobal('fetch', send);
  return send;
}
it('separa organizações, preserva centavos e descarta campos pessoais', () => {
  const raw = { ...input, email: 'private@example.test' };
  const e = envelope('org', raw);
  expect(validEvent(e)).toBe(true);
  expect(e.eventId).toBe(envelope('org', input).eventId);
  expect(e.eventId).not.toBe(envelope('other', input).eventId);
  expect(JSON.stringify(e)).not.toMatch(/customer-id|my-product|payment-reference|private/);
  for (const delta of [
    { source: ['asaas'] },
    { source: 'journey' },
    { amountCents: -1 },
    { amountCents: 1.2 },
    { product: 'raw' },
    { email: 'x' },
    { occurredAt: Date.now() - 91 * 86400000 },
  ])
    expect(validEvent({ ...e, ...delta })).toBe(false);
});
it('não envia sem permissão ou origem HTTPS', async () => {
  const send = configure();
  await emit20('other', input);
  vi.stubEnv('HUB_EVENTS_ORIGIN', 'http://example.test');
  expect(await eventsStatus('org')).toEqual({ state: 'disabled' });
  await emit20('org', input);
  expect(send).not.toHaveBeenCalled();
  expect(db.create).not.toHaveBeenCalled();
});
it('retém falhas e remove a pendência somente com aceite do receptor', async () => {
  const send = configure();
  send.mockRejectedValueOnce(Error());
  await emit20('org', input);
  expect(db.create).toHaveBeenCalledOnce();
  const data = db.create.mock.calls[0][0];
  expect(data.expiresAt.getTime()).toBe(input.occurredAt + 90 * 86400000);
  const del = vi.fn();
  db.get.mockResolvedValue({ size: 1, docs: [{ data: () => data, ref: { delete: del } }] });
  for (const accepted of [false, true]) {
    send
      .mockResolvedValueOnce(Response.json({ state: 'ready', done: 0, waiting: 0, failed: 0 }))
      .mockResolvedValueOnce(Response.json({ accepted }));
    expect((await eventsStatus('org', true)).backlog).toBe(accepted ? 0 : 1);
    expect(del).toHaveBeenCalledTimes(accepted ? 1 : 0);
  }
});
