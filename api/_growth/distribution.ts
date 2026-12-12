import { invalidateTrackingSite } from './ingestion.js';
import { siteSchema as trackingSchema } from '../../src/shared/growth/contracts.js';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { db } from '../_utils/firebase.js';
import { orgRef } from '../_operations/store.js';
import { OperationsError, parseInput, record } from '../_operations/errors.js';
import { digest, matchesSecret } from '../_operations/security.js';
import {
  platforms,
  schemas,
  collectionNames,
  nextPoll,
  metricsSchema,
  type Kind,
} from '../../src/shared/distribution.js';

// All persistence is isolated here. A VPS repository must preserve transactions,
// revisions, leases and org boundaries before switching the backend.
const store = (org: string, kind: Kind) => orgRef(org).collection(collectionNames[kind]);
const kindSchema = z.enum(['account', 'site', 'content', 'publication']);
const identifier = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/);
function conflict() {
  return new OperationsError(409, 'revision_conflict', 'O registro mudou. Atualize a tela antes de salvar.');
}
export async function distribution(org: string, uid: string, op: string, input: unknown) {
  const body = record(input),
    now = Date.now();
  if (op === 'distribution-list') {
    const docs = await Promise.all(
      (Object.keys(schemas) as Kind[]).map((k) => store(org, k).orderBy('updatedAt', 'desc').limit(201).get()),
    );
    const productDocs=await Promise.all(['offers','ecommerce_products'].map(name=>orgRef(org).collection(name).limit(201).get()));
    const products=productDocs.flatMap(snapshot=>snapshot.docs.slice(0,200).map(doc=>({id:doc.id,name:String(doc.get('name')||doc.id)})));
    const names = ['accounts', 'sites', 'contents', 'publications'];
    return Object.fromEntries([
      ...docs.map((snapshot, i) => [names[i], snapshot.docs.slice(0, 200).map((d) => d.data())]),
      ['partial', [...docs,...productDocs].some((d) => d.size > 200)],
      ['products',products],
    ]);
  }
  if (op === 'distribution-save') {
    const kind = parseInput(kindSchema, body.kind);
    const parsed = schemas[kind].safeParse(body.record);
    if(!parsed.success)throw new OperationsError(400,'invalid_record',parsed.error.issues.map(i=>i.message).join(' / '));
    const item = parsed.data;
    const ref = store(org, kind).doc(item.id);
    const result = await db.runTransaction(async (tx) => {
      const before = (await tx.get(ref)).data();
      if ((before?.revision ?? 0) !== item.revision) throw conflict();
      if (kind === 'publication') {
        const publication = parseInput(schemas.publication, item);
        const [account, content] = await Promise.all([
          tx.get(store(org, 'account').doc(publication.accountId)),
          tx.get(store(org, 'content').doc(publication.contentId)),
        ]);
        if (!account.exists || account.get('archived') || !content.exists || content.get('archived'))
          throw new OperationsError(400, 'invalid_relation', 'Escolha conta e conteúdo ativos desta organização.');
        if (before && before.leaseUntil > now)
          throw new OperationsError(409, 'sync_running', 'Aguarde a coleta em andamento antes de editar.');
      }
      let tracking: ReturnType<typeof trackingSchema.parse> | undefined;
      const trackingSiteId = digest(org + ':' + item.id);
      if (kind === 'site') {
        const site = parseInput(schemas.site, item);
        if (site.trackingEnabled && !site.archived) {
          if (!identifier.safeParse(site.productId).success)
            throw new OperationsError(400, 'product_required', 'Selecione um produto para ativar o rastreamento.');
          const product = await tx.get(orgRef(org).collection('offers').doc(site.productId));
          const physical = product.exists
            ? null
            : await tx.get(orgRef(org).collection('ecommerce_products').doc(site.productId));
          if (!product.exists && !physical?.exists)
            throw new OperationsError(
              400,
              'product_required',
              'O produto não pertence ao catálogo desta organização.',
            );
          const origin = new URL(site.url);
          if (origin.protocol !== 'https:' || origin.username || origin.password)
            throw new OperationsError(400, 'invalid_origin', 'Use um endereço HTTPS sem credenciais.');
          tracking = trackingSchema.parse({
            id: trackingSiteId,
            name: site.name.slice(0, 120),
            origin: origin.origin,
            enabled: true,
            productIds: [site.productId],
            dailyLimit: 10000,
          });
        }
      }
      const reset =
        kind === 'publication' &&
        (!before || before.accountId !== record(item).accountId || before.remoteId !== record(item).remoteId);
      const resetAccount =
        kind === 'account' &&
        (!before || ['platform', 'handle', 'credentialRef'].some((key) => before[key] !== record(item)[key]));
      const saved = {
        ...before,
        ...item,
        revision: item.revision + 1,
        updatedAt: now,
        updatedBy: uid,
        ...(kind === 'site' ? { trackingSiteId } : {}),
        ...(!before || reset || resetAccount
          ? { verification: 'awaiting_worker', lastError: '', observedAt: 0 }
          : {}),
        ...(kind === 'publication'
          ? { nextSyncAt: now, ...(reset ? { latestMetrics: null, failures: 0 } : {}) }
          : {}),
      };
      tx.set(ref, saved);
      if (kind === 'site') {
        if (tracking) {
          tx.set(orgRef(org).collection('growth_sites').doc(trackingSiteId), tracking);
          tx.set(db.collection('growthSiteDirectory').doc(trackingSiteId), { orgId: org });
        } else
          tx.set(orgRef(org).collection('growth_sites').doc(trackingSiteId), { enabled: false }, { merge: true });
      }
      tx.create(orgRef(org).collection('enterpriseAudit').doc(), {
        title: 'Distribuição · ' + item.name,
        actor: uid,
        at: now,
        status: item.archived ? 'arquivado' : 'salvo',
      });
      return saved;
    });
    if (kind === 'site') invalidateTrackingSite(digest(org + ':' + item.id));
    return result;
  }
  if (op === 'worker-distribution-claim') {
    const { workerId, platforms: supported } = parseInput(
      z.object({ workerId: identifier, platforms: z.array(z.enum(platforms)).min(1).max(40) }).strict(),
      body,
    );
    return db.runTransaction(async (tx) => {
      const due = await tx.get(
        store(org, 'publication').where('nextSyncAt', '<=', now).orderBy('nextSyncAt').limit(30),
      );
      for (const doc of due.docs) {
        const pub = doc.data();
        if (pub.archived || !pub.remoteId || pub.leaseUntil > now) continue;
        const account = (await tx.get(store(org, 'account').doc(pub.accountId))).data();
        if (
          !account ||
          account.archived ||
          !account.enabled ||
          !account.credentialRef ||
          !supported.includes(account.platform)
        )
          continue;
        const token = randomBytes(32).toString('hex');
        tx.update(doc.ref, {
          leaseHash: digest(token),
          leaseUntil: now + 300000,
          workerId,
          accountRevision: account.revision,
        });
        return { publication: pub, account, leaseToken: token, leaseUntil: now + 300000 };
      }
      return null;
    });
  }
  if (op === 'worker-distribution-metrics') {
    const metrics = parseInput(metricsSchema, body);
    if (metrics.observedAt > now + 60000 || metrics.observedAt < now - 86400000)
      throw new OperationsError(400, 'stale_metrics', 'Envie uma leitura recente do provedor.');
    const ref = store(org, 'publication').doc(metrics.id);
    return db.runTransaction(async (tx) => {
      const current = (await tx.get(ref)).data();
      if (!current) throw new OperationsError(404, 'not_found', 'Publicação não encontrada.');
      const account = (await tx.get(store(org, 'account').doc(current.accountId))).data();
      if (
        !account?.enabled ||
        account.archived ||
        current.archived ||
        current.accountRevision !== account.revision
      )
        throw new OperationsError(409, 'disabled', 'A conta ou publicação foi desativada.');
      const fingerprint = digest(JSON.stringify(metrics));
      if (current.lastReceipt === fingerprint) return { accepted: true, duplicate: true };
      if (
        current.remoteId !== metrics.remoteId ||
        !matchesSecret(metrics.leaseToken, String(current.leaseHash || '')) ||
        current.leaseUntil < now
      )
        throw new OperationsError(409, 'lease_expired', 'Reserva inválida ou expirada.');
      if (metrics.observedAt <= Number(current.observedAt || 0))
        throw new OperationsError(409, 'stale_metrics', 'Uma leitura mais recente já foi recebida.');
      const failures = metrics.status === 'failed' ? Number(current.failures || 0) + 1 : 0;
      tx.update(ref, {
        leaseHash: '',
        leaseUntil: 0,
        lastReceipt: fingerprint,
        failures,
        nextSyncAt: nextPoll(current.publishedAt, now, failures),
        ...(metrics.status === 'ok'
          ? {
              observedAt: metrics.observedAt,
              latestMetrics: metrics.metrics,
              verification: 'verified',
              lastError: '',
            }
          : { lastError: metrics.error || 'Falha informada pelo coletor' }),
      });
      if (metrics.status === 'ok') {
        tx.set(
          orgRef(org)
            .collection('distributionMetrics')
            .doc(digest(metrics.id + ':' + metrics.observedAt)),
          {
            publicationId: metrics.id,
            accountId: current.accountId,
            contentId: current.contentId,
            observedAt: metrics.observedAt,
            metrics: metrics.metrics,
          },
        );
        tx.update(store(org, 'account').doc(current.accountId), {
          verification: 'verified',
          observedAt: metrics.observedAt,
        });
      }
      return { accepted: true, duplicate: false };
    });
  }
  if (op === 'worker-distribution-site') {
    const receipt = parseInput(
      z
        .object({
          id: identifier,
          url: z.string().url(),
          observedAt: z.number().int().positive(),
          status: z.enum(['verified', 'failed']),
          error: z.string().max(300).default(''),
        })
        .strict(),
      body,
    );
    if (Math.abs(now - receipt.observedAt) > 300000)
      throw new OperationsError(400, 'stale_receipt', 'Verificação expirada.');
    const ref = store(org, 'site').doc(receipt.id);
    return db.runTransaction(async (tx) => {
      const site = (await tx.get(ref)).data();
      if (!site || site.url !== receipt.url)
        throw new OperationsError(409, 'site_changed', 'O endereço do site mudou.');
      tx.update(ref, {
        verification: receipt.status === 'verified' ? 'verified' : 'awaiting_worker',
        observedAt: receipt.observedAt,
        lastError: receipt.error,
      });
      return { accepted: true };
    });
  }
  throw new OperationsError(400, 'invalid_action', 'Operação de distribuição inválida.');
}
