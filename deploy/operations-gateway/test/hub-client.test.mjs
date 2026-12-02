import test from 'node:test';
import assert from 'node:assert/strict';
import { createHubClient, HubError } from '../hub-client.mjs';

const config = { hubUrl: 'https://hub.example', orgId: 'org_1', token: `hubrt_${'a'.repeat(64)}` };

test('Hub client authenticates machine calls and adds the organization scope', async () => {
  let observed;
  const hub = createHubClient(config, async (url, options) => {
    observed = { url: new URL(url), options };
    return Response.json({ received: true });
  });
  assert.deepEqual(await hub('heartbeat', { workerId: 'vps-1' }), { received: true });
  assert.equal(observed.url.pathname, '/api/system_handler');
  assert.equal(observed.url.searchParams.get('action'), 'operations');
  assert.equal(observed.url.searchParams.get('op'), 'heartbeat');
  assert.equal(observed.options.method, 'POST');
  assert.equal(observed.options.redirect, 'error');
  assert.equal(observed.options.headers.Authorization, `Bearer ${config.token}`);
  assert.deepEqual(JSON.parse(observed.options.body), { workerId: 'vps-1', orgId: 'org_1' });
});

test('Hub client maps rejected responses without exposing provider details', async () => {
  const hub = createHubClient(config, async () => new Response('secret provider payload', { status: 403 }));
  await assert.rejects(hub('claim'), error => error instanceof HubError && error.status === 403 && error.message === 'HUB_AUTH_REJECTED' && !error.message.includes('secret'));
});

test('Hub client rejects oversized and invalid JSON responses', async () => {
  const oversized = createHubClient(config, async () => new Response('x'.repeat(2_000_001)));
  await assert.rejects(oversized('overview'), error => error instanceof HubError && error.code === 'HUB_RESPONSE_TOO_LARGE');
  const invalid = createHubClient(config, async () => new Response('<html/>'));
  await assert.rejects(invalid('overview'), error => error instanceof HubError && error.code === 'HUB_RESPONSE_INVALID');
});
