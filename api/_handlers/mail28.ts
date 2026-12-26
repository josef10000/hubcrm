import { isDeepStrictEqual } from 'node:util';
import type { VercelResponse } from '@vercel/node';
import { createHash, randomUUID } from 'node:crypto';
import { db, getFirebaseAdmin } from '../_utils/firebase.js';
import { verifyAuth, type AuthenticatedRequest, checkRateLimit } from '../_utils/authMiddleware.js';
import { SUPER_ADMIN_EMAIL } from '../../shared/constants.js';
import { isLegacyClientProfile } from '../../shared/access.js';
import { revenue } from './mailRevenue.js';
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
export default async function handler(req: AuthenticatedRequest, res: VercelResponse) {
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
        const parent = (await t.get(brands.doc(pointer.brandId))).data();
        if (!parent || parent.archivedAt || parent.org !== pointer.org) throw Error();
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
    const uid = await verifyAuth(req, res);
    const owner = req.verifiedEmail === SUPER_ADMIN_EMAIL;
    if (!uid) return;
    const org = (await db.collection('profiles').doc(uid).get()).get('orgId');
    if (!req.verifiedEmail || !org || org === 'pending') return res.status(403).end();

    function roleFor(data: FirebaseFirestore.DocumentData | undefined) {
      if (!uid || !data || data.archivedAt || data.org !== org) return null;
      if (owner) return 'owner';
      const grant = data.access?.[uid];
      return grant?.email === req.verifiedEmail && ['editor', 'manager', 'analyst'].includes(grant.role)
        ? grant.role
        : null;
    }
    function expose(d: FirebaseFirestore.DocumentData) {
      const { access, dna31, ...publicBrand } = d;
      return {
        ...publicBrand,
        role: roleFor(d),
        ...(owner ? { dna31: dna31 ?? null, access: access || {} } : {}),
      };
    }
    const queueId = b.queueId === undefined ? undefined : z.string().uuid().parse(b.queueId);
    if (queueId && (b.queueUid !== uid || b.queueOrg !== org)) return res.status(403).end();
    if (b.op === 'operations48') {
      if (!owner) return res.status(403).end();
      const { operations48 } = await import('./operations48.js');
      return res.json(await operations48(org, uid, b));
    }
    if (b.op === 'channelReport38') {
      if (!owner) return res.status(403).end();
      const product = z
        .string()
        .regex(/^[^/]{1,180}$/)
        .parse(b.productId);
      const root = db.collection('organizations').doc(org);
      if (!(await root.collection('offers').doc(product).get()).exists) return res.status(404).end();
      let query = root
        .collection('orders')
        .where('offerId', '==', product)
        .select(
          'amount',
          'currency',
          'status',
          'paidAt',
          'attribution.utmSource',
          'paymentId',
          'refundCents',
          'journey.identityConflict',
          'journey.lastTouch',
        )
        .orderBy('__name__');
      if(b.after) query=query.startAfter(z.string().regex(/^[^/]{1,512}$/).parse(b.after));
      const orders=await query.limit(501).get();
      const { monthly38 } = await import('../../src/shared/channel38.js');
      return res.json({...monthly38(orders.docs.slice(0,500).map(d=>d.data())),after:orders.size>500?orders.docs[499].id:null});
    }
    if (b.op === 'economics38') {
      if (!owner) return res.status(403).end();
      const product = z
        .string()
        .regex(/^[^/]{1,180}$/)
        .parse(b.productId);
      const cents = z.number().int().min(0).max(10000000000);
      const rate = cents.max(10000);
      const c = z
        .object({
          source: z.string().trim().min(1).max(100).toLowerCase(),
          month: z.string().regex(/^20[0-9]{2}-(0[1-9]|1[012])$/),
          fee: rate,
          tax: rate,
          unit: cents,
          fixed: cents,
          media: cents,
        })
        .strict()
        .parse(b.costs);
      const root = db.collection('organizations').doc(org);
      const ref = root.collection('channelCosts38').doc(product);
      const key = hash(JSON.stringify([c.month, c.source]));
      const result = await db.runTransaction(async (t) => {
        const [offer, current] = await t.getAll(root.collection('offers').doc(product), ref);
        const prev = current.get(key);
        if (!offer.exists) throw Error();
        if (queueId && prev?.queueId === queueId) return prev;
        if ((prev?.version || 0) !== b.version || (!prev && Object.keys(current.data() || {}).length >= 800))
          throw Error();
        const saved = { ...c, version: b.version + 1, queueId: queueId || null };
        t.set(ref, { [key]: saved }, { merge: true });
        t.create(ref.collection('history').doc(), { ...saved, at: Date.now(), uid });
        return saved;
      });
      return res.json(result);
    }
    if (b.op === 'launch32') {
      if (!owner) return res.status(403).end();
      const product = z
        .string()
        .regex(/^[^/]{1,180}$/)
        .parse(b.productId);
      const checks = z
        .array(z.enum(['research', 'test', 'automation', 'metrics']))
        .max(4)
        .parse(b.checks);
      const root = db.collection('organizations').doc(org);
      const ref = root.collection('launch32').doc(product);
      const version = await db.runTransaction(async (t) => {
        const [offer, current] = await t.getAll(root.collection('offers').doc(product), ref);
        if (queueId && current.get('queueId') === queueId) return current.get('version');
        if (!offer.exists || (current.get('version') || 0) !== b.version) throw Error();
        const next = { queueId: queueId || null, checks, version: b.version + 1, at: Date.now(), uid };
        t.set(ref, next);
        t.create(ref.collection('history').doc(), next);
        return next.version;
      });
      return res.json({ checks, version });
    }
    if (b.op === 'passport') {
      if (!owner) return res.status(403).end();
      return res.json(
        await (
          await import('./passport30.js')
        ).passport(
          org,
          z
            .string()
            .regex(/^[^/]{1,180}$/)
            .parse(b.productId),
        ),
      );
    }
    if (['archiveBrand', 'restoreBrand', 'deleteBrand'].includes(b.op)) {
      if (!owner) return res.status(403).end();
      const ref = brands.doc(id.parse(b.brandId));
      const problem = await db.runTransaction(async (t) => {
        const row = (await t.get(ref)).data();
        if (
          !row ||
          row.org !== org ||
          Boolean(row.archivedAt) !== (b.op !== 'archiveBrand') ||
          row.updatedAt !== b.version
        )
          return 'Cadastro alterado. Atualize a lista.';
        const at = Date.now();
        if (b.op === 'deleteBrand') {
          const tasks = db.collection('organizations').doc(org).collection('operationExecutions');
          if (!(await t.get(tasks.where('brandId', '==', ref.id).limit(1))).empty)
            return 'Há um histórico de pedidos de agentes vinculado. Mantenha a marca arquivada.';
          if (b.confirm !== row.name) return 'Digite o nome exato da marca.';
          if (row.productIds?.length || Object.keys(row.access || {}).length)
            return 'Restaure a marca e remova os produtos vinculados e as permissões.';
          if (
            !(await t.get(ref.collection('items').limit(1))).empty ||
            !(await t.get(forms.where('brandId', '==', ref.id).limit(1))).empty
          )
            return 'Há dados de Audiência ou E-mail vinculados. Mantenha a marca arquivada.';
          t.delete(ref);
        } else t.update(ref, { archivedAt: b.op === 'archiveBrand' ? at : null, updatedAt: at });
        t.create(ref.collection('audit').doc(), { uid, action: b.op, at, org });
        return '';
      });
      if (problem) return res.status(409).json({ error: problem });
      return res.json({ ok: true });
    }
    if (b.op === 'archivedBrands') {
      if (!owner) return res.status(403).end();
      return res.json({
        items: (await brands.where('org', '==', org).get()).docs.flatMap((d) =>
          d.get('archivedAt') ? [{ id: d.id, name: d.get('name'), updatedAt: d.get('updatedAt') }] : [],
        ),
      });
    }
    if (b.op === 'cityBrands') {
      if (!owner) return res.status(403).end();
      const docs = await brands
        .where('org', '==', org)
        .select('archivedAt', 'name', 'color', 'productIds')
        .limit(100)
        .get();
      return res.json({
        items: docs.docs
          .filter((d) => !d.get('archivedAt'))
          .map((d) => ({
            name: d.get('name'),
            color: d.get('color'),
            productIds: d.get('productIds') || [],
          })),
      });
    }
    if (b.op === 'brands')
      return res.json({
        items: (await brands.where('org', '==', org).get()).docs.flatMap((d) =>
          roleFor(d.data()) ? [expose(d.data())] : [],
        ),
      });
    if (b.op === 'brand' || b.op === 'editBrand') {
      if (!owner) return res.status(403).end();
      const d = b.op === 'brand' ? brands.doc() : brands.doc(id.parse(b.brandId));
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
      if (b.op === 'brand') {
        await d.create(data);
        return res.json(expose(data));
      }
      const snapshot = await d.get();
      const old = snapshot.data();
      if (old?.org !== org || old?.archivedAt) return res.status(403).end();
      const changes = db.batch();
      changes.update(d, data, { lastUpdateTime: snapshot.updateTime! });
      changes.create(d.collection('audit').doc(), { uid, at: data.updatedAt, action: 'editBrand' });
      await changes.commit();
      return res.json(expose({ ...old, ...data }));
    }
    const brand = brands.doc(id.parse(b.brandId));
    const metadata = await brand.get();
    const role = roleFor(metadata.data());
    if (!role) return res.status(403).end();
    if (b.op === 'balance33') {
      if (!owner) return res.status(403).end();
      const ids: string[] = metadata.get('productIds') || [];
      const ledger = db.collection('organizations').doc(org).collection('transactions');
      const now = Date.now(),
        cutoff = now - 30 * 86400000;
      const entries = new Map<string, { income: number; expense: number }>();
      let partial = false;
      for (let i = 0; i < ids.length; i += 30) {
        const rows = await ledger
          .where('offerId', 'in', ids.slice(i, i + 30))
          .select('type', 'status', 'offerId', 'paymentDate', 'date', 'amount', 'gatewayFee', 'netAmount')
          .limit(301)
          .get();
        if (rows.size > 300) partial = true;
        for (const doc of rows.docs.slice(0, 300)) {
          const r = doc.data(),
            at = r.paymentDate ?? r.date;
          if (r.status !== 'PAID' || !(at >= cutoff && at <= now) || !Number.isFinite(r.amount)) continue;
          const sums = entries.get(r.offerId) || { income: 0, expense: 0 };
          if (r.type === 'INCOME')
            sums.income += Math.round(100 * (r.netAmount ?? r.amount - (r.gatewayFee ?? 0)));
          else if (r.type === 'EXPENSE') sums.expense += Math.round(100 * r.amount);
          else continue;
          entries.set(r.offerId, sums);
        }
      }
      return res.json({ partial, rows: [...entries].map(([id, v]) => ({ id, ...v })) });
    }
    if (b.op === 'dna31') {
      if (!owner) return res.status(403).end();
      const text = z.string().trim().max(700);
      const dna31 = z
        .object({ audience: text, position: text, voice: text, visual: text, rivals: text, objectives: text })
        .strict()
        .parse(b.dna);
      await db.runTransaction(async (t) => {
        const current = (await t.get(brand)).data();
        if (queueId && current?.dnaRequest === queueId) return;
        if (!current || roleFor(current) !== 'owner' || current.updatedAt !== b.version) throw Error();
        const at = Date.now();
        t.update(brand, { dnaRequest: queueId || null, dna31, updatedAt: at });
        t.create(brand.collection('audit').doc(), { action: 'dna31', uid, at });
      });
      return res.json({ ok: true });
    }
    if (b.op === 'portfolio') {
      if (!owner) return res.status(403).end();
      const products = z
        .array(z.string().regex(/^[^/]{1,180}$/))
        .max(500)
        .parse(b.productIds);
      const goal = z.number().finite().min(0).max(1e10).parse(b.goal);
      const productIds = [...new Set(products)];
      await db.runTransaction(async (tx) => {
        const current = await tx.get(brand);
        if (queueId && current.get('portfolioRequest') === queueId) return;
        if (
          current.get('archivedAt') ||
          current.get('org') !== org ||
          (current.get('revision30') || 0) !== b.revision
        )
          throw Error();
        if (productIds.length) {
          const rows = await tx.getAll(
            ...productIds.map((key) => db.collection('organizations').doc(org).collection('offers').doc(key)),
          );
          if (rows.some((d) => !d.exists)) throw Error();
        }
        tx.update(brand, { portfolioRequest: queueId || null, productIds, goal, revision30: b.revision + 1 });
        tx.create(brand.collection('audit').doc(), {
          action: 'portfolio',
          at: Date.now(),
          uid,
          productIds,
          goal,
        });
      });
      return res.json({ ok: true });
    }
    if (b.op === 'grant' || b.op === 'revoke') {
      if (!owner) return res.status(403).end();
      const grant = b.op === 'grant';
      const member = grant ? await getFirebaseAdmin().auth().getUserByEmail(email.parse(b.email)) : undefined;
      const target = id.parse(grant ? member?.uid : b.target);
      if (target === uid || ['__proto__', 'constructor', 'prototype'].includes(target)) throw Error();
      if (grant && (!member?.emailVerified || !member.email || member.disabled)) throw Error();
      const next = await db.runTransaction(async (t) => {
        const existing = (await t.get(brand)).data();
        if (!existing || existing.archivedAt || existing.org !== org) throw Error();
        const access = { ...existing.access };
        if (grant) {
          const recipient = (await t.get(db.collection('profiles').doc(target))).data();
          if (!recipient || recipient.orgId !== org || isLegacyClientProfile(recipient)) throw Error();
          access[target] = {
            email: member?.email,
            role: z.enum(['editor', 'analyst', 'manager']).parse(b.role),
          };
        } else delete access[target];
        t.update(brand, { access });
        t.create(brand.collection('audit').doc(), {
          uid,
          target,
          at: Date.now(),
          action: b.op,
          role: access[target]?.role || null,
        });
        return { ...existing, access };
      });
      return res.json(expose(next));
    }
    if (b.op === 'revenue') {
      if (!owner) return res.status(403).end();
      return res.json(await revenue(org, brand.id));
    }
    if (b.op === 'summary') {
      const all = brand.collection('items');
      async function count(kind: string, status?: string) {
        const q = all.where('kind', '==', kind);
        return (await (status ? q.where('status', '==', status) : q).count().get()).data().count;
      }
      const [total, confirmed, campaigns, review, recent] = await Promise.all([
        count('contact'),
        count('contact', 'confirmed'),
        count('campaign'),
        count('campaign', 'review'),
        owner || role === 'manager'
          ? all.orderBy('updatedAt', 'desc').limit(8).select('name', 'updatedAt').get()
          : null,
      ]);
      return res.json({
        summary: { Contatos: total, Confirmados: confirmed, Campanhas: campaigns, 'Em revisão': review },
        items: recent?.docs.map((d) => ({ id: d.id, ...d.data() })) || [],
      });
    }
    if (role === 'analyst') return res.status(403).end();
    if (b.op === 'dns') {
      if (!owner) return res.status(403).end();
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
      const types: Record<string, string[]> = {
        library: ['campaign', 'template', 'list', 'segment'],
        journeys: ['campaign', 'list', 'journey'],
        capture: ['list', 'form', 'contact'],
        audience: ['list', 'segment', 'contact'],
        editor: ['list', 'segment', 'contact', 'campaign', 'template', 'experiment'],
        preferences: ['contact'],
      };
      const scope = role === 'editor' ? 'library' : String(b.scope);
      const source = Object.hasOwn(types, scope) ? ref.where('kind', 'in', types[scope]) : ref;
      const q = source.orderBy('__name__').limit(1000);
      const docs = (await (b.cursor ? q.startAfter(id.parse(b.cursor)) : q).get()).docs;
      let bytes = 0;
      const items = [];
      for (const doc of docs) {
        const data = doc.data();
        bytes += Buffer.byteLength(JSON.stringify(data));
        if (bytes > 3000000) break;
        delete data.preferenceKey;
        items.push(data);
      }
      return res.json({
        items,
        cursor: items.length === 1000 || items.length < docs.length ? items.at(-1)?.id : null,
      });
    }
    const rows = b.op === 'remove' ? [] : z.array(record).min(1).max(100).parse(b.rows);
    if (
      !owner &&
      (b.op !== 'save' ||
        rows.some(
          (r) => r.status === 'approved' || (role === 'editor' && !['campaign', 'template'].includes(r.kind)),
        ))
    )
      return res.status(403).end();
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
      if (roleFor((await t.get(brand)).data()) !== role) throw Error();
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
          if (!old && rows[i].id && !owner) throw Error();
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
            if (old?.redacted) throw Error();
            delete r.redacted;
            delete r.preferenceKey;
            if (old?.preferenceKey) r.preferenceKey = old.preferenceKey;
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
    if (saved) delete (saved as Record<string, unknown>).preferenceKey;
    return res.json({ id: batch[0]?.id || b.id, saved });
  } catch {
    return res.status(400).json({ error: 'Confira os campos e atualize a base antes de tentar novamente.' });
  }
}
