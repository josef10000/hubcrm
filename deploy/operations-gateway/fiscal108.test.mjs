import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { dispatch108 } from './fiscal108.mjs';
test('reconsulta após perda de resposta e impede reenvio e uso sem autorização', async () => {
  const payload = { test: true };
  const job = {
    org: 'demo',
    owner: 'tester',
    company: '04252011000110',
    period: '2026',
    reference: 'original',
    form: 'DASN-SIMEI',
    revision: 1,
    digest: createHash('sha256').update(JSON.stringify(payload)).digest('hex'),
    environment: 'sandbox',
  };
  let attempts = 0,
    stored;
  const provider = {
    enabled: true,
    environment: 'sandbox',
    validate: () => true,
    send() {
      attempts++;
      throw Error('timeout');
    },
    status: ({ id }) => ({ id, state: 'accepted', receipt: 'test' }),
  };
  const ports = {
    providers: { sandbox: { 'DASN-SIMEI': provider } },
    store: {
      read: () => stored,
      claim() {
        if (stored) return false;
        stored = { state: 'pending' };
        return true;
      },
      accept: (_, value) => (stored = value),
    },
    snapshot: () => payload,
    ownerApproved: () => true,
  };
  assert.equal((await dispatch108(job, { ...ports, ownerApproved: () => false })).state, 'blocked');
  assert.equal((await dispatch108({ ...job, environment: 'production' }, ports)).state, 'blocked');
  assert.equal((await dispatch108({ ...job, digest: 'wrong' }, ports)).state, 'invalid');
  assert.equal((await dispatch108(job, ports)).state, 'reconcile');
  assert.equal((await dispatch108(job, ports)).state, 'accepted');
  assert.equal((await dispatch108(job, ports)).state, 'accepted');
  assert.equal(attempts, 1);
});
