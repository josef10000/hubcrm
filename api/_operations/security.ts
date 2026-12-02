import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import https from 'node:https';
import { OperationsError } from './errors.js';

export const digest = (value: string) => createHash('sha256').update(value).digest('hex');
export const newLease = () => randomBytes(32).toString('base64url');
export function matchesSecret(value: string, expectedHash: string): boolean {
  const actual = Buffer.from(digest(value));
  const expected = Buffer.from(expectedHash);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function encryptionKey() {
  const raw = process.env.HUB_OPERATIONS_ENCRYPTION_KEY || '';
  if (!/^[A-Za-z0-9+/]{43}=$/.test(raw)) return undefined;
  const key = Buffer.from(raw, 'base64');
  return key.length === 32 ? key : undefined;
}
export const encryptionReady = () => Boolean(encryptionKey());

export function sealSecret(secret: string, context: string): string {
  const key = encryptionKey();
  if (!key) throw new OperationsError(503, 'secret_store_unconfigured', 'Configure a chave de proteção de credenciais no servidor do Hub.');
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(context));
  const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  return ['v1', iv.toString('base64'), cipher.getAuthTag().toString('base64'), encrypted.toString('base64')].join('.');
}

export function openSecret(sealed: string, context: string): string {
  const key = encryptionKey();
  if (!key) throw new OperationsError(503, 'secret_store_unconfigured', 'O armazenamento de credenciais não está configurado.');
  try {
    const [version, iv, tag, encrypted, extra] = sealed.split('.');
    if (version !== 'v1' || extra !== undefined) throw new Error('format');
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64'));
    decipher.setAAD(Buffer.from(context));
    decipher.setAuthTag(Buffer.from(tag, 'base64'));
    return Buffer.concat([decipher.update(Buffer.from(encrypted, 'base64')), decipher.final()]).toString('utf8');
  } catch { throw new OperationsError(503, 'secret_unreadable', 'Não foi possível abrir a credencial. Cadastre-a novamente no servidor.'); }
}

export function allowedHosts(): string[] {
  return (process.env.HUB_OPERATIONS_ALLOWED_HOSTS || '').split(',').map(value => value.trim().toLowerCase()).filter(Boolean);
}

/** Reject literal and DNS-resolved local, special-use, mapped and link-local addresses. */
export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) {
    const [a, b] = address.split('.').map(Number);
    return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && [0, 168].includes(b)) ||
      (a === 198 && [18, 19, 51].includes(b)) || (a === 203 && b === 0));
  }
  if (family === 6) {
    const normalized = address.toLowerCase();
    // Global unicast only; reject mapped IPv4 and documentation ranges as well.
    return /^[23][0-9a-f]{0,3}:/.test(normalized) && !normalized.startsWith('2001:db8:') &&
      !normalized.startsWith('2001:0:') && !normalized.startsWith('2002:') && !normalized.includes('.');
  }
  return false;
}

export function checkedRemoteUrl(value: string): URL {
  let url: URL;
  try { url = new URL(value); } catch { throw new OperationsError(400, 'invalid_url', 'Informe uma URL HTTPS válida.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.hash || url.search ||
    !allowedHosts().includes(url.host.toLowerCase()) || isIP(url.hostname.replace(/^\[|\]$/g, ''))) {
    throw new OperationsError(400, 'host_not_allowed', 'Autorize o domínio HTTPS exato em HUB_OPERATIONS_ALLOWED_HOSTS no servidor.');
  }
  return url;
}

export interface RemoteReply { status: number; body: unknown }
/** Pin a verified public DNS answer into the socket lookup. Redirects and oversized bodies are never followed. */
export async function remoteJson(urlValue: string, options: { method?: 'GET' | 'POST'; headers?: Record<string, string>; body?: unknown } = {}): Promise<RemoteReply> {
  const url = checkedRemoteUrl(urlValue);
  let addresses;
  try { addresses = await lookup(url.hostname, { all: true }); }
  catch { throw new OperationsError(502, 'remote_unavailable', 'Não foi possível localizar o serviço configurado.'); }
  if (!addresses.length || addresses.some(answer => !isPublicAddress(answer.address))) {
    throw new OperationsError(400, 'private_destination', 'O serviço precisa usar um endereço público autorizado.');
  }
  const answer = addresses[0];
  const body = options.body === undefined ? undefined : JSON.stringify(options.body);
  return await new Promise((resolve, reject) => {
    const request = https.request(url, {
      method: options.method || 'GET',
      headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json', 'Content-Length': String(Buffer.byteLength(body)) } : {}), ...options.headers },
      lookup: (_hostname, _options, callback) => callback(null, answer.address, answer.family),
    }, response => {
      if ((response.statusCode || 0) >= 300 && (response.statusCode || 0) < 400) {
        response.resume();
        reject(new OperationsError(502, 'remote_redirect', 'O serviço redirecionou a requisição. Configure seu endereço final.'));
        return;
      }
      let size = 0;
      const chunks: Buffer[] = [];
      response.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size > 1_000_000) request.destroy(new Error('size'));
        else chunks.push(chunk);
      });
      response.on('end', () => {
        try { resolve({ status: response.statusCode || 502, body: JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') }); }
        catch { reject(new OperationsError(502, 'remote_invalid', 'O serviço não retornou uma resposta JSON válida.')); }
      });
      response.on('error', () => reject(new OperationsError(502, 'remote_unavailable', 'O serviço não respondeu corretamente.')));
    });
    request.setTimeout(8_000, () => request.destroy(new Error('timeout')));
    request.on('error', () => reject(new OperationsError(502, 'remote_unavailable', 'O serviço está indisponível ou demorou para responder.')));
    if (body) request.write(body);
    request.end();
  });
}
