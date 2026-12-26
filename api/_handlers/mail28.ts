import { isDeepStrictEqual } from 'node:util';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createHash, randomUUID } from 'node:crypto';
import { db } from '../_utils/firebase.js';
import { verifyHubOwner, checkRateLimit } from '../_utils/authMiddleware.js';
import { z } from 'zod';
const id = z.string().regex(/^[a-zA-Z0-9_-]{8,128}$/);
const email = z.string().trim().email().max(254);
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
const record = z
  .object({
    kind: z.enum([
      'contact',
      'list',
      'segment',
      'campaign',
      'template',
      'form',
      'experiment',
      'journey',
      'newsletter',
      'brand',
    ]),
    name: z.string().max(500),
    id: id.optional(),
  })
  .passthrough();
const clean = (s: unknown) => (typeof s === 'string' ? s.slice(0, 200) : '');
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  try {
    const b =
        typeof req.body === 'string' && req.query.action === 'subscribe28'
          ? Object.fromEntries(new URLSearchParams(req.body))
          : req.body || {},
      brands = db.collection('mail28Brands'),
      forms = db.collection('mail28Forms');
    if (req.query.action === 'subscribe28') {
      if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN)
        return res.status(503).send('Captação indisponível');
      if (!(await checkRateLimit('mail28:' + String(req.headers['x-real-ip'] || req.socket.remoteAddress))))
        return res.status(429).end();
      const addr = email.parse(b.email),
        key = id.parse(b.formId);
      if (![true, 'true', 'on', '1'].includes(b.consent))
        return res.status(400).send('Confirme a autorização.');
      const pointer = (await forms.doc(key).get()).data();
      if (!pointer) return res.status(404).end();
      const ref = brands.doc(pointer.brandId).collection('items');
      await db.runTransaction(async (t) => {
        const form = (await t.get(ref.doc(key))).data();
        if (!form?.active || !form.notice || form.kind !== 'form') throw Error();
        const identity = hash(pointer.org + '|' + addr.toLowerCase()),
          c = ref.doc(identity);
        if ((await t.get(c)).exists) return;
        const now = Date.now();
        t.create(c, {
          id: identity,
          kind: 'contact',
          email: addr,
          name: clean(b.name) || addr,
          status: 'pending',
          updatedAt: now,
          createdAt: now,
          history: [],
          utm_source: clean(b.utm_source),
          utm_term: clean(b.utm_term),
          utm_content: clean(b.utm_content),
          utm_medium: clean(b.utm_medium),
          utm_campaign: clean(b.utm_campaign),
          source: clean(b.utm_source || b.source),
          listIds: form.listIds || [],
          tags: form.tags || [],
          capture: {
            at: now,
            formId: key,
            notice: form.notice,
            medium: clean(b.utm_medium),
            campaign: clean(b.utm_campaign),
          },
        });
      });
      return res.status(202).send('Solicitação recebida. A inscrição depende de confirmação.');
    }
    const uid = await verifyHubOwner(req, res);
    if (!uid) return;
    const org = (await db.collection('profiles').doc(uid).get()).get('orgId');
    if (!org || org === 'pending') return res.status(403).end();
    if (b.op === 'brands')
      return res.json({
        items: (await brands.where('org', '==', org).limit(100).get()).docs.map((d) => d.data()),
      });
    if (b.op === 'brand') {
      const d = brands.doc();
      const data = {
        id: d.id,
        org,
        kind: 'brand',
        updatedAt: Date.now(),
        name: z.string().trim().min(1).max(100).parse(b.name),
        domain: clean(b.domain),
        sender: email.parse(b.sender),
        color: z
          .string()
          .regex(/^#[a-f0-9]{6}$/i)
          .parse(b.color),
        niche: clean(b.niche),
      };
      await d.create(data);
      return res.json(data);
    }
    const brand = brands.doc(id.parse(b.brandId));
    const metadata = await brand.get();
    if (metadata.get('org') !== org) return res.status(403).end();
    if (b.op === 'dns') {
      const host = String(metadata.get('sender')).split('@').pop()!.toLowerCase();
      if (!/^(?:[a-z0-9-]+\.)+[a-z]{2,63}$/.test(host)) throw Error();
      const { resolveTxt, resolveMx } = await import('node:dns/promises');
      const selector = z
        .string()
        .regex(/^[a-zA-Z0-9_-]{0,63}$/)
        .parse(b.selector);
      const check = async (domain: string, pattern: RegExp) =>
        resolveTxt(domain)
          .then((records) =>
            records.some((parts) => pattern.test(parts.join('')))
              ? 'Registro encontrado'
              : 'Não identificado',
          )
          .catch(() => 'Inconclusivo');
      const [MX, SPF, DMARC, DKIM] = await Promise.all([
        resolveMx(host)
          .then((mx) => (mx.some((r) => r.exchange) ? 'Registro encontrado' : 'Não identificado'))
          .catch(() => 'Inconclusivo'),
        check(host, /^v=spf1\b/i),
        check('_dmarc.' + host, /^v=DMARC1\b/i),
        selector ? check(selector + '._domainkey.' + host, /\bp=\s*[A-Za-z0-9+/]+/) : 'Informe o seletor',
      ]);
      return res.json({ host, records: { MX, SPF, DMARC, DKIM } });
    }
    const ref = brand.collection('items');
    if (b.op === 'list') {
      const q = ref.orderBy('__name__').limit(150);
      const docs = (await (b.cursor ? q.startAfter(id.parse(b.cursor)) : q).get()).docs;
      let bytes = 0;
      const items = [];
      for (const doc of docs) {
        const data = doc.data();
        bytes += Buffer.byteLength(JSON.stringify(data));
        if (bytes > 3000000) break;
        items.push(data);
      }
      return res.json({
        items,
        cursor: items.length === 150 || items.length < docs.length ? items.at(-1)?.id : null,
      });
    }
    const rows = b.op === 'remove' ? [] : z.array(record).min(1).max(100).parse(b.rows);
    const batch = rows.map((r) => {
      if (r.kind === 'brand' || JSON.stringify(r).length > 200000) throw Error();
      const key =
        r.kind === 'contact' ? hash(org + '|' + email.parse(r.email).toLowerCase()) : r.id || randomUUID();
      if (r.id && r.id !== key) throw Error();
      return { ...r, id: key };
    });
    if (new Set(batch.map((r) => r.id)).size !== batch.length) throw Error();
    let saved: unknown;
    await db.runTransaction(async (t) => {
      const now = Date.now();
      if (b.op === 'remove') {
        const doc = ref.doc(id.parse(b.id)),
          old = (await t.get(doc)).data();
        if (!old || old.kind === 'contact' || old.status === 'approved') throw Error();
        if (old.kind === 'form') t.delete(forms.doc(doc.id));
        t.delete(doc);
      } else {
        const docs = await t.getAll(...batch.map((r) => ref.doc(r.id)));
        batch.forEach((row, i) => {
          const r: Record<string, any> = row;
          const old = docs[i].data();
          if (old?.kind === 'campaign' && old.status === 'approved') throw Error();
          if (r.kind === 'campaign') {
            if (
              !['draft', 'review', 'approved', 'cancelled'].includes(r.status) ||
              r.version !== (old?.version || 0) + 1
            )
              throw Error();
            if (r.status === 'approved') {
              if (
                !old ||
                old.status !== 'review' ||
                !old.content ||
                !old.html ||
                ![
                  'content',
                  'html',
                  'name',
                  'subject',
                  'scheduled',
                  'newsletter',
                  'productId',
                  'audienceId',
                ].every((k) => isDeepStrictEqual(old[k], r[k]))
              )
                throw Error();
              r.approvedAt = now;
              r.approvedBy = uid;
            } else {
              delete r.approvedAt;
              delete r.approvedBy;
            }
          }
          if (old && old.kind !== r.kind) throw Error();
          if (old && r.updatedAt && old.updatedAt !== r.updatedAt) throw Error();
          if (r.kind === 'contact') {
            if (old && (!r.updatedAt || old.email !== r.email)) throw Error();
            if (['revoked', 'blocked'].includes(old?.status)) r.status = old?.status;
            else if (!['blocked', 'revoked'].includes(r.status))
              r.status = old?.status === 'confirmed' ? 'confirmed' : 'pending';
          }
          if (r.kind === 'form') t.set(forms.doc(r.id), { brandId: brand.id, org });
          const updated = { ...r, createdAt: old?.createdAt || now, updatedAt: now };
          t.set(docs[i].ref, updated);
          if (batch.length === 1) saved = updated;
        });
      }
      t.create(brand.collection('audit').doc(), {
        at: now,
        uid,
        ids: batch.length ? batch.map((r) => r.id) : [b.id],
        action: batch.length ? 'save' : 'remove',
      });
    });
    return res.json({ id: batch[0]?.id || b.id, saved });
  } catch {
    return res.status(400).json({ error: 'Confira os campos e atualize a base antes de tentar novamente.' });
  }
}
