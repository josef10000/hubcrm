import { lookup } from 'node:dns/promises';
import { request as httpsRequest } from 'node:https';
import { isIP } from 'node:net';

export const MAX_AUDIO_BYTES = 15 * 1024 * 1024;

export function isPublicAddress(address) {
  if (isIP(address) === 4) {
    const [a, b] = address.split('.').map(Number);
    return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 168 || b === 0)) ||
      (a === 100 && b >= 64 && b <= 127) || (a === 198 && (b === 18 || b === 19)));
  }
  if (isIP(address) === 6) {
    const value = address.toLowerCase();
    return !(/^::(?:1)?$/.test(value) || value.startsWith('::ffff:') || /^(?:fc|fd|fe[89ab]|ff)/.test(value) || value.startsWith('2001:db8:'));
  }
  return false;
}

export async function validateMediaUrl(source, allowedHosts, resolve = lookup) {
  const url = new URL(source);
  if (url.protocol !== 'https:' || url.username || url.password || url.hash || url.href.length > 4000 ||
      !allowedHosts.includes(url.hostname.toLowerCase()) || (url.port && url.port !== '443')) throw new Error('MEDIA_HOST_NOT_ALLOWED');
  const addresses = await resolve(url.hostname, { all: true });
  if (!addresses.length || addresses.some(item => !isPublicAddress(item.address))) throw new Error('MEDIA_HOST_NOT_PUBLIC');
  return { url, address: addresses[0] };
}

/** Pin DNS to a reviewed public address for this request; redirects are never followed. */
export async function downloadAudio(source, hosts, dependencies = {}) {
  const { url, address } = await validateMediaUrl(source, hosts, dependencies.lookup || lookup);
  const request = dependencies.request || httpsRequest;
  return new Promise((resolve, reject) => {
    const req = request(url, {
      method: 'GET', servername: url.hostname,
      lookup(_hostname, options, callback) {
        if (options?.all) callback(null, [address]); else callback(null, address.address, address.family);
      },
      headers: { 'User-Agent': 'hub-operations-gateway/1.0' },
    }, response => {
      if (response.statusCode !== 200 || Number(response.headers['content-length'] || 0) > MAX_AUDIO_BYTES) {
        response.resume(); reject(new Error('MEDIA_DOWNLOAD_REJECTED')); return;
      }
      const chunks = [];
      let bytes = 0;
      response.on('data', chunk => {
        bytes += chunk.length;
        if (bytes > MAX_AUDIO_BYTES) { req.destroy(new Error('MEDIA_TOO_LARGE')); return; }
        chunks.push(chunk);
      });
      response.on('end', () => resolve(Buffer.concat(chunks)));
      response.on('error', () => reject(new Error('MEDIA_DOWNLOAD_FAILED')));
    });
    req.setTimeout(15_000, () => req.destroy(new Error('MEDIA_TIMEOUT')));
    req.on('error', () => reject(new Error('MEDIA_DOWNLOAD_FAILED')));
    req.end();
  });
}

export async function transcribeAudio(buffer, mimeType, config, call = fetch) {
  if (!config.baseUrl || !config.key || !config.model) throw new Error('STT_NOT_CONFIGURED');
  if (!Buffer.isBuffer(buffer) || !buffer.length || buffer.length > MAX_AUDIO_BYTES || !/^audio\/[a-zA-Z0-9.+-]+(?:;.*)?$/.test(mimeType || '')) throw new Error('AUDIO_NOT_SUPPORTED');
  const url = new URL(config.baseUrl.replace(/\/$/, '') + '/audio/transcriptions');
  const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  if (url.username || url.password || url.search || url.hash || (url.protocol !== 'https:' && !(loopback && url.protocol === 'http:' && config.allowLoopback))) throw new Error('STT_ENDPOINT_INVALID');
  const form = new FormData();
  form.append('model', config.model);
  form.append('file', new Blob([buffer], { type: mimeType.split(';')[0] }), 'voice.ogg');
  const response = await call(url, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(60_000), headers: { Authorization: `Bearer ${config.key}` }, body: form });
  if (!response.ok) throw new Error('STT_REQUEST_FAILED');
  const text = await response.text();
  if (text.length > 100_000) throw new Error('STT_RESPONSE_TOO_LARGE');
  let value;
  try { value = JSON.parse(text); } catch { throw new Error('STT_RESPONSE_INVALID'); }
  if (typeof value.text !== 'string' || !value.text.trim() || value.text.length > 20_000) throw new Error('STT_RESPONSE_INVALID');
  return value.text.trim();
}
