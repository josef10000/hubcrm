import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fiscalRead78 } from './fiscal78.mjs';
import { receiveFiscal78 } from '../data-service/fiscal78.mjs';
test('default deny, disallow submission and require authorization', async () => {
  const a = { service: 'nfe', operation: 'receipt', scope: { uid: 'a', org: 'b', company: 'c' } };
  assert.equal((await fiscalRead78(a)).state, 'disabled');
  assert.equal((await fiscalRead78({ ...a, operation: 'submit' })).state, 'blocked');
  const audit = [];
  const req = {
    ...a,
    providers: { nfe: { enabled: true, approved: true, receipt: () => 42 } },
    audit: (_, s) => audit.push(s),
  };
  assert.equal((await fiscalRead78({ ...req, authorize: () => false })).state, 'blocked');
  assert.equal((await fiscalRead78({ ...req, authorize: () => true })).result, 42);
  assert.deepEqual(audit, ['requested', 'completed']);
  await assert.rejects(
    receiveFiscal78(null, { authorized: true, company: 'A', org: 'b' }, { company: 'B' }),
    /Invalid/,
  );
});
