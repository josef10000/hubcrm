import { timingSafeEqual } from 'node:crypto';
import { MAX_AUDIO_BYTES, transcribeAudio } from './media.mjs';

export function validWebhookAuthorization(header, secret) {
  if (typeof secret !== 'string' || secret.length < 16 || typeof header !== 'string') return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(header);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function normalizeEvolutionEvent(body, connection) {
  if (!body || typeof body !== 'object' || String(body.event || '').toUpperCase().replace(/[.-]/g, '_') !== 'MESSAGES_UPSERT' ||
      body.instance !== connection.instance || !connection.enabled) return null;
  const data = body.data;
  const key = data?.key;
  if (!key || key.fromMe !== false || typeof key.id !== 'string' || !/^[a-zA-Z0-9:_-]{1,120}$/.test(key.id)) return null;
  const jid = String(key.remoteJid || '');
  const digits = /^([1-9]\d{7,14})@s\.whatsapp\.net$/.exec(jid)?.[1];
  if (!digits || !connection.allowedNumbers?.includes(`+${digits}`)) return null;
  const message = data.message;
  if (!message || typeof message !== 'object') return null;
  const text = typeof message.conversation === 'string' ? message.conversation : message.extendedTextMessage?.text;
  const audio = message.audioMessage;
  if (typeof text === 'string' && text.trim() && text.length <= 20_000) return { instance: body.instance, sender: `+${digits}`, messageId: key.id, text: text.trim() };
  if (audio && typeof audio === 'object') return { instance: body.instance, sender: `+${digits}`, messageId: key.id, audio: { mimeType: typeof audio.mimetype === 'string' ? audio.mimetype.slice(0, 100) : 'audio/ogg' } };
  return null;
}

export async function callEvolution(connection, credential, path, body, call = fetch) {
  if (!credential || !connection?.url || !/^[a-zA-Z0-9_-]{1,80}$/.test(connection.instance || '')) throw new Error('EVOLUTION_NOT_CONFIGURED');
  const base = new URL(connection.url);
  if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash) throw new Error('EVOLUTION_ENDPOINT_INVALID');
  const response = await call(new URL(`${base.href.replace(/\/$/, '')}/${path}/${encodeURIComponent(connection.instance)}`), {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15_000),
    headers: { apikey: credential, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error('EVOLUTION_REQUEST_FAILED');
  const text = await response.text();
  if (text.length > MAX_AUDIO_BYTES * 1.4 + 100_000) throw new Error('EVOLUTION_RESPONSE_TOO_LARGE');
  try { return JSON.parse(text); } catch { throw new Error('EVOLUTION_RESPONSE_INVALID'); }
}

export async function transcribeEvolutionAudio(event, connection, credential, stt, call = fetch) {
  if (!stt.baseUrl || !stt.key || !stt.model) throw new Error('STT_NOT_CONFIGURED');
  const media = await callEvolution(connection, credential, 'chat/getBase64FromMediaMessage', {
    message: { key: { id: event.messageId, fromMe: false, remoteJid: `${event.sender.slice(1)}@s.whatsapp.net` } }, convertToMp4: false,
  }, call);
  const encoded = typeof media.base64 === 'string' ? media.base64.replace(/^data:audio\/[^;]+;base64,/, '') : '';
  if (!encoded || encoded.length > MAX_AUDIO_BYTES * 1.4 || !/^[a-zA-Z0-9+/]*={0,2}$/.test(encoded)) throw new Error('EVOLUTION_AUDIO_INVALID');
  const buffer = Buffer.from(encoded, 'base64');
  return transcribeAudio(buffer, media.mimetype || event.audio.mimeType, stt, call);
}

/** The Hub chooses the reply recipient. A failed/ambiguous send is never automatically repeated. */
export async function deliverEvolutionReply(delivery, runtime, executionId, hub, call = fetch) {
  const connection = runtime.connections.find(item => item.id === 'evolution');
  if (!connection?.enabled || !connection.autoReply || connection.instance !== delivery.instance ||
      !connection.allowedNumbers.includes(delivery.sender) || typeof delivery.text !== 'string' || delivery.text.length > 4000) throw new Error('DELIVERY_NOT_PERMITTED');
  let status = 'unknown';
  let messageId;
  try {
    const response = await callEvolution(connection, runtime.credentials?.evolution, 'message/sendText', {
      number: delivery.sender.replace(/^\+/, ''), text: delivery.text,
    }, call);
    messageId = typeof response.key?.id === 'string' ? response.key.id.slice(0, 120) : undefined;
    status = 'sent';
  } catch { status = 'unknown'; }
  await hub('delivery-result', { executionId, status, ...(messageId ? { messageId } : {}) });
  return status;
}
