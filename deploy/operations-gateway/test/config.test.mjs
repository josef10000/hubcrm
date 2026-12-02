import test from 'node:test';
import assert from 'node:assert/strict';
import { readConfig, redactSecrets, safeId } from '../config.mjs';

const valid = {
  HUB_URL: 'https://hub.example', HUB_ORG_ID: 'org_1', HUB_GATEWAY_TOKEN: `hubrt_${'a'.repeat(64)}`,
};

test('gateway accepts HTTPS configuration and clamps polling intervals', () => {
  const config = readConfig({ ...valid, HUB_POLL_MS: '1' });
  assert.equal(config.hubUrl, 'https://hub.example');
  assert.equal(config.orgId, 'org_1');
  assert.equal(config.pollMs, 15_000);
  assert.equal(config.stt.key, '');
});

test('gateway rejects insecure remote URLs and malformed pairing credentials', () => {
  assert.throws(() => readConfig({ ...valid, HUB_URL: 'http://hub.example' }), /HTTPS origin/);
  assert.throws(() => readConfig({ ...valid, HUB_GATEWAY_TOKEN: 'token' }), /pairing token/);
  assert.throws(() => readConfig({ ...valid, HUB_ORG_ID: '../other' }), /HUB_ORG_ID/);
  assert.doesNotThrow(() => readConfig({ ...valid, HUB_URL: 'http://127.0.0.1', HUB_ALLOW_INSECURE_LOOPBACK: 'true' }));
});

test('safe identifiers and log redaction reject unsafe material', () => {
  assert.equal(safeId('agent_01'), true);
  assert.equal(safeId('../agent'), false);
  assert.equal(redactSecrets('token=secret123', { provider: 'secret123' }, 'gateway-token'), 'token=[credential redacted]');
});
