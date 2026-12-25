import { z } from 'zod';
import { db } from '../_utils/firebase.js';
import { orgRef } from './store.js';
import { safeId, parseInput, OperationsError } from './errors.js';
import {
  actions,
  clear,
  failureLimit,
  held,
  type Guard,
  type ShieldAction,
  type AccountSafety,
  type SafetyList,
} from '../../src/shared/operations/shield.js';

type Stored = {
  name?: string;
  channel?: string;
  status?: string;
  verifiedAt?: number;
  enabled?: boolean;
  shield?: Guard;
  accountId?: string;
  mode?: string;
};

function project(id: string, record: Stored): AccountSafety {
  const guard = record.shield || clear;
  return {
    id,
    name: record.name || id,
    channel: record.channel || '',
    enabled: record.enabled === true,
    verified: record.status === 'verified' && (record.verifiedAt || 0) > guard.openedAt,
    guard,
  };
}
export function transition(account: AccountSafety, action: ShieldAction, now: number): Guard {
  const old = account.guard;
  const changed = { revision: old.revision + 1, changedAt: now };
  if (action === 'pause' && !held(old))
    return { ...old, ...changed, phase: 'paused', reason: 'manual', openedAt: now };
  if (action === 'investigate' && old.phase === 'paused') return { ...old, ...changed, phase: 'review' };
  if (action === 'restore' && old.phase === 'review' && account.enabled && account.verified)
    return { ...clear, ...changed, epoch: old.epoch + 1 };
  throw new OperationsError(
    409,
    'shield_invalid',
    'Atualize o diagnóstico. Para liberar, investigue e confirme uma nova verificação válida da conta.',
  );
}

// Count consecutive final receipts, never polling failures or retries of a settled lease.
export function receipt(guard: Guard, status: 'failed' | 'published', now: number) {
  if (held(guard) || (!guard.failures && status === 'published')) return guard;
  const failures = status === 'published' ? 0 : guard.failures + 1;
  const next = { ...guard, failures, revision: guard.revision + 1, changedAt: now };
  return failures >= failureLimit
    ? { ...next, phase: 'paused' as const, reason: 'repeated' as const, openedAt: now }
    : next;
}
function recordChange(
  tx: FirebaseFirestore.Transaction,
  root: FirebaseFirestore.DocumentReference,
  id: string,
  next: Guard,
  actor: string,
) {
  tx.update(root.collection('growth_connections').doc(id), { shield: next });
  tx.create(root.collection('operationEvents').doc(), {
    action: 'shield_' + next.phase,
    entityId: id,
    atMs: next.changedAt,
    detail: next.reason || 'restored',
    actorUid: actor,
    revision: next.revision,
  });
}
export async function recordReceipt(
  tx: FirebaseFirestore.Transaction,
  root: FirebaseFirestore.DocumentReference,
  job: FirebaseFirestore.DocumentData,
  status: 'published' | 'failed',
) {
  const ref = root.collection('growth_connections').doc(job.connectionId);
  const connection = (await tx.get(ref)).data() as Stored | undefined;
  if (
    !connection ||
    job.accountId !== connection.accountId ||
    job.mode !== connection.mode ||
    job.channel !== connection.channel
  )
    return;
  const guard = connection.shield || clear;
  if ((job.shieldEpoch ?? 0) !== guard.epoch) return;
  const next = receipt(guard, status, Date.now());
  if (guard === next) return;
  if (held(next)) recordChange(tx, root, job.connectionId, next, 'sentinel');
  else tx.update(ref, { shield: next });
  return held(next);
}
const inputSchema = z
  .object({
    id: z.string(),
    revision: z.number().int().nonnegative(),
    action: z.enum(actions),
    confirmed: z.literal(true),
  })
  .strict();
export async function shield(orgId: string, uid: string, body: Record<string, unknown>) {
  const root = orgRef(orgId);
  const channels = root.collection('growth_connections');
  if (body.impactId !== undefined) {
    const id = safeId(body.impactId);
    const results = await root
      .collection('growth_queue')
      .where('connectionId', '==', id)
      .select('productId', 'status', 'shieldEpoch')
      .limit(101)
      .get();
    return { jobs: results.docs.slice(0, 100).map((item) => item.data()), partial: results.size > 100 };
  }
  if (body.input !== undefined) {
    const input = parseInput(inputSchema, body.input);
    const id = safeId(input.id);
    return db.runTransaction(async (tx) => {
      const data = (await tx.get(channels.doc(id))).data();
      if (!data) throw new OperationsError(404, 'shield_missing', 'A conexão já não existe.');
      const item = project(id, data);
      if (input.revision !== item.guard.revision)
        throw new OperationsError(
          409,
          'shield_stale',
          'A situação mudou. Atualize a lista antes de confirmar.',
        );
      const next = transition(item, input.action, Date.now());
      recordChange(tx, root, id, next, uid);
      return { ok: true };
    });
  }
  const docs = await channels
    .select('name', 'channel', 'enabled', 'status', 'verifiedAt', 'shield')
    .limit(101)
    .get();
  return {
    accounts: docs.docs.slice(0, 100).map((s) => project(s.id, s.data())),
    partial: docs.size > 100,
  } satisfies SafetyList;
}
