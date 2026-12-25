import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import pg from 'pg';
import { postgresStore } from './postgres.mjs';
import { verify } from './token.mjs';
import { validEvent } from './eventCatalog.ts';

const kind = 'event.v1';
export function eventReceiver(pool, org, secret) {
  if (!secret || secret.length < 32) throw Error('Event signing key missing');
  const store = postgresStore(pool, org);
  let limit = 0,
    minute = 0,
    working = false;
  async function status(retry) {
    return store.scoped(async (c) => {
      if (retry)
        await c.query(
          `UPDATE hub_jobs SET attempts=0,state='waiting',available_at=now(),updated_at=now()
 WHERE org_id=$1 AND kind=$2 AND state='failed' AND received_at>=now()-interval '90 days'`,
          [org, kind],
        );
      const { rows } = await c.query(
        `SELECT state,payload->>'type' as type,count(*)::int as n,max(received_at) as last
 FROM hub_jobs WHERE org_id=$1 AND kind=$2 AND received_at>=now()-interval '90 days' GROUP BY 1,2`,
        [org, kind],
      );
      const summary = { state: 'ready', waiting: 0, failed: 0, done: 0, last: null, groups: [] };
      for (const row of rows) {
        if (row.state === 'cancelled') continue;
        summary[row.state === 'leased' ? 'waiting' : row.state] += row.n;
        if (!summary.last || row.last > summary.last) summary.last = row.last;
        if (row.state === 'done') summary.groups.push({ type: row.type, count: row.n });
      }
      return summary;
    });
  }
  async function drain() {
    if (working) return;
    working = true;
    try {
      for (let i = 0; i < 100; i++) {
        const job = await store.claim(kind);
        if (!job) return;
        // Materialize visibility by state, never increment a second revenue counter.
        const ok = validEvent(job.payload);
        await store.finish(job.job_id, job.lease_id, ok ? 'done' : 'failed');
      }
    } finally {
      working = false;
    }
  }
  const expire = () =>
    store.scoped((c) =>
      c.query("DELETE FROM hub_jobs WHERE org_id=$1 AND kind=$2 AND received_at<now()-interval '90 days'", [
        org,
        kind,
      ]),
    );
  const server = createServer(async (req, res) => {
    const reply = (code, value) => {
      res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      res.end(JSON.stringify(value));
    };
    if (req.method !== 'POST') return reply(405, { error: 'method' });
    try {
      if (verify(/^Bearer (.+)$/.exec(req.headers.authorization || '')?.[1], secret) !== org) throw Error();
    } catch {
      return reply(401, { error: 'authorization' });
    }
    const bucket = Math.floor(Date.now() / 60000);
    if (bucket !== minute) {
      minute = bucket;
      limit = 0;
    }
    if (++limit > 3000) return reply(429, { error: 'rate' });
    try {
      const body = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 4096) return reply(413, { error: 'size' });
        body.push(chunk);
      }
      if (req.url === '/events/v1/status' || req.url === '/events/v1/retry')
        return reply(200, await status(req.url.endsWith('/retry')));
      if (req.url !== '/events/v1/push') return reply(404, { error: 'route' });
      const event = JSON.parse(Buffer.concat(body).toString());
      if (!validEvent(event)) return reply(422, { error: 'schema' });
      const job = await store.enqueue(kind, 'event:' + event.source + ':' + event.eventId, event);
      if (!job) return reply(409, { error: 'conflict' });
      return reply(202, { accepted: true, id: job.job_id });
    } catch (e) {
      return reply(e instanceof SyntaxError ? 400 : 503, { error: 'unavailable' });
    }
  });
  return { server, drain, expire };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const key = (name) => readFileSync('/run/secrets/' + name, 'utf8').trim();
  const pool = new pg.Pool({
    host: 'db',
    user: 'hub_worker',
    database: 'hub',
    password: key('worker'),
    max: 5,
  });
  const { server, drain, expire } = eventReceiver(pool, process.env.HUB_EVENTS_ORG, key('events'));
  const run = (fn) => fn().catch(() => console.warn('event_worker_unavailable'));
  setInterval(() => run(drain), 1500);
  setInterval(() => run(expire), 3600000);
  run(expire);
  server.listen(8093, '0.0.0.0');
}
