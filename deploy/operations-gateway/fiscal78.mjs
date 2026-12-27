// Internal read-only provider boundary. No public endpoint, uploads or submissions.
export const services78 = [
  'openFinance',
  'integraContador',
  'nfe',
  'nfse',
  'sped',
  'esocial',
  'reinf',
  'dctfweb',
];
export async function fiscalRead78({ scope, service, operation, reference, providers, authorize, audit }) {
  if (
    !services78.includes(service) ||
    !['status', 'receipt', 'validate'].includes(operation) ||
    !scope?.org ||
    !scope?.company ||
    !scope?.uid
  )
    return { state: 'blocked' };
  const provider = providers?.[service];
  if (!provider?.enabled || provider.approved !== true || typeof provider[operation] !== 'function')
    return { state: 'disabled' };
  const context = { org: scope.org, company: scope.company, uid: scope.uid, operation, service, reference };
  if ((await authorize(context)) !== true) return { state: 'blocked' };
  await audit(context, 'requested');
  try {
    const result = await provider[operation](context);
    await audit(context, 'completed');
    return { state: 'completed', result };
  } catch {
    await audit(context, 'failed');
    throw Error('Fiscal connector unavailable');
  }
}
