import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import pg from 'pg';
import { postgresStore } from './postgres.mjs';

const pool = new pg.Pool({ user:'hub_worker', host:'db', database:'hub', password:readFileSync('/run/secrets/worker','utf8').trim() });
try {
  const org = randomUUID();
  const a = postgresStore(pool, org), b = postgresStore(pool, randomUUID());
  const job = await a.enqueue('report','brief',{ owner:1 });
  assert.deepEqual(await a.enqueue('report','brief',{ owner:1 }), job);
  assert.equal(await a.enqueue('report','brief',{ owner:2 }), null);
  assert.equal(await b.claim(),null);
  const leases = (await Promise.all([a.claim(),a.claim()])).filter(Boolean);
  assert.equal(leases.length,1);
  const lease = leases[0];
  assert.equal((await pool.query('SELECT * FROM hub_jobs')).rowCount,0);
  await assert.rejects(pool.query('SELECT * FROM hub_documents'),{code:'42501'});
  assert.equal(await b.finish(job.job_id,lease.lease_id,'done'),null);
  assert.equal(await a.finish(job.job_id,randomUUID(),'done'),null);
  assert.ok(await a.renew(job.job_id,lease.lease_id));
  assert.equal((await a.finish(job.job_id,lease.lease_id,'done')).state,'done');
  assert.equal(await a.claim(),null);
  const second = await a.enqueue('report','brief-2',{owner:2});
  const secondLease = await a.claim();
  assert.equal((await a.finish(second.job_id,secondLease.lease_id,'retry')).state,'waiting');
  assert.equal(await a.claim(),null);
  assert.equal((await a.cancel(second.job_id)).state,'cancelled');
  await a.cache('page', { count:42 }, 1);
  assert.equal(await b.cached('page'),null);
  assert.deepEqual((await a.cached('page')).value,{ count:42 });
  await new Promise(resolve=>setTimeout(resolve,1100));
  assert.equal(await a.cached('page'),null);
  console.log('OK: isolamento, permissões, concorrência, deduplicação, confirmação, retentativa, cancelamento e expiração');
} finally { await pool.end(); }
