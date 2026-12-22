import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { bridge, parseChat } from './bridge.mjs';

const env = { HUB_URL: 'https://hub.example.org', HUB_ORG_ID: 'team-1' };
const token = ['hubv1', randomBytes(16).toString('hex'), randomBytes(32).toString('base64url')].join('.');
const model = 'gpt-4.1-mini';
const body = { model, messages: [{ role: 'user', content: 'Olá!' }] };
const result = { model, text: 'Olá de volta!', usage: { input: 10, output: 5 }, stop: 'stop' };
const bearer = { authorization: 'Bearer ' + token };
const api = { 'x-api-key': token };
const post = (input = body, headers = bearer) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', ...headers },
  body: JSON.stringify(input),
});
async function start(t, reply = () => Response.json({ result })) {
  const calls = [];
  const server = bridge(env, (url, options) => {
    calls.push({ url, options });
    return reply();
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  return {
    calls,
    call: (route, options) => fetch('http://127.0.0.1:' + server.address().port + route, options),
  };
}
test('rejects unsafe hub destinations and organization IDs', () => {
  for (const HUB_URL of [
    'http://hub.example.org',
    'https://user@hub.example.org',
    'https://hub.example.org/path',
  ])
    assert.throws(() => bridge({ ...env, HUB_URL }));
  assert.throws(() => bridge({ ...env, HUB_ORG_ID: '../bad' }));
});
test('converts plain OpenAI completions using fixed org and one capability only', async (t) => {
  const { call, calls } = await start(t);
  const res = await call(
    '/v1/chat/completions',
    post({ ...body, orgId: 'wrong', url: 'https://elsewhere.example', capability: 'repos' }),
  );
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  const data = await res.json();
  assert.equal(data.choices[0].message.content, result.text);
  assert.equal(data.usage.total_tokens, 15);
  assert.equal(calls.length, 1);
  const { url, options } = calls[0];
  assert.equal(url, env.HUB_URL + '/api/system_handler?action=operations&op=secret-use');
  assert.equal(options.headers.Authorization, bearer.authorization);
  assert.equal(options.redirect, 'error');
  assert.deepEqual(JSON.parse(options.body), {
    orgId: env.HUB_ORG_ID,
    capability: 'chat',
    input: { ...body, max_tokens: 512 },
  });
});
test('supports Anthropic text blocks and buffered SSE formats', async (t) => {
  const { call, calls } = await start(t);
  const data = {
    ...body,
    system: [{ type: 'text', text: 'Resumo' }],
    messages: [{ role: 'user', content: [{ type: 'text', text: 'Oi' }] }],
  };
  const message = await call('/v1/messages', post(data, api));
  assert.equal((await message.json()).content[0].text, result.text);
  assert.equal(JSON.parse(calls[0].options.body).input.messages[0].content, 'Resumo');
  for (const [route, expected] of [
    ['/v1/messages?beta=true', 'event: message_stop'],
    ['/v1/chat/completions', 'data: [DONE]'],
  ]) {
    const res = await call(route, post({ ...body, stream: true }, api));
    assert.match(res.headers.get('content-type'), /^text\/event-stream/);
    const bytes = await res.text();
    assert.ok(bytes.includes(result.text) && bytes.includes(expected));
  }
});
test('health is local and model listing is authorized', async (t) => {
  const { call, calls } = await start(t, () => Response.json({ result: { models: [model] } }));
  assert.deepEqual(await (await call('/health')).json(), { ok: true });
  assert.equal(calls.length, 0);
  const response = await call('/v1/models', { headers: bearer });
  assert.equal((await response.json()).data[0].id, model);
  assert.equal(JSON.parse(calls[0].options.body).capability, 'models');
});
test('rejects browser origins, leaked tokens, unsupported requests and overrides before network', async (t) => {
  const { call, calls } = await start(t);
  for (const [opts, status] of [
    [post(body, {}), 401],
    [post(body, { ...api, ...bearer }), 401],
    [post(body, { ...api, origin: 'https://example.org' }), 404],
    [post({ ...body, tools: [{}] }), 400],
    [post({ ...body, messages: [{ role: 'user', content: token }] }), 400],
    [post({ ...body, padding: 'a'.repeat(65536) }), 413],
  ]) {
    assert.equal((await call('/v1/chat/completions', opts)).status, status);
  }
  assert.equal(calls.length, 0);
  assert.throws(() => parseChat({ ...body, max_tokens: 2049 }, false));
  assert.throws(() =>
    parseChat({ ...body, messages: [{ role: 'user', content: [{ type: 'image' }] }] }, false),
  );
});
test('sanitizes upstream failures and detects a reflected token', async (t) => {
  const queue = [
    new Response(token, { status: 403 }),
    Response.json({ result: { ...result, text: token } }),
    new Response('invalid ' + token),
  ];
  const { call } = await start(t, () => queue.shift());
  for (const status of [403, 502, 502]) {
    const response = await call('/v1/chat/completions', post());
    assert.equal(response.status, status);
    assert.ok(!(await response.text()).includes(token));
  }
});
