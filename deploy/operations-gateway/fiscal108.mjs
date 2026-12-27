// Private worker. No HTTP route. All dependencies injected by a trusted deployment.
import { createHash } from 'node:crypto';
export const routes108 = Object.freeze({
  'DASN-SIMEI': 'TRANSDECLARACAO151',
  'PGDAS-D': 'PGDAS-D',
  DEFIS: 'DEFIS',
  'NF-e': 'NF-e',
  'NFC-e': 'NFC-e',
  'NFS-e': 'NFS-e',
  PGMEI: 'PGMEI',
});
export async function dispatch108(job, ports) {
  const { org, company, period, revision, form, environment, owner, reference, digest } = job;
  const scope = { org, company, period, revision, form, environment, owner, reference, digest };
  const provider = ports.providers?.[environment]?.[form];
  if (
    !Object.hasOwn(routes108, form) ||
    !['sandbox', 'production'].includes(environment) ||
    ![org, company, period, owner, reference, digest].every((x) => typeof x === 'string' && x.trim()) ||
    !Number.isSafeInteger(revision) ||
    revision < 1 ||
    provider?.enabled !== true ||
    provider.environment !== environment
  )
    return { state: 'blocked' };
  if (
    environment === 'production' &&
    (form === 'DASN-SIMEI' || provider.homologated !== true || provider.contracted !== true)
  )
    return { state: 'blocked' };
  if ((await ports.ownerApproved(scope)) !== true) return { state: 'blocked' };
  // Stable per approved revision, regardless of worker, retries or changing owner.
  const id = createHash('sha256')
    .update(JSON.stringify([environment, org, company, period, form, reference, revision]))
    .digest('hex');
  const previous = await ports.store.read(id);
  if (previous?.state === 'accepted') return previous;
  const payload = await ports.snapshot(scope);
  if (
    createHash('sha256').update(JSON.stringify(payload)).digest('hex') !== digest ||
    (await provider.validate(payload, scope)) !== true
  )
    return { state: 'invalid' };
  const first = await ports.store.claim(id, scope);
  let reply;
  try {
    reply = first ? await provider.send(payload, { id, scope }) : await provider.status({ id, scope });
  } catch {
    return { state: 'reconcile', id };
  }
  if (reply?.state !== 'accepted' || !reply.receipt || reply.id !== id) return { state: 'reconcile', id };
  return ports.store.accept(id, { state: 'accepted', id, receipt: reply.receipt });
}
