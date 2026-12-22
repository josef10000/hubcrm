import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { seats, breaker, readLimits } from '../controls17.mjs';
import { envelopes } from '../telemetry17.mjs';
import { createHubClient } from '../hub-client.mjs';

test('limits are scoped and invalid policy never silently disables enforcement', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'hub17-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const path = join(dir, 'limits');
  const row = { agentId: 'a', minutes: 3, tools: 0, parallel: 1 };
  const store = (limits) => writeFile(path, JSON.stringify({ version: 1, orgId: 'o', limits }));
  await store([row]);
  assert.equal(readLimits(path, 'o').get('a').tools, 0);
  assert.throws(() => readLimits(path, 'other'), /SCOPE/);
  await store([row, row]);
  assert.throws(() => readLimits(path, 'o'), /INVALID/);
  await store([{ ...row, minutes: 61 }]);
  assert.throws(() => readLimits(path, 'o'), /INVALID/);
});
test('per-agent slots respect FIFO and cancellation without blocking another agent', async () => {
  const enter = seats();
  const c = new AbortController();
  const release = await enter('a', 1, c.signal);
  const interrupted = enter('a', 1, c.signal);
  let taken = false;
  const wait = enter('a', 1, new AbortController().signal).then((unlock) => {
    taken = true;
    unlock();
  });
  const other = await enter('b', 1, c.signal);
  assert.equal(taken, false);
  c.abort();
  await assert.rejects(interrupted);
  release();
  release();
  await wait;
  other();
  assert.equal(taken, true);
});
test('circuit isolates operations and allows a single half-open probe', () => {
  let time = 0;
  const b = breaker(() => time);
  for (let i = 0; i < 3; i++) {
    assert.ok(b.begin('a'));
    b.end('a', 503);
  }
  assert.equal(b.begin('a'), false);
  assert.equal(b.begin('b'), true);
  time += 15001;
  assert.equal(b.begin('a'), true);
  assert.equal(b.begin('a'), false);
  b.end('a', 200);
  assert.equal(b.begin('a'), true);
});
test('no hidden retries and no secrets in OTLP', async () => {
  let n = 0;
  const hub = createHubClient({ hubUrl: 'https://hub.example.org' }, async () => {
    n++;
    return new Response('x', { status: 500 });
  });
  for (let i = 0; i < 3; i++) await assert.rejects(hub('tool'), /REJECTED/);
  await assert.rejects(hub('tool'), /COOLING/);
  assert.equal(n, 3);
  const event = envelopes('private-name', 1000, 1050, 503);
  assert.ok(!JSON.stringify(event).includes('private-name'));
  assert.equal(
    event.logs.resourceLogs[0].scopeLogs[0].logRecords[0].traceId,
    event.traces.resourceSpans[0].scopeSpans[0].spans[0].traceId,
  );
});
