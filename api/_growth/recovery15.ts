import { db } from '../_utils/firebase.js';
import { orgRef } from '../_operations/store.js';
import { OperationsError, record, safeId } from '../_operations/errors.js';
import { canMove, checkSource, checkRestore, kindOf } from './recoveryPolicy.js';
import { recoveryDays, type Kind } from '../../src/shared/recovery15.js';
import { isLegacyClientProfile } from '../../shared/access.js';
import { Timestamp } from 'firebase-admin/firestore';

function denied(): never {
  throw new OperationsError(403, 'scope', 'Sem autorização para recuperar ou mover este registro.');
}
function missing(): never {
  throw new OperationsError(404, 'gone', 'Registro indisponível ou já recuperado.');
}
function retention(days: unknown) {
  return typeof days === 'number' && recoveryDays.includes(days) ? days : 30;
}
// Metadata is isolated so listing the bin never reads or serializes a saved document.
export async function recovery15(org: string, uid: string, input: unknown, owner: boolean) {
  const body = record(input);
  const root = orgRef(org);
  const finance = body.scope === 'finance';
  const personal = body.scope === 'appearance' || finance;
  if (!owner && !personal && body.action !== 'move') denied();
  const scope = finance
    ? db.collection('personalFinance').doc(uid)
    : personal
      ? db.collection('appearanceProfiles').doc(uid)
      : root;
  const bin = scope.collection('recovery15');
  const records = scope.collection('recoveryBodies15');
  const journal = scope.collection('recoveryHistory15');
  const config = scope.collection('recoveryPolicy15').doc('policy');
  const now = Date.now();
  function source(kind: Kind, id: string) {
    if (kind === 'notes') {
      if (body.scope !== 'appearance') denied();
      return db.collection('profiles').doc(uid).collection('notes').doc(id);
    }
    if (finance !== (kind === 'assets' || kind === 'tools' || kind === 'planning')) denied();
    if (finance) return scope.collection(kind).doc(id);
    if (personal !== (kind === 'appearance')) denied();
    return scope.collection(personal ? 'profiles' : kind).doc(id);
  }
  if (body.action === 'policy') {
    const days = retention(body.days);
    if (days !== body.days) throw new OperationsError(400, 'period', 'Prazo inválido.');
    await config.set({ days, at: now, actor: uid });
    return { days };
  }
  if (body.action === 'list') {
    const expired = await bin.where('until', '<=', now).limit(30).get();
    if (expired.size) {
      const batch = db.batch();
      for (const item of expired.docs) {
        batch.delete(item.ref, { lastUpdateTime: item.updateTime });
        batch.delete(records.doc(item.id));
        batch.create(journal.doc(), {
          key: item.id,
          kind: item.get('kind'),
          action: 'expire',
          at: now,
          actor: uid,
        });
      }
      await batch.commit();
    }
    const cursor = body.after ? await bin.doc(safeId(body.after)).get() : null;
    if (cursor && !cursor.exists) missing();
    const query = bin.orderBy('at', 'desc');
    const [entries, history, policy] = await Promise.all([
      (cursor ? query.startAfter(cursor) : query).limit(41).get(),
      journal.orderBy('at', 'desc').limit(25).get(),
      config.get(),
    ]);
    return {
      days: retention(policy.get('days')),
      items: entries.docs
        .slice(0, 40)
        .filter((d) => d.get('until') > now)
        .map((d) => ({ key: d.id, ...d.data() })),
      more: entries.size > 40,
      after: entries.docs[39]?.id ?? '',
      history: history.docs.map((d) => d.data()),
    };
  }
  return db.runTransaction(async (tx) => {
    if (body.action === 'move') {
      const kind = kindOf(body.kind);
      const id = safeId(body.id);
      if (!owner && !finance && kind !== 'notes') {
        const profile = (await tx.get(db.collection('profiles').doc(uid))).data();
        if (!profile || profile.orgId !== org || org === 'pending' || isLegacyClientProfile(profile))
          denied();
        if (!canMove(kind, profile.permissions)) {
          const role = (await tx.get(root.collection('roles').doc(safeId(profile.roleId)))).data();
          if (!canMove(kind, role?.permissions)) denied();
        }
      }
      const ref = source(kind, id);
      const snapshot = await tx.get(ref);
      const data = snapshot.data();
      if (!data) missing();
      checkSource(kind, data, body.version);
      const days = retention((await tx.get(config)).get('days'));
      const until = now + days * 86400000;
      const item = bin.doc();
      const key = item.id;
      const name =
        [data.name, data.title, data.description, data.label, data.pattern, data.category].find(
          (v) => typeof v === 'string' && v.trim(),
        ) || 'Sem título';
      const expiresAt = Timestamp.fromMillis(until);
      tx.create(item, { kind, name: String(name).slice(0, 120), at: now, until, expiresAt });
      tx.create(records.doc(key), { id, kind, data, expiresAt });
      tx.delete(ref);
      tx.create(journal.doc(), { key, kind, action: 'move', at: now, actor: uid });
      return { key };
    }
    if (body.action === 'restore') {
      const key = safeId(body.key);
      const item = bin.doc(key);
      const copy = records.doc(key);
      const meta = (await tx.get(item)).data();
      const saved = (await tx.get(copy)).data();
      if (!meta || !saved || saved.kind !== meta.kind) missing();
      const kind = kindOf(meta.kind);
      const ref = source(kind, safeId(saved.id));
      checkRestore(meta.until, Date.now(), (await tx.get(ref)).exists);
      if (kind === 'transactions' && typeof saved.data.referenceId === 'string' && saved.data.referenceId) {
        const current = await tx.get(
          root.collection('transactions').where('referenceId', '==', saved.data.referenceId).limit(1),
        );
        if (!current.empty)
          throw new OperationsError(
            409,
            'reference',
            'Já existe uma movimentação para essa referência financeira. Revise o extrato.',
          );
      }
      tx.create(ref, saved.data);
      tx.delete(copy);
      tx.delete(item);
      tx.create(journal.doc(), { key, kind, action: 'restore', at: now, actor: uid });
      return { key };
    }
    throw new OperationsError(400, 'action', 'Ação inválida.');
  });
}
