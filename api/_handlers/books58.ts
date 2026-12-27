import { parseInvoice78, read78, write78 } from './ledger78.js';
import { key78, validateItem } from '../../src/shared/fiscal78.js';
import type { VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { createHash, randomUUID } from 'node:crypto';
import { db } from '../_utils/firebase.js';
import { verifyAuth, type AuthenticatedRequest } from '../_utils/authMiddleware.js';
import { SUPER_ADMIN_EMAIL } from '../../shared/constants.js';
import {
  accounts,
  checks,
  cnpjValid,
  emptyBook,
  folders,
  lines,
  regimes,
  review,
  taxes,
  type Book,
} from '../../src/shared/books58.js';
const str = z.string().trim().max(140);
const required = str.min(1);
const money = z.number().int().min(0).max(90000000000);
const account = required.refine((s) => Object.hasOwn(accounts, s));
const posting = z.object({
  date: z.iso.date(),
  memo: required,
  amount: money.min(1),
  debit: account,
  credit: account,
  line: z.enum(lines),
  center: str,
  product: str,
  brand: str,
  source: required,
  flow: z.enum(['Operacional', 'Investimento', 'Financiamento', 'Abertura']),
});
const duty = z.object({
  name: z.enum(taxes),
  date: z.iso.date(),
  base: money,
  rate: z.number().int().min(0).max(10000),
  ref: required,
  paid: z.boolean(),
});
export function updateBook(current: Book, b: Record<string, unknown>, month: string) {
  const next = structuredClone(current);
  const reason = str.parse(b.reason || '');
  if (current.version !== b.version) throw Error('Versão desatualizada. Recarregue a competência.');
  if (current.closed && b.op !== 'reopen' && b.op !== 'access') throw Error('Competência encerrada.');
  switch (b.op) {
    case 'fiscal78': {
      const item = validateItem(b.item, current.version + 1);
      next.fiscal = [...(current.fiscal || []).filter((x) => key78(x) !== key78(item)), item];
      next.checks = [];
      break;
    }
    case 'reopen':
      if (!current.closed || reason.length < 8) throw Error('Informe o motivo da reabertura.');
      next.closed = false;
      next.checks = [];
      break;
    case 'close':
      if (review(current).blockers.length) throw Error('Conclua as conferências.');
      next.closed = true;
      break;
    case 'access':
      next.agentId = z
        .string()
        .regex(/^[a-zA-Z0-9_-]{0,100}$/)
        .parse(b.agentId);
      break;
    case 'settings':
      next.regime = z.enum(regimes).parse(b.regime);

      next.checks = [...new Set(z.array(z.enum(checks)).max(checks.length).parse(b.checks))];
      break;
    case 'post': {
      const rows = z.array(posting).min(1).max(500).parse(b.rows);
      const refs = new Set(current.entries.map((r) => r.source));
      for (const row of rows) {
        if (row.debit === row.credit || !row.date.startsWith(month) || refs.has(row.source))
          throw Error('Confira competência, referência única e contas distintas.');
        refs.add(row.source);
        next.entries.push(row);
      }
      next.checks = [];
      break;
    }
    case 'duty': {
      const d = duty.parse(b.duty);
      if (next.duties.some((x) => x.ref === d.ref)) throw Error('Referência fiscal repetida.');
      next.duties.push(d);
      next.checks = [];
      break;
    }
    case 'settle': {
      const d = next.duties.find((x) => x.ref === b.ref);
      if (!d) throw Error('Guia ausente');
      d.paid = !d.paid;
      next.checks = [];
      break;
    }
    case 'attach':
      next.checks = [];
      break;
    default:
      throw Error('Operação inválida');
  }
  next.version++;
  next.history.push({ action: b.op, reason, at: Date.now() });
  return next;
}
export default async function handler(req: AuthenticatedRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'POST') return res.status(405).end();
  const uid = await verifyAuth(req, res);
  if (!uid) return;
  if (req.verifiedEmail !== SUPER_ADMIN_EMAIL) return res.status(403).end();
  const org = (await db.collection('profiles').doc(uid).get()).get('orgId');
  if (!org || org === 'pending') return res.status(403).end();
  try {
    const b = req.body;
    const company = z.string().refine(cnpjValid).parse(b.company);
    const month = z
      .string()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
      .parse(b.month);
    const root = db.collection('organizations').doc(org);
    const ref = root.collection('books58').doc(company + '_' + month);
    if (b.op === 'agents') {
      const agents = await root.collection('operationAgents').select('name', 'tools', 'enabled').get();
      return res.json(
        agents.docs
          .filter((d) => d.get('enabled') && d.get('tools')?.includes('finance.read'))
          .map((d) => ({ id: d.id, name: d.get('name') || d.id })),
      );
    }
    if (b.op === 'read') return res.json((await db.runTransaction((t) => read78(t, ref))) || emptyBook());
    if (b.op === 'prior78') {
      const when = new Date(month + '-01T12:00:00Z');
      when.setUTCMonth(when.getUTCMonth() - 1);
      const previous = root.collection('books58').doc(company + '_' + when.toISOString().slice(0, 7));
      const old = await db.runTransaction((t) => read78(t, previous));
      return res.json(
        old?.closed ? old.fiscal?.filter((i) => ['profile', 'product', 'asset'].includes(i.area)) || [] : [],
      );
    }
    if (b.op === 'archive78') {
      const versions = await ref.collection('snapshots78').select('version', 'hash78').get();
      const prefs = await root.collection('settings').doc('preferences').get();
      return res.json({
        versions: versions.docs.map((d) => d.get('version')).sort((a, b) => b - a),
        suggestion: prefs.get('companyRegime') || '',
      });
    }
    if (b.op === 'snapshot78') {
      const key = String(z.number().int().positive().parse(b.key));
      const record = await db.runTransaction((t) => read78(t, ref.collection('snapshots78').doc(key)));
      if (!record) return res.status(404).end();
      return res.json(record);
    }
    if (b.op === 'file') {
      const file = await ref.collection('files').doc(z.uuid().parse(b.id)).get();
      if (!file.exists) return res.status(404).end();
      return res.json({ data: file.get('data') });
    }
    const book = await db.runTransaction(async (t) => {
      const current = await read78(t, ref);
      const next = updateBook(current || emptyBook(), b, month);
      if (b.op === 'access' && next.agentId) {
        const a = await t.get(root.collection('operationAgents').doc(next.agentId));
        if (!a.get('enabled') || !a.get('tools')?.includes('finance.read')) throw Error('Agente inválido');
      }
      if (b.op === 'attach') {
        const data = z.base64().min(4).max(800000).parse(b.data);
        const bytes = Buffer.from(data, 'base64');
        const name = required.regex(/^[^/\\]+\.(pdf|xml|png|jpe?g|ofx|csv)$/i).parse(b.name);
        const hash = createHash('sha256').update(bytes).digest('hex');
        if (next.files.some((f) => f.hash === hash)) throw Error('Anexo já registrado.');
        const id = randomUUID();
        const invoice =
          /\.xml$/i.test(name) && ['NF-e', 'NFC-e', 'XML recebido'].includes(b.folder)
            ? parseInvoice78(bytes, company)
            : null;
        if (invoice) {
          const invoiceKey = root.collection('invoiceKeys78').doc(company + '_' + invoice.key);
          if ((await t.get(invoiceKey)).exists)
            throw Error('Anexo já registrado em uma competência deste CNPJ.');
          t.create(invoiceKey, { month, id });
          if (next.files.some((f) => f.invoice?.key === invoice.key))
            throw Error('Anexo com chave repetida.');
          if (
            b.folder !== 'XML recebido' &&
            (!invoice.outgoing || (b.folder === 'NF-e') !== (invoice.model === '55'))
          )
            throw Error('Confira a pasta de destino do XML.');
        }
        next.files.push({
          ...(invoice ? { invoice } : {}),
          name,
          folder: z.enum(folders).parse(b.folder),
          ref: required.parse(b.ref),
          hash,
          id,
        });
        t.create(ref.collection('files').doc(id), { data, hash });
      }
      const digest = write78(t, ref, next, month);
      if (b.op === 'close')
        write78(t, ref.collection('snapshots78').doc(String(next.version)), next, month, true);
      t.create(ref.collection('audit').doc(String(next.version)), {
        uid,
        digest,
        ...(b.op === 'fiscal78' ? { revision: next.fiscal?.at(-1) } : {}),
        ...next.history.at(-1),
        version: next.version,
      });
      return next;
    });
    return res.json(book);
  } catch (e) {
    const msg =
      e instanceof Error &&
      !(e instanceof z.ZodError) &&
      /^(Versão|Competência|Informe|Conclua|Confira|Referência|Anexo|Limite)/.test(e.message)
        ? e.message
        : 'Confira os dados, o CNPJ e o tamanho dos anexos.';
    return res.status(400).json({ error: msg });
  }
}
