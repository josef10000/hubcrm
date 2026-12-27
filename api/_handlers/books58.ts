import { summary188 } from '../../src/shared/fiscalBridge188.js';
import { apply148, configure148, policy148, type Company148 } from '../../src/shared/company148.js';
import { segregate108, annual108 } from '../../src/shared/fiscal108.js';
import { reportSchema } from '../../src/shared/mei78.js';
import { calendar188, parseInvoice78, read78, write78 } from './ledger78.js';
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
  canBeIdle148,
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
    case 'mei78': {
      const profile = current.fiscal?.find((i) => i.area === 'profile');
      if (current.regime !== 'MEI' || !profile || profile.values[6].slice(0, 7) > month)
        throw Error('Confira regime e início das atividades no cadastro.');
      next.mei = reportSchema.parse(b.report);
      next.checks = [];
      break;
    }
    case 'fiscal78': {
      const item = validateItem(b.item, current.version + 1);
      if (
        item.area === 'codes' &&
        !current.fiscal?.some((x) => x.area === 'product' && x.values[0] === item.values[0])
      )
        throw Error('Confira o SKU na classificação de produtos.');
      if (
        item.area === 'movement' &&
        (!item.values[3].startsWith(month) ||
          !current.entries.some(
            (x) => x.source === item.values[0] && x.amount === Math.round(Number(item.values[2]) * 100),
          ))
      )
        throw Error('Confira competência, referência e valor do lançamento.');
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
    case 'idle148':
      if (!canBeIdle148(current))
        throw Error('Confira os lançamentos, notas, empregados e obrigações do mês.');
      next.idleReason = z.string().trim().min(12).max(180).parse(b.reason);
      next.checks = [];
      break;
    case 'settings':
      next.regime = z.enum(regimes).parse(b.regime);
      if (next.regime !== current.regime && current.mei) {
        if (b.archiveMei !== true) throw Error('Confira o arquivamento do relatório MEI.');
        delete next.mei;
        next.checks = [];
      }

      next.checks =
        current.mei && !next.mei
          ? []
          : [...new Set(z.array(z.enum(checks)).max(checks.length).parse(b.checks))];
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
    case 'das78': {
      if (current.regime !== 'MEI' || current.duties.some((d) => d.name === 'DAS'))
        throw Error('Confira o regime e os registros de DAS deste mês.');
      next.duties.push({
        name: 'DAS',
        date: z.iso.date().parse(b.date),
        base: 0,
        rate: 0,
        fixed: money.min(1).parse(b.amount),
        ref: 'DAS-MEI-' + month,
        paid: false,
      });
      next.checks = [];
      break;
    }
    case 'duty': {
      const d = duty.parse(b.duty);
      if (d.name === 'DAS' && current.regime === 'MEI' && current.duties.some((x) => x.name === 'DAS'))
        throw Error('Confira a guia já registrada.');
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
    const root = db.collection('organizations').doc(org);
    const config = root.collection('finance148').doc('company');
    if (b.op === 'company148') {
      const data = (await config.get()).data();
      if (data) return res.json(data);
      const [directory, prefs, legacy] = await Promise.all([
        root.collection('fiscalDirectory108').doc(uid).get(),
        root.collection('settings').doc('preferences').get(),
        root.collection('books58').orderBy('__name__').select().limit(241).get(),
      ]);
      const firstId = legacy.docs[0]?.id.split('_')[0];
      const lastId = legacy.docs.at(-1)?.id.split('_')[0];
      const suggested =
        (legacy.size < 241 && firstId && firstId === lastId ? firstId : directory.get('preferred')) || '';
      let prior;
      if (cnpjValid(suggested)) {
        const latest = legacy.docs.filter((d) => d.id.startsWith(suggested + '_')).at(-1);
        if (latest && legacy.size < 241) {
          const previous = await db.runTransaction((t) => read78(t, latest.ref));
          const values = previous?.fiscal?.find((x) => x.area === 'profile')?.values;
          if (values && previous?.regime)
            prior = { values, regime: previous.regime, from: latest.id.slice(-7) };
        }
      }
      return res.json({
        revision: 0,
        prior,
        timeline: [],
        cnpj: cnpjValid(suggested) ? suggested : '',
        suggestion: prefs.get('companyRegime') || '',
      });
    }
    if (b.op === 'configure148') {
      return res.json(
        await db.runTransaction(async (t) => {
          const old = (await t.get(config)).data() as Company148 | undefined;
          const data = configure148(old, b);
          if (!old) {
            const legacy = await t.get(root.collection('books58').limit(1));
            if (!legacy.empty && !data.cnpj)
              throw Error(
                'Informe o CNPJ da Hub Central no Financeiro para preservar o histórico já cadastrado.',
              );
          }
          if (old && !old.cnpj && data.cnpj) {
            const existing = await t.get(
              root
                .collection('books58')
                .orderBy('__name__')
                .startAt(data.cnpj + '_')
                .endAt(data.cnpj + '_9999-12')
                .limit(1),
            );
            if (!existing.empty) throw Error('Confira os livros existentes antes de vincular este CNPJ.');
          }
          t.set(config, data);
          t.create(config.collection('history').doc(String(data.revision)), {
            uid,
            at: Date.now(),
            from: b.from,
            regime: b.regime,
            values: b.values,
            cnpj: data.cnpj,
          });
          return data;
        }),
      );
    }
    if (b.op === 'history148')
      return res.json(
        (await config.collection('history').orderBy('at', 'desc').limit(50).get()).docs.map((d) => d.data()),
      );
    const finance = (await config.get()).data() as Company148 | undefined;
    if (b.op !== 'lookup108' && !finance)
      throw Error('Informe os dados em Financeiro → Empresa e tributação.');
    const company = b.op === 'lookup108' ? z.string().refine(cnpjValid).parse(b.company) : finance!.key;
    if (b.op !== 'lookup108' && b.company !== undefined && b.company !== company)
      throw Error('Confira a empresa no Financeiro.');
    const month = z
      .string()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
      .parse(b.month);
    if (b.op === 'lookup108') {
      if (!/^\d{14}$/.test(company)) throw Error('Confira o cadastro manualmente para CNPJ alfanumérico.');
      const response = await fetch('https://brasilapi.com.br/api/cnpj/v1/' + company, {
        redirect: 'error',
        signal: AbortSignal.timeout(7000),
      }).catch(() => null);
      if (!response?.ok)
        throw Error('Confira o cadastro manualmente. BrasilAPI indisponível ou CNPJ não localizado.');
      const data = z
        .object({
          cnpj: z.literal(company),
          razao_social: z.string(),
          uf: z.string(),
          municipio: z.string(),
          cnae_fiscal: z.coerce.string(),
          data_inicio_atividade: z.iso.date(),
        })
        .parse(await response.json());
      return res.json([
        data.razao_social,
        data.uf,
        data.municipio,
        data.cnae_fiscal.padStart(7, '0'),
        'Conferir',
        'Conferir',
        data.data_inicio_atividade,
        'A revisar',
      ]);
    }
    if (!finance) throw Error('Confira a configuração financeira.');
    const ref = root.collection('books58').doc(company + '_' + month);
    if (b.op === 'summary188')
      return res.json(
        summary188(
          apply148((await db.runTransaction((t) => read78(t, ref))) || emptyBook(), finance, month),
          month,
        ),
      );
    if (b.op === 'year188') {
      const rows = await db.runTransaction(
        async (t) => {
          const result = [];
          const refs = Array.from({ length: 12 }, (_, i) =>
            root
              .collection('books58')
              .doc(company + '_' + month.slice(0, 5) + String(i + 1).padStart(2, '0')),
          );
          for (const doc of await t.getAll(...refs)) {
            const key = doc.id.slice(-7);
            const head = doc.data();
            if (!head) {
              result.push({ key });
              continue;
            }
            if (head.pages78 && head.calendar188) {
              result.push({ key, ...head.calendar188 });
              continue;
            }
            const data = head.pages78 ? await read78(t, doc.ref) : (head as Book);
            result.push(data ? { key, ...calendar188(data) } : { key });
          }
          return result;
        },
        { readOnly: true },
      );
      return res.json({ rows, revision: finance.revision });
    }
    if (b.op === 'simple108') {
      const prefix = company + '_' + month.slice(0, 5);
      const rows = await db.runTransaction(
        async (t) => {
          const result = [];
          for (let i = 1; i <= 12; i++) {
            const id = prefix + String(i).padStart(2, '0');
            const data = await read78(t, root.collection('books58').doc(id));
            if (data) result.push(segregate108(data, id.slice(-7)));
          }
          return result;
        },
        { readOnly: true },
      );
      return res.json(rows);
    }
    if (b.op === 'dossier108' || b.op === 'record108') {
      const year = month.slice(0, 4);
      const dossier = root.collection('fiscalYears108').doc(company + '_' + year);
      const events = dossier.collection('events');
      if (b.op === 'simple108') {
        const prefix = company + '_' + month.slice(0, 5);
        const rows = await db.runTransaction(
          async (t) => {
            const result = [];
            for (let i = 1; i <= 12; i++) {
              const id = prefix + String(i).padStart(2, '0');
              const data = await read78(t, root.collection('books58').doc(id));
              if (data) result.push(segregate108(data, id.slice(-7)));
            }
            return result;
          },
          { readOnly: true },
        );
        return res.json(rows);
      }
      if (b.op === 'dossier108') {
        return res.json((await events.orderBy('at', 'desc').limit(100).get()).docs.map((d) => d.data()));
      }
      const form = z.enum(['DASN-SIMEI', 'PGDAS-D', 'DEFIS', 'NFS-e', 'NF-e', 'NFC-e']).parse(b.form);
      const period = ['DASN-SIMEI', 'DEFIS'].includes(form) ? year : month;
      const kind = z
        .enum(['Revisão', 'Original', 'Retificadora', 'Cancelamento', 'Correção', 'Devolução'])
        .parse(b.kind);
      const reference = z.string().trim().min(3).max(120).parse(b.reference);
      const key = createHash('sha256')
        .update(JSON.stringify([form, period, reference.toUpperCase()]))
        .digest('hex');
      const result = await db.runTransaction(async (t) => {
        const eventRef = events.doc(key);
        if ((await t.get(eventRef)).exists) throw Error('Referência já registrada.');
        let snapshot = null;
        if (kind === 'Revisão') {
          const latest = (await t.get(config)).data() as Company148;
          if (!latest.cnpj || latest.revision !== finance.revision)
            throw Error('Confira a identificação da empresa e recarregue.');
          if (form !== 'DASN-SIMEI') throw Error('Confira a declaração.');
          const rows = await t.get(
            root
              .collection('meiMonths78')
              .orderBy('__name__')
              .startAt(company + '_' + year + '-01')
              .endAt(company + '_' + year + '-12'),
          );
          if (rows.docs.some((d) => policy148(latest, d.get('month'))?.regime !== 'MEI'))
            throw Error('Confira os períodos de opção pelo MEI.');
          snapshot = annual108(
            rows.docs.map((d) => d.data() as import('../../src/shared/mei78.js').Month78),
            latest.cnpj,
            year,
          );
          if (
            snapshot.blockers.length ||
            snapshot.excess ||
            JSON.stringify(snapshot.versions) !== JSON.stringify(b.versions)
          )
            throw Error('Confira os meses, o limite e as versões antes de aprovar.');
        }
        const event = { form, period, reference, kind, snapshot, at: Date.now(), uid };
        t.create(eventRef, event);
        return event;
      });
      return res.json(result);
    }
    if (b.op === 'year78' || b.op === 'annual108') {
      const start = company + '_' + month.slice(0, 5);
      const results = await root
        .collection('meiMonths78')
        .orderBy('__name__')
        .startAt(start + '01')
        .endAt(b.op === 'annual108' ? start + '12' : company + '_' + month)
        .limit(12)
        .get();
      if (b.op === 'annual108')
        return res.json(
          annual108(
            results.docs.map((d) => d.data() as import('../../src/shared/mei78.js').Month78),
            finance.cnpj,
            month.slice(0, 4),
          ),
        );
      return res.json(results.docs.map((d) => d.data()));
    }
    if (b.op === 'agents') {
      const agents = await root.collection('operationAgents').select('name', 'tools', 'enabled').get();
      return res.json(
        agents.docs
          .filter((d) => d.get('enabled') && d.get('tools')?.includes('finance.read'))
          .map((d) => ({ id: d.id, name: d.get('name') || d.id })),
      );
    }
    if (b.op === 'read')
      return res.json({
        ...apply148((await db.runTransaction((t) => read78(t, ref))) || emptyBook(), finance, month),
        companyKey: company,
        companyNumber: finance.cnpj,
        targetRegime: policy148(finance, month)?.regime,
        financeRevision: finance.revision,
      });
    if (b.op === 'prior78') {
      const when = new Date(month + '-01T12:00:00Z');
      when.setUTCMonth(when.getUTCMonth() - 1);
      const previous = root.collection('books58').doc(company + '_' + when.toISOString().slice(0, 7));
      const old = await db.runTransaction((t) => read78(t, previous));
      return res.json(
        old?.closed
          ? old.fiscal?.filter((i) => ['product', 'asset', 'codes', 'accountName'].includes(i.area)) || []
          : [],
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
    if (b.op === 'xsd148') {
      const id = z.uuid().parse(b.id);
      const source = await db.runTransaction((t) => read78(t, ref));
      const file = source?.files.find((f) => f.id === id && f.invoice);
      if (!file || !finance.cnpj) throw Error('Confira o XML anexado e o cadastro.');
      const data = (await ref.collection('files').doc(id).get()).get('data');
      const bytes = Buffer.from(data, 'base64');
      if (createHash('sha256').update(bytes).digest('hex') !== file.hash)
        throw Error('Confira a integridade do arquivo.');
      parseInvoice78(bytes, finance.cnpj);
      const { validate148 } = await import('./xsd148.js');
      return res.json(await validate148(bytes));
    }
    if (b.op === 'file') {
      const file = await ref.collection('files').doc(z.uuid().parse(b.id)).get();
      if (!file.exists) return res.status(404).end();
      return res.json({ data: file.get('data') });
    }
    const book = await db.runTransaction(async (t) => {
      const latest = (await t.get(config)).data() as Company148;
      if (latest.revision !== b.financeRevision)
        throw Error('Versão do Financeiro alterada. Recarregue a competência.');
      const current = await read78(t, ref);
      let working = apply148(current || emptyBook(), latest, month);
      if (b.op === 'fiscal78' && b.item?.area === 'profile')
        throw Error('Confira o cadastro pelo Financeiro.');
      if (b.op === 'settings' && b.regime !== policy148(latest, month)?.regime)
        throw Error('Confira o regime pelo Financeiro.');
      if (working.policyConflict) {
        if (b.op !== 'settings' || b.archiveMei !== true)
          throw Error('Confira a mudança de regime e confirme o arquivamento.');
        working = { ...working, policyConflict: false };
      }
      const next = updateBook(working, b, month);
      if (b.op === 'fiscal78' && b.item?.area === 'certificate') {
        const { root18 } = await import('../_operations/access18.js');
        const vault = (await t.get(root18(org))).data();
        const [id, , , env] = next.fiscal!.at(-1)!.values;
        const item = vault?.items?.find(
          (item: import('../../src/shared/operations/secrets18.js').Item18) => item.id === id,
        );
        if (
          vault?.locked ||
          !item ||
          item.kind !== 'Certificado' ||
          !item.enabled ||
          item.environment !== (env === 'Produção' ? 'production' : 'test') ||
          (item.expiresAt && item.expiresAt <= Date.now())
        )
          throw Error('Confira a referência, validade e ambiente do certificado no Hub Secrets.');
      }
      if (b.op === 'reopen') {
        delete next.idleReason;
      }
      if (!canBeIdle148(next)) delete next.idleReason;
      if (next.policyConflict) delete next.policyConflict;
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
            ? parseInvoice78(bytes, finance.cnpj || 'SEM-CNPJ')
            : null;
        if (invoice) {
          const invoiceKey = root.collection('invoiceKeys78').doc(finance.cnpj + '_' + invoice.key);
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
      if (current?.mei && !next.mei) {
        t.create(ref.collection('meiArchive78').doc(String(current.version)), {
          report: current.mei,
          uid,
          at: Date.now(),
        });
        t.delete(root.collection('meiMonths78').doc(ref.id));
      }
      if (next.mei) {
        const opening = next.fiscal?.find((i) => i.area === 'profile')?.values[6];
        if (!opening || opening.slice(0, 7) > month) throw Error('Confira o início das atividades.');
        t.set(root.collection('meiMonths78').doc(ref.id), {
          month,
          opening,
          version: next.version,
          closed: next.closed,
          report: next.mei,
        });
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
