import test from 'node:test';
import assert from 'node:assert/strict';
import { preflight, pairing } from '../setup15.mjs';
const input = {
  HUB_URL: 'https://hub.local',
  HUB_ORG_ID: 'fixture',
  HUB_GATEWAY_TOKEN: 'hubrt_' + 'a'.repeat(64),
  HUB_DATA_DIR: '/data',
};
test('staging requires isolation and private credentials', () => {
  assert.equal(preflight(input).orgId, 'fixture');
  for (const mutation of [
    { HUB_MEMORY_ENABLED: 'true' },
    { HUB_URL: 'http://hub.local' },
    { HUB_MEMORY_WRITE_TOKEN: 'leak' },
    { HUB_ENABLE_CODING_TOOLS: 'true' },
  ])
    assert.throws(() => preflight({ ...input, ...mutation }));
});
test('pairing exposes only counts and rejects active and incompatible runtimes', async () => {
  const mock = {
    agents: [{}],
    credentials: { secret: 'private' },
    policy: { paused: true },
    contractVersion: '1',
  };
  assert.deepEqual(await pairing({}, async () => mock), { contract: '1', paused: true, agents: 1 });
  await assert.rejects(pairing({}, async () => ({ ...mock, policy: { paused: false } })));
  await assert.rejects(pairing({}, async () => ({ ...mock, contractVersion: '2' })));
});
