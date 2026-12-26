import test from 'node:test';
import assert from 'node:assert/strict';
import { runApproved48 } from './operations48.mjs';
test('recovery requires approval, current version and consent', async () => {
  const job = {
    org: 'o',
    product: 'p',
    brand: 'b',
    record: { area: 'recovery', id: 'a', version: 1, stage: 'Revisado', kind: 'Pix pendente' },
    authorize: () => true,
    isCurrent: () => true,
    consent: () => false,
  };
  assert.equal(await runApproved48(job), 'disconnected');
  job.adapters = { recovery: (r) => r.idempotencyKey };
  assert.equal(await runApproved48(job), 'blocked');
  job.consent = () => true;
  assert.match(await runApproved48(job), /^[a-f0-9]{64}$/);
  job.record.kind = 'Não contatar';
  assert.equal(await runApproved48(job), 'blocked');
});
