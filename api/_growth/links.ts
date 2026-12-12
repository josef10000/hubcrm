import { randomBytes } from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db } from '../_utils/firebase.js';
import { orgRef } from '../_operations/store.js';
import { parseInput, OperationsError } from '../_operations/errors.js';
import { linkInput, destinationFor, countClick, type HubLink } from '../../src/shared/hubLinks.js';
const links = () => db.collection('hubLinks');
export async function linksAction(org: string, uid: string, op: string, raw: unknown) {
  if (op === 'links-list') {
    const snap = await orgRef(org).collection('hubLinks').orderBy('updatedAt', 'desc').limit(101).get();
    return { partial: snap.size > 100, links: snap.docs.slice(0, 100).map((d) => ({ id: d.id, ...d.data() })) };
  }
  const input = parseInput(linkInput, raw);
  const id = input.id || randomBytes(12).toString('base64url');
  const ref = links().doc(id),
    local = orgRef(org).collection('hubLinks').doc(id);
  return db.runTransaction(async (tx) => {
    const existing = (await tx.get(ref)).data();
    if (existing && existing.org !== org)
      throw new OperationsError(403, 'link_org', 'Link não pertence à organização.');
    if ((existing?.revision ?? 0) !== input.revision || (!existing && input.id))
      throw new OperationsError(409, 'link_conflict', 'Atualize o link antes de salvar.');
    const now = Date.now();
    const saved = {
      ...input,
      id,
      revision: input.revision + 1,
      clicks: existing?.clicks ?? 0,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    tx.set(ref, { ...saved, org });
    tx.set(local, saved);
    tx.create(orgRef(org).collection('enterpriseAudit').doc(), {
      title: 'Link · ' + input.title,
      at: now,
      actor: uid,
      status: input.enabled ? 'ativo' : 'pausado',
    });
    return saved;
  });
}
export async function resolveLink(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (!['GET', 'HEAD'].includes(req.method || '')) return res.status(405).end();
  const slug = typeof req.query.slug === 'string' ? req.query.slug : '';
  if (!/^[A-Za-z0-9_-]{16}$/.test(slug)) return res.status(404).end();
  const ref = links().doc(slug),
    snap = await ref.get();
  const value = snap.data();
  if (!value || !value.enabled || (value.expiresAt && value.expiresAt <= Date.now())) return res.status(404).end();
  const valid = linkInput.safeParse(Object.fromEntries(Object.keys(linkInput.shape).map((k) => [k, value[k]])));
  if (!valid.success) return res.status(404).end();
  if (
    countClick(
      req.method!,
      String(req.headers['user-agent'] || ''),
      String(req.headers['sec-purpose'] || req.headers.purpose || ''),
    )
  ) {
    const batch = db.batch();
    batch.update(ref, { clicks: FieldValue.increment(1) });
    batch.update(orgRef(value.org).collection('hubLinks').doc(slug), { clicks: FieldValue.increment(1) });
    await batch.commit().catch(() => console.error('[HubLinks] Contagem indisponível.'));
  }
  res.setHeader('Location', destinationFor(valid.data as HubLink));
  return res.status(302).end();
}
