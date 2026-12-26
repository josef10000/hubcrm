import { lookup } from 'node:dns';
import { get as getHttp, type IncomingMessage } from 'node:http';
import { get as getHttps } from 'node:https';
import { BlockList, isIP, type LookupFunction } from 'node:net';

const reservedIPv4 = new BlockList();
for (const [network, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
] as const)
  reservedIPv4.addSubnet(network, prefix, 'ipv4');

const globalIPv6 = new BlockList();
globalIPv6.addSubnet('2000::', 3, 'ipv6');
const reservedIPv6 = new BlockList();
for (const [network, prefix] of [
  ['2001::', 23],
  ['2001:db8::', 32],
  ['2002::', 16],
  ['3fff::', 20],
] as const) {
  reservedIPv6.addSubnet(network, prefix, 'ipv6');
}

function isPublicAddress({ address, family }: { address: string; family: number }): boolean {
  if (family === 4) return !reservedIPv4.check(address, 'ipv4');
  return family === 6 && globalIPv6.check(address, 'ipv6') && !reservedIPv6.check(address, 'ipv6');
}

// Check the actual addresses returned to the connection, so the socket never
// resolves the hostname a second time after validation.
const lookupPublicHost: LookupFunction = (hostname, options, callback) => {
  lookup(hostname, { all: true, hints: options.hints }, (error, addresses) => {
    if (error) return callback(error, '');
    const candidates = addresses.filter(isPublicAddress);
    if (candidates.length === 0 || candidates.length !== addresses.length) {
      return callback(new Error('O endereço não está disponível para prévias.'), '');
    }
    if (options.all) return callback(null, candidates);
    const destination = candidates[0];
    callback(null, destination.address, destination.family);
  });
};

export function parsePreviewUrl(value: unknown, base?: URL): URL | null {
  if (typeof value !== 'string' || value.length > 2048 || !value.trim()) return null;
  try {
    const candidate = value.trim();
    const url =
      base || /^[a-z][a-z\d+.-]*:/i.test(candidate)
        ? new URL(candidate, base)
        : new URL(`https://${candidate}`);
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.port ||
      !url.hostname.includes('.') ||
      isIP(url.hostname.replace(/^\[|\]$/g, '')) !== 0
    )
      return null;
    url.hash = '';
    return url;
  } catch {
    return null;
  }
}

const MAX_HTML_BYTES = 256 * 1024;
const MAX_REDIRECTS = 3;

function requestPage(url: URL, signal: AbortSignal): Promise<IncomingMessage> {
  const get = url.protocol === 'https:' ? getHttps : getHttp;
  return new Promise((resolve, reject) => {
    get(
      url,
      {
        agent: false,
        lookup: lookupPublicHost,
        signal,
        headers: { Accept: 'text/html, application/xhtml+xml', 'User-Agent': 'HubCentral/1.0' },
      },
      resolve,
    ).once('error', reject);
  });
}

export async function fetchPreviewHtml(initialUrl: URL): Promise<{ url: URL; html: string }> {
  const signal = AbortSignal.timeout(5_000);
  let url = initialUrl;

  for (let step = 0; step <= MAX_REDIRECTS; step++) {
    const response = await requestPage(url, signal);
    const status = response.statusCode ?? 500;
    if (status >= 300 && status < 400) {
      response.destroy();
      const next = parsePreviewUrl(response.headers.location, url);
      if (!next) throw new Error('Redirecionamento inválido');
      url = next;
      continue;
    }

    const type = response.headers['content-type'];
    if (status < 200 || status >= 300 || !type || !/^(text\/html|application\/xhtml\+xml)(;|$)/i.test(type)) {
      response.destroy();
      throw new Error('A página não retornou HTML');
    }

    const chunks: Buffer[] = [];
    let remaining = MAX_HTML_BYTES;
    for await (const data of response) {
      const chunk = Buffer.from(data).subarray(0, remaining);
      chunks.push(chunk);
      remaining -= chunk.length;
      if (remaining === 0) break;
    }
    return { url, html: Buffer.concat(chunks).toString('utf8') };
  }

  throw new Error('Quantidade de redirecionamentos excedida');
}

// The same DNS and redirect policy applies to scheduled probes and link previews.
export async function probePublicSite(input: string) {
  const signal = AbortSignal.timeout(6000);
  let url = parsePreviewUrl(input);
  let sslExpiresAt: number | null = null;
  for (let step = 0; url && step <= MAX_REDIRECTS; step++) {
    const response = await requestPage(url, signal);
    try {
      const socket = response.socket;
      if (
        url.protocol === 'https:' &&
        'getPeerCertificate' in socket &&
        typeof socket.getPeerCertificate === 'function'
      ) {
        const expiry = Date.parse(socket.getPeerCertificate()?.valid_to);
        if (Number.isFinite(expiry)) sslExpiresAt = Math.min(sslExpiresAt ?? expiry, expiry);
      }
      const status = response.statusCode ?? 500;
      if (status < 300 || status >= 400 || status === 304) return { status, sslExpiresAt };
      url = parsePreviewUrl(response.headers.location, url);
    } finally {
      response.destroy();
    }
  }
  return { status: null, sslExpiresAt };
}
