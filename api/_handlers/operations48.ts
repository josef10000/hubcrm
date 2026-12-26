import { z } from 'zod';
import { createHash } from 'node:crypto';
import { db } from '../_utils/firebase.js';
import {
  paying48,
  areas48,
  fields48,
  test48,
  type Area48,
  type Entry48,
} from '../../src/shared/operations48.js';
const id = z.string().regex(/^[A-Za-z0-9_-]{1,180}$/);
const schema = z.object({
  area: z.enum(Object.keys(areas48) as [Area48, ...Area48[]]),
  kind: z.string(),
  values: z.array(z.string().trim().min(1).max(600)).max(7),
  version: z.number().int().nonnegative(),
  stage: z.enum(['Rascunho', 'Revisado']),
  id: id.optional(),
});
export function validate48(input: unknown) {
  const r = schema.parse(input);
  const labels = fields48[r.area];
  if (!areas48[r.area].slice(1).includes(r.kind) || labels.length !== r.values.length)
    throw Error('Formato inválido');
  labels.forEach((l, i) => {
    const x = r.values[i];
    if (/^(Visitas|Vendas|Limite)/.test(l))
      z.string()
        .regex(/^\d{1,9}$/)
        .parse(x);
    if (l.includes('R$') || l.includes('%')) {
      z.string()
        .regex(/^-?\d{1,9}(\.\d{1,2})?$/)
        .parse(x);
      if ((+x < 0 && r.area !== 'experiment') || (l.includes('%') && +x > 100)) throw Error('Valor inválido');
    }
    if (/^(Último|Revisar|Válida|Publicar|Vencimento|Prazo|Renovação)/.test(l)) z.iso.date().parse(x);
    if (l === 'Cliente (ID)') id.parse(x);
  });
  if (r.area === 'experiment') test48(r.values);
  return r;
}
export async function operations48(org: string, uid: string, b: Record<string, unknown>) {
  const product = id.parse(b.productId);
  const root = db.collection('organizations').doc(org);
  const offer = root.collection('offers').doc(product);
  if (!(await offer.get()).exists) throw Error('Produto inválido');
  const entries = offer.collection('operations48');
  if (b.month) {
    const month = z
      .string()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
      .parse(b.month);
    const periods = await offer
      .collection('ledger40')
      .orderBy('period')
      .startAt(month)
      .endAt(month + '-31')
      .get();
    return { periods: periods.docs.map((doc) => doc.data()) };
  }
  if (b.client) {
    const client = id.parse(b.client);
    const orders = await root
      .collection('orders')
      .where('clientId', '==', client)
      .where('offerId', '==', product)
      .select('status', 'paidAt', 'amount', 'refundCents', 'currency')
      .limit(51)
      .get();
    return {
      orders: orders.docs
        .slice(0, 50)
        .map((d) => d.data())
        .sort((a, b) => b.paidAt - a.paidAt),
      partial: orders.size > 50,
    };
  }
  if (b.entry) {
    const r = validate48(b.entry);
    const customer = ['license', 'privacy', 'recovery'].includes(r.area)
      ? root.collection('clients').doc(r.values[0])
      : null;
    const ref =
      r.area === 'license'
        ? entries.doc('license_' + createHash('sha256').update(r.values[0]).digest('hex'))
        : entries.doc(id.parse(r.id));
    const next: Entry48 = { ...r, id: ref.id, version: r.version + 1, at: Date.now() };
    await db.runTransaction(async (t) => {
      const old = await t.get(ref);
      if (
        (old.get('version') ?? 0) !== r.version ||
        (old.exists && old.get('area') !== r.area) ||
        (!old.exists && r.area !== 'license' && ref.id.startsWith('license_'))
      )
        throw Error('Conflito');
      if (
        customer &&
        (!(await t.get(customer)).exists || (old.exists && old.get('values')[0] !== customer.id))
      )
        throw Error('Cliente inválido');
      if (r.area === 'license') {
        const month = new Date(next.at)
          .toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })
          .slice(0, 7);
        next.opening =
          old.get('opening')?.month === month
            ? old.get('opening')
            : { month, paying: old.exists && paying48(old.data() as Entry48, month + '-01') };
      }
      if (customer) {
        const block = offer.collection('contactBlocks48').doc(customer.id);
        if (
          r.area === 'recovery' &&
          r.stage === 'Revisado' &&
          !['Não contatar', 'Recuperado'].includes(r.kind) &&
          (await t.get(block)).exists
        )
          throw Error('Contato bloqueado');
        if (['Não contatar', 'Revogação', 'Exclusão'].includes(r.kind) && r.stage === 'Revisado')
          t.set(block, { at: next.at, reason: r.kind });
      }
      t.set(ref, next);
      t.create(ref.collection('history').doc(String(next.version)), { ...next, uid });
    });
    return { saved: next };
  }
  let query = entries.orderBy('at', 'desc').limit(101);
  if (b.after) {
    const after = await entries.doc(id.parse(b.after)).get();
    if (!after.exists) throw Error('Cursor inválido');
    query = query.startAfter(after);
  }
  const list = await query.get();
  return { rows: list.docs.slice(0, 100).map((d) => d.data()), more: list.size > 100 };
}
