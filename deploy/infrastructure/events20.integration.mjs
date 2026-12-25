import assert from 'node:assert/strict';
import { randomUUID, randomBytes } from 'node:crypto';
import pg from 'pg';
import { sign } from './token.mjs';
import { eventReceiver } from './events20.mjs';
import { postgresStore } from './postgres.mjs';

const pool = new pg.Pool({ host: 'db', user: 'hub_worker', database: 'hub' });
const org = randomUUID(),
  secret = randomBytes(32).toString('hex');
const { server, drain, expire } = eventReceiver(pool, org, secret);
const store = postgresStore(pool, org);
await new Promise((r) => server.listen(0, '127.0.0.1', r));
async function request(path, event = {}, scope = org) {
  const res = await fetch('http://127.0.0.1:' + server.address().port + '/events/v1/' + path, {
    method: 'POST',
    headers: { authorization: 'Bearer ' + sign(scope, secret) },
    body: JSON.stringify(event),
  });
  return { status: res.status, ...(await res.json()) };
}
try {
  const page = {
    version: 1,
    source: 'journey',
    type: 'page_view',
    eventId: '1'.repeat(64),
    correlationId: 'a'.repeat(64),
    occurredAt: Date.now(),
    retention: '90d',
  };
  const payment = {
    ...page,
    eventId: '2'.repeat(64),
    source: 'asaas',
    type: 'payment_confirmed',
    amountCents: 2000,
    currency: 'BRL',
  };
  assert.equal((await request('push', page, 'other')).status, 401);
  assert.equal((await request('push', { ...page, cookie: 'not allowed' })).status, 422);
  assert.equal((await request('push', { ...page, type: 'payment_confirmed' })).status, 422);
  assert.equal((await request('push', page)).status, 202);
  const a = await Promise.all(Array.from({ length: 6 }, () => request('push', payment)));
  assert.ok(a.every((r) => r.status === 202 && r.id === a[0].id));
  assert.equal((await request('push', { ...payment, amountCents: 2500 })).status, 409);
  assert.equal(await store.claim(), null);
  assert.equal(await postgresStore(pool, 'other').claim('event.v1'), null);
  const job = await store.claim('event.v1');
  await store.finish(job.job_id, job.lease_id, 'failed');
  await drain();
  assert.equal((await request('status')).failed, 1);
  assert.equal((await request('retry')).waiting, 1);
  await drain();
  const stats = await request('status');
  assert.equal(stats.done, 2);
  assert.equal(stats.failed, 0);
  assert.equal(stats.groups.find((g) => g.type === 'payment_confirmed').count, 1);
  await store.scoped((c) =>
    c.query("UPDATE hub_jobs SET received_at=now()-interval '91 days' WHERE org_id=$1 AND job_id=$2", [
      org,
      job.job_id,
    ]),
  );
  await expire();
  assert.equal((await request('status')).done, 1);
  assert.equal(
    (await store.scoped((c) => c.query('SELECT COUNT(*) FROM hub_jobs WHERE org_id=$1', [org]))).rows[0].count,
    '1',
  );
  console.log('PASS event gateway, deduplication, isolation, quarantine, replay, retention');
} finally {
  server.close();
  await pool.end();
}
