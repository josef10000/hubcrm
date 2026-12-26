import type { VercelRequest, VercelResponse } from '@vercel/node';
import { randomBytes, createHash } from 'node:crypto';
import { z } from 'zod';
import { db } from '../_utils/firebase.js';
import { verifyHubOwner } from '../_utils/authMiddleware.js';
const id = z.string().regex(/^[a-zA-Z0-9_-]{8,128}$/);
const digest = (token: string) => createHash('sha256').update(token).digest('hex');
const day = 86400000;
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (req.method !== 'POST') return res.status(405).end();
  try {
    const b = req.body || {};
    const brands = db.collection('mail28Brands'),
      tokens = db.collection('mail28Tokens');
    if (b.op === 'unsubscribe' || b.op === 'preview') {
      const key = digest(
        z
          .string()
          .regex(/^[a-f0-9]{64}$/)
          .parse(b.token),
      );
      const ref = tokens.doc(key);
      const result = await db.runTransaction(async (t) => {
        const grant = (await t.get(ref)).data();
        if (!grant || grant.expiresAt < Date.now()) throw Error();
        const brand = brands.doc(grant.brandId);
        const c = brand.collection('items').doc(grant.contactId);
        const [meta, contact] = await t.getAll(brand, c);
        const row = contact.data();
        if (
          meta.get('org') !== grant.org ||
          row?.kind !== 'contact' ||
          row.createdAt !== grant.createdAt ||
          row.preferenceKey !== key
        )
          throw Error();
        const done = ['revoked', 'blocked'].includes(row.status);
        if (!done && b.op === 'unsubscribe') {
          const at = Date.now();
          t.update(c, {
            status: 'revoked',
            updatedAt: at,
            history: [
              ...(row.history || []),
              { at, action: 'Descadastro pelo titular', purpose: 'Marketing por e-mail' },
            ],
          });
          t.create(brand.collection('audit').doc(), {
            action: 'contact.unsubscribed',
            at,
            ids: [contact.id],
          });
        }
        return { brand: meta.get('name'), done: done || b.op === 'unsubscribe' };
      });
      return res.json(result);
    }
    const uid = await verifyHubOwner(req, res);
    if (!uid) return;
    const org = (await db.collection('profiles').doc(uid).get()).get('orgId');
    const brand = brands.doc(id.parse(b.brandId));
    if (!org || org === 'pending' || (await brand.get()).get('org') !== org) return res.status(403).end();
    const c = brand.collection('items').doc(id.parse(b.contactId));
    const result = await db.runTransaction(async (t) => {
      const row = (await t.get(c)).data();
      if (row?.kind !== 'contact' || row.updatedAt !== b.updatedAt || row.redacted) throw Error();
      const at = Date.now();
      const audit = brand.collection('audit').doc();
      if (b.op === 'export') {
        t.create(audit, { uid, at, action: 'export', ids: [c.id] });
        const data = { ...row };
        delete data.preferenceKey;
        return { data };
      }
      if (b.op === 'redact' && b.confirm === row.email && ['blocked', 'revoked'].includes(row.status)) {
        t.set(c, {
          id: c.id,
          kind: 'contact',
          redacted: true,
          name: 'Cadastro removido',
          email: '',
          status: 'blocked',
          createdAt: row.createdAt,
          updatedAt: at,
          history: [],
          tags: [],
          listIds: [],
        });
        if (row.preferenceKey) t.delete(tokens.doc(row.preferenceKey));
        t.create(audit, { uid, at, action: 'redact', ids: [c.id] });
        return { ok: true };
      }
      if (b.op !== 'link' || ['revoked', 'blocked'].includes(row.status)) throw Error();
      const token = randomBytes(32).toString('hex'),
        key = digest(token);
      if (row.preferenceKey) t.delete(tokens.doc(row.preferenceKey));
      t.create(tokens.doc(key), {
        brandId: brand.id,
        contactId: c.id,
        org,
        createdAt: row.createdAt,
        expiresAt: at + 90 * day,
      });
      t.update(c, { preferenceKey: key, updatedAt: at });
      t.create(audit, { uid, at, action: 'unsubscribe.link', ids: [c.id] });
      return { token };
    });
    return res.json(result);
  } catch {
    return res.status(400).json({ error: 'Link inválido, expirado ou cadastro alterado.' });
  }
}
