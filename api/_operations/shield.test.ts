import { it, expect, vi } from 'vitest';
import { clear, type AccountSafety } from '../../src/shared/operations/shield';
import { receipt, transition, recordReceipt } from './shield';
vi.mock('../_utils/firebase.js', () => ({ db: {} }));
const account: AccountSafety = {
  id: 'xyz',
  name: 'Conta',
  verified: true,
  enabled: true,
  channel: 'instagram',
  guard: clear,
};
it('isolates after three consecutive receipts without releasing a paused connection on late success', () => {
  const one = receipt(clear, 'failed', 1);
  const two = receipt(one, 'failed', 2);
  expect(receipt(two, 'published', 3).failures).toBe(0);
  expect(two.phase).toBe('normal');
  const three = receipt(two, 'failed', 3);
  expect(three).toMatchObject({ reason: 'repeated', phase: 'paused', openedAt: 3 });
  expect(receipt(three, 'published', 4)).toEqual(three);
});
it('requires investigation, enabled account and verified status for restoration, invalidating pre-incident jobs', () => {
  const paused = { ...account, guard: transition(account, 'pause', 5) };
  expect(() => transition(paused, 'restore', 7)).toThrow();
  const reviewed = { ...paused, guard: transition(paused, 'investigate', 8) };
  expect(() => transition({ ...reviewed, verified: false }, 'restore', 9)).toThrow();
  expect(() => transition({ ...reviewed, enabled: false }, 'restore', 9)).toThrow();
  expect(transition(reviewed, 'restore', 10)).toMatchObject({
    phase: 'normal',
    revision: 3,
    failures: 0,
    epoch: 1,
  });
});
it('only changes the connection of the job and emits a controlled event, ignoring stale results', async () => {
  const job = {
    connectionId: 'primary',
    mode: 'organic',
    accountId: 'client',
    channel: 'blog',
    error: 'private message',
  };
  const root = {
    collection: (name: string) => ({ doc: (id: string) => name + '/' + id }),
  } as unknown as FirebaseFirestore.DocumentReference;
  const update = vi.fn(),
    create = vi.fn();
  const tx = {
    get: async () => ({ data: () => ({ ...job, shield: { ...clear, failures: 2 } }) }),
    update,
    create,
  } as unknown as FirebaseFirestore.Transaction;
  await recordReceipt(tx, root, { ...job, shieldEpoch: 1 }, 'failed');
  await recordReceipt(tx, root, { ...job, accountId: 'other' }, 'failed');
  expect(update).not.toHaveBeenCalled();
  await recordReceipt(tx, root, job, 'failed');
  expect(update).toHaveBeenCalledTimes(1);
  expect(update).toHaveBeenCalledWith('growth_connections/primary', {
    shield: expect.objectContaining({ phase: 'paused' }),
  });
  expect(create).toHaveBeenCalledWith(
    'operationEvents/undefined',
    expect.objectContaining({ actorUid: 'sentinel', action: 'shield_paused', entityId: 'primary' }),
  );
  expect(JSON.stringify(create.mock.calls)).not.toContain('private message');
});
