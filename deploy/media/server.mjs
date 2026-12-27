import { enqueuePlay } from "./play9.mjs";
import { library } from './library17.mjs';
import { diagnostics } from './diagnostics.mjs';
import { createServer } from 'node:http';
import { parseEnv } from 'node:util';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync, writeFileSync, unlinkSync, statfsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { adapter, kinds } from './adapter.mjs';
const codePath = '/tmp/hub-pair';
const code = () => randomBytes(24).toString('hex');
function consume(candidate) {
  try {
    const [created, secret] = readFileSync(codePath, 'utf8').split(' ');
    if (
      !/^[0-9a-f]{48}$/.test(candidate) ||
      Date.now() - Number(created) > 300000 ||
      !timingSafeEqual(Buffer.from(secret), Buffer.from(candidate))
    )
      return false;
    unlinkSync(codePath);
    return true;
  } catch {
    return false;
  }
}
export function gateway(origin, backend, authorize = consume, storage = () => statfsSync('/library'), admin) {
  if (new URL(origin).origin !== origin || !origin.startsWith('https://')) throw Error('HUB_ORIGIN');
  let session = '',
    access = '',
    expires = 0;
  const granted = new Map();
  function grant(key, item) {
    item.ticket = granted.get(key) ?? code();
    granted.set(key, item.ticket);
  }
  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const send = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    try {
      if (req.headers.origin !== origin) return send(403, {});
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Headers', 'X-Hub-Pair,X-Hub-Session,Range,Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Vary', 'Origin');
      if (req.method === 'OPTIONS') return send(204);
      const url = new URL(req.url, 'http://bridge');
      if (req.method === 'POST' && url.pathname === '/pair') {
        if (!authorize(req.headers['x-hub-pair'] || '')) return send(401, {});
        access = code();
        session = code();
        expires = Date.now() + 21600000;
        granted.clear();
        res.setHeader(
          'Set-Cookie',
          '__Host-hubmedia=' + session + '; Path=/; Max-Age=21600; HttpOnly; Secure; SameSite=Strict',
        );
        return send(200, { ok: true, session: access });
      }
      if (
        !session ||
        Date.now() > expires ||
        !req.headers.cookie?.split(/;\s*/).includes('__Host-hubmedia=' + session)
      )
        return send(401, {});
      if (url.pathname !== '/stream' && req.headers['x-hub-session'] !== access) return send(401, {});
      if (req.method === 'POST' && url.pathname === '/end') {
        session = '';
        access = '';
        granted.clear();
        res.setHeader('Set-Cookie', '__Host-hubmedia=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict');
        return send(200, { ok: true, session: access });
      }
      if (admin) {
        if(url.pathname==="/play/jobs" && req.method==="POST"){
          let body="";
          req.setEncoding("utf8");
          for await (const chunk of req){body+=chunk;if(body.length>2048)return send(413,{})}
          const [status,result]=await enqueuePlay(admin.env,body);
          return send(status,result);
        }
        if (url.pathname === '/cue' && req.method === 'GET') {
          const [video, audio] = await Promise.all([
            admin.monitor.watching().catch(() => false),
            backend.playing().catch(() => false),
          ]);
          return send(200, { kind: video ? 'video' : audio ? 'audio' : 'off' });
        }
        if (['/library/check', '/library/map'].includes(url.pathname))
          return await admin.library.handle(req, res, url, send);
        if (url.pathname.startsWith('/monitor')) return await admin.monitor.handle(req, res, url, send);
        if (url.pathname === '/jobs' && req.method === 'GET')
          return send(200, { jobs: admin.ingest.snapshot() });
        if (['/upload', '/sources', '/acquire', '/retry'].includes(url.pathname))
          return await admin.ingest.handle(req, res, url, send);
        if (url.pathname === '/stream' || url.pathname === '/tracks') return send(404, {});
      }
      if (req.method !== 'GET') return send(405, {});
      if (url.pathname === '/health') {
        const stats = storage();
        const services = await Promise.all(
          kinds.map(async (kind) => {
            if (!backend.configured(kind)) return { kind, state: 'disabled' };
            try {
              await backend.list(kind);
              return { kind, state: 'ready' };
            } catch {
              return { kind, state: 'failed' };
            }
          }),
        );
        return send(200, {
          version: admin ? 2 : 1,
          ...(admin
            ? { diagnostics: await diagnostics(admin.state, admin.env), month: admin.ingest.totals() }
            : {}),
          services,
          available: stats.bavail * stats.bsize,
          total: stats.blocks * stats.bsize,
        });
      }
      const current = session;
      const k = url.searchParams.get('kind'),
        id = url.searchParams.get('id'),
        track = url.searchParams.get('track');
      if (!kinds.includes(k)) return send(400, {});
      if (url.pathname === '/catalog') {
        const items = await backend.list(k, Number(url.searchParams.get('page') || 0));
        if (current !== session) return send(401, {});
        if (admin) return send(200, { items });
        if (granted.size > 5000) granted.clear();
        for (const item of items) grant(k + ':' + item.id, item);
        return send(200, { items });
      }
      if (!granted.has(k + ':' + id)) return send(403, {});
      if (url.pathname === '/tracks' && k === 'book') {
        const items = await backend.parts(id);
        if (current !== session) return send(401, {});
        for (const item of items) grant(k + ':' + id + ':' + item.id, item);
        return send(200, { items });
      }
      if (url.pathname !== '/stream' || (k === 'book' && !granted.has(k + ':' + id + ':' + track)))
        return send(403, {});
      const ticket = granted.get(k + ':' + id + (k === 'book' ? ':' + track : ''));
      if (!ticket || ticket !== url.searchParams.get('ticket')) return send(403, {});
      const range = req.headers.range;
      if (range && !/^bytes=(?:\d{1,16}-\d{0,16}|-\d{1,16})$/.test(range)) return send(416, {});
      const controller = new AbortController();
      res.on('close', () => controller.abort());
      const timer = setTimeout(() => controller.abort(), 20000);
      let file;
      try {
        file = await backend.stream(k, id, track, { range, signal: controller.signal });
      } finally {
        clearTimeout(timer);
      }
      if (current !== session) {
        controller.abort();
        return send(401, {});
      }
      const type = file.headers.get('content-type')?.split(';')[0] || '';
      if (!/^(audio|video)\/[a-zA-Z0-9.+-]+$/.test(type) && type !== 'application/octet-stream') {
        controller.abort();
        return send(415, {});
      }
      for (const h of ['content-length', 'accept-ranges', 'content-range'])
        if (file.headers.has(h)) res.setHeader(h, file.headers.get(h));
      res.writeHead(file.status, { 'Content-Type': type });
      await pipeline(Readable.fromWeb(file.body), res);
    } catch (err) {
      if (!res.headersSent) send(err.message === 'range' ? 416 : 502, {});
      else res.destroy();
    }
  });
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === 'pair') {
    const secret = code();
    writeFileSync(codePath, Date.now() + ' ' + secret, { mode: 0o600 });
    console.log(secret);
  } else {
    const { createIngest } = await import('./ingest.mjs');
    const { createMonitor } = await import('./monitor.mjs');
    const env = parseEnv(readFileSync('/run/secrets/servers', 'utf8'));
    const backend = adapter(env);
    const root = '/library',
      state = '/state';
    if (readFileSync(root + '/.hub-storage', 'utf8').trim() !== 'hub-media')
      throw Error('Confira a montagem do Storage Box');
    const monitor = createMonitor({ root, state, env });
    const ingest = createIngest({ root, state, refresh: backend.refresh });
    const server = gateway(process.env.HUB_ORIGIN, backend, consume, undefined, {
      library: library(root),
      monitor,
      ingest,
      state,
      env,
    });
    server.requestTimeout = 12 * 60 * 60 * 1000;
    server.listen(8080);
  }
}
