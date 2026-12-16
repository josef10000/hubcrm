import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseUpdate, createTelegramReceiver } from '../telegram.mjs';

const message = {
  date: Math.floor(Date.now() / 1000),
  message_id: 17,
  text: '/davinci Criar plano',
  from: { id: 5, is_bot: false },
  chat: { id: 5, type: 'private' },
};
const route = {
  id: 'telegram',
  enabled: true,
  status: 'configured',
  telegramUsers: ['5'],
  autoReply: true,
  agentId: 'davinci',
};
const runtime = {
  connections: [route],
  credentials: { telegram: '123456:' + 'A'.repeat(30) },
  policy: { paused: false },
};
test('only private messages from listed people can submit tasks', () => {
  const parse = (props) => parseUpdate({ message: { ...message, ...props } }, ['5']);
  assert.deepEqual(parse({}), { messageId: '17', sender: '5', text: 'Criar plano' });
  for (const change of [
    { from: { id: 6, is_bot: false } },
    { from: { id: 5, is_bot: true } },
    { chat: { type: 'group', id: 5 } },
    { chat: { type: 'private', id: 6 } },
    { date: 1 },
    { via_bot: {} },
    { forward_origin: {} },
    { text: '/aprovar 123' },
  ])
    assert.equal(parse(change), null);
  assert.equal(parseUpdate({ callback_query: { message } }, ['5']), null);
  assert.deepEqual(parse({ text: '/resultado 8' }), { messageId: '8', sender: '5' });
});
test('rejects unconfigured, paused or non-opted-in bots and consumes updates only once', async (t) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'test-hub-bot-'));
  t.after(() => rm(dataDir, { recursive: true, force: true }));
  const calls = [],
    sent = [];
  const config = {
    dataDir,
    enableTelegram: false,
    telegramVoice: true,
    stt: { key: 'secret', baseUrl: 'https://example.com', model: 'whisper' },
  };
  const request = async (url, options) => {
    const body = JSON.parse(options.body);
    calls.push([url.split('/').pop(), body]);
    const result = url.endsWith('getUpdates')
      ? [
          { update_id: 101, message },
          {
            update_id: 102,
            message: { ...message, message_id: 19, text: undefined, voice: { file_id: 'voice_id', duration: 4 } },
          },
        ]
      : url.endsWith('getFile')
        ? { file_size: 13, file_path: 'voice/a.oga' }
        : {};
    return { ok: true, json: async () => ({ ok: true, result }) };
  };
  const poll = createTelegramReceiver(
    config,
    async (op, payload) => {
      sent.push([op, payload]);
      return { accepted: true, reply: 'Recebido' };
    },
    { fetch: request, downloadAudio: async () => Buffer.from('data'), transcribeAudio: async () => 'Voz' },
  );
  await poll(runtime);
  config.enableTelegram = true;
  assert.equal((await poll({ ...runtime, policy: { paused: true } })).status, 'unavailable');
  await poll({ ...runtime, connections: [{ ...route, status: 'awaiting_server' }] });
  assert.equal(calls.length, 0);
  await poll(runtime);
  assert.equal((await poll(runtime)).status, 'ready');
  assert.equal(sent.length, 2);
  assert.deepEqual(sent[0], [
    'telegram-incoming',
    { botId: '123456', messageId: '17', sender: '5', text: 'Criar plano' },
  ]);
  assert.equal(sent[1][1].text, 'Voz');
  assert.equal(calls.at(-1)[1].offset, 103);
  assert.equal(calls.filter(([k]) => k === 'sendMessage').length, 2);
});
