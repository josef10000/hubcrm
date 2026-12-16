import { readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { downloadAudio, transcribeAudio, MAX_AUDIO_BYTES } from './media.mjs';
import { redactSecrets, safeLog } from './config.mjs';

const validNumber = (n) => Number.isSafeInteger(n) && n > 0;

// Consume only new, direct, non-forwarded messages. Callback queries and edits
// cannot authorize or execute anything. Audio requires an explicit VPS opt-in.
export function parseUpdate(update, users, now = Date.now()) {
  const m = update?.message;
  if (
    m?.chat?.type !== 'private' ||
    m.from?.is_bot !== false ||
    !validNumber(m.from.id) ||
    m.chat.id !== m.from.id ||
    !users.includes(String(m.from.id)) ||
    !validNumber(m.message_id) ||
    !validNumber(m.date) ||
    now - m.date * 1000 > 600000 ||
    m.date * 1000 > now + 30000 ||
    m.forward_origin ||
    m.forward_date ||
    m.via_bot ||
    m.sender_chat ||
    m.business_connection_id
  )
    return null;
  const sender = String(m.from.id);
  const text = m.text?.trim();
  const result = /^\/resultado\s+([1-9]\d{0,15})$/.exec(text);
  if (result) return { sender, messageId: result[1] };
  const messageId = String(m.message_id);
  const command = /^\/davinci\s+([\s\S]{1,4096})$/i.exec(text);
  if (command) return { sender, messageId, text: command[1].trim() };
  if (
    m.voice &&
    /^[\w-]{1,500}$/.test(m.voice.file_id) &&
    validNumber(m.voice.duration) &&
    m.voice.duration <= 300 &&
    (m.voice.file_size ?? 0) <= MAX_AUDIO_BYTES
  ) {
    return { sender, messageId, voice: m.voice.file_id };
  }
  return null;
}

async function botApi(call, token, method, payload) {
  const response = await call(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(12000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error('TELEGRAM_REQUEST_FAILED');
  const body = await response.json();
  if (body.ok !== true) throw new Error('TELEGRAM_REJECTED');
  return body.result;
}

export function createTelegramReceiver(config, hub, deps = {}) {
  let busy = false;
  const request = deps.fetch || fetch;
  return async function poll(runtime) {
    if (busy) return;
    if (!config.enableTelegram || runtime.policy?.paused) return { status: 'unavailable', note: 'Receptor desligado ou operação pausada.' };
    const route = runtime.connections.find((c) => c.id === 'telegram');
    const token = runtime.credentials?.telegram;
    if (
      !route?.enabled ||
      route.status !== 'configured' ||
      !route.agentId ||
      !Array.isArray(route.telegramUsers) ||
      !route.telegramUsers.length ||
      !/^[1-9]\d{0,15}:[A-Za-z0-9_-]{20,100}$/.test(token)
    )
      return { status: 'unavailable', note: 'Autorize o bot, os usuários e o agente antes de iniciar.' };
    busy = true;
    try {
      const botId = token.split(':')[0];
      const path = join(config.dataDir, 'telegram-' + botId + '.offset');
      const offset = Number(
        await readFile(path, 'utf8').catch((e) => {
          if (e.code === 'ENOENT') return 0;
          throw e;
        }),
      );
      if (!Number.isSafeInteger(offset) || offset < 0) throw new Error('TELEGRAM_INVALID_OFFSET');
      const api = (method, payload) => botApi(request, token, method, payload);
      const updates = await api('getUpdates', { offset, limit: 4, timeout: 0, allowed_updates: ['message'] });
      for (const update of updates) {
        if (!Number.isSafeInteger(update.update_id) || update.update_id < offset) continue;
        const parsed = parseUpdate(update, route.telegramUsers);
        let reply;
        if (parsed && (parsed.text || route.autoReply || parsed.voice)) {
          const { voice, ...payload } = parsed;
          if (voice && config.telegramVoice && config.stt?.key && config.stt.model && config.stt.baseUrl) {
            try {
              const file = await api('getFile', { file_id: voice });
              if (file.file_size <= MAX_AUDIO_BYTES && /^voice\/[\w-]+\.(?:oga|ogg)$/i.test(file.file_path)) {
                const bytes = await (deps.downloadAudio || downloadAudio)(
                  `https://api.telegram.org/file/bot${token}/${file.file_path}`,
                  ['api.telegram.org'],
                );
                payload.text = await (deps.transcribeAudio || transcribeAudio)(
                  bytes,
                  'audio/ogg',
                  config.stt,
                  request,
                );
              }
            } catch {
              safeLog('telegram_voice_failed', { code: 'STT_REQUEST_FAILED' });
            }
          }
          if (!voice || payload.text) {
            try {
              const result = await hub('telegram-incoming', { botId, ...payload });
              if (result.accepted && result.reply && route.autoReply) reply = result.reply;
            } catch (error) {
              if (!voice && ![400, 409, 422].includes(error.status)) throw error;
              safeLog('telegram_input_rejected', { status: error.status });
            }
          }
        }
        // Store the offset before sending. Ambiguous deliveries never auto-retry.
        await writeFile(path + '.tmp', String(update.update_id + 1), { mode: 0o600 });
        await rename(path + '.tmp', path);
        if (reply) {
          const text = redactSecrets(reply, { ...runtime.credentials, stt: config.stt?.key }, config.token);
          await api('sendMessage', {
            chat_id: parsed.sender,
            text,
            protect_content: true,
            link_preview_options: { is_disabled: true },
          });
        }
      }
      return { status: 'ready', note: 'Consulta à fila do bot concluída.' };
    } catch {
      safeLog('telegram_poll_failed', { code: 'TELEGRAM_UNAVAILABLE' });
      return { status: 'error', note: 'Falha ao consultar ou processar a fila do bot.' };
    } finally {
      busy = false;
    }
  };
}
