// Server-only. Nothing is dispatched without an installed adapter and explicit approval.
import { createHash } from 'node:crypto';
const key = (...parts) => createHash('sha256').update(JSON.stringify(parts)).digest('hex');
export async function checkLicense48(db, org, product, client, now = new Date()) {
  for (const id of [org, product, client])
    if (!/^[A-Za-z0-9_-]{1,180}$/.test(id)) throw Error('Invalid scope');
  const suffix = createHash('sha256').update(client).digest('hex');
  const snap = await db
    .doc('organizations/' + org + '/offers/' + product + '/operations48/license_' + suffix)
    .get();
  const record = snap.data();
  return (
    !!record &&
    record.area === 'license' &&
    record.stage === 'Revisado' &&
    record.values[0] === client &&
    ['Teste', 'Mensal', 'Anual', 'Carência'].includes(record.kind) &&
    record.values[3] >= now.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })
  );
}
export async function runApproved48({
  org,
  product,
  brand,
  record,
  adapters,
  authorize,
  isCurrent,
  consent,
}) {
  if (!org || !product || !brand || !record?.id || !record.version || record.stage !== 'Revisado')
    return 'blocked';
  if (!['recovery', 'content', 'procedure', 'license', 'tax'].includes(record.area)) return 'blocked';
  const handler = adapters?.[record.area];
  if (typeof handler !== 'function') return 'disconnected';
  const scope = { org, product, brand, id: record.id, version: record.version, area: record.area };
  if ((await authorize(scope)) !== true || (await isCurrent(scope, record)) !== true) return 'blocked';
  if (
    record.area === 'recovery' &&
    (['Não contatar', 'Recuperado'].includes(record.kind) || (await consent(scope, record)) !== true)
  )
    return 'blocked';
  return handler({ scope, record, idempotencyKey: key(org, product, brand, record.id, record.version) });
}
