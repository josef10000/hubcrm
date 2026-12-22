import { createHash, randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { get } from 'node:https';
import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';
import { createWriteStream } from 'node:fs';
import { readFile, realpath, lstat, mkdir, rename, rm } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const roots = new Map([
  ['film', 'video'],
  ['music', 'audio'],
  ['book', 'books'],
]);
const video = /^\.(mp4|mkv|webm|mov|avi|m4v)$/i;
const audio = /^\.(mp3|aac|wav|ogg|opus|flac|m4a|m4b)$/i;
const valid = (s) =>
  typeof s === 'string' &&
  s === s.trim() &&
  !!s &&
  !s.startsWith('.') &&
  !s.endsWith('.') &&
  Buffer.byteLength(s) <= 180 &&
  !/[\\/:*?"<>|\p{C}]/u.test(s);
const normalize = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const blocked = new BlockList();
for (const item of [
  '0.0.0.0/8',
  '10.0.0.0/8',
  '100.64.0.0/10',
  '127.0.0.0/8',
  '169.254.0.0/16',
  '172.16.0.0/12',
  '192.0.0.0/24',
  '192.0.2.0/24',
  '192.88.99.0/24',
  '192.168.0.0/16',
  '198.18.0.0/15',
  '198.51.100.0/24',
  '203.0.113.0/24',
  '224.0.0.0/3',
]) {
  const [address, bits] = item.split('/');
  blocked.addSubnet(address, +bits);
}

class Problem extends Error {}
// Only the local catalog can name hosts. Pin the checked IP for this TLS connection.
async function fetchSource(url, signal) {
  const { address } = await lookup(url.hostname, { family: 4 });
  if (blocked.check(address)) throw new Problem('Endereço da fonte recusado.');
  return new Promise((resolve, reject) => {
    const req = get(
      url,
      { signal, agent: false, family: 4, lookup: (_host, _options, done) => done(null, address, 4) },
      (response) => {
        if (response.statusCode !== 200) {
          response.destroy();
          reject(new Problem('Fonte indisponível ou redirecionada.'));
          return;
        }
        resolve(response);
      },
    );
    req.setTimeout(60000, () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

async function sources(state) {
  const path = join(state, 'sources.json');
  try {
    const info = await lstat(path);
    if (!info.isFile() || info.size > 4 * 1024 ** 2) throw new Error();
    const { origins, items } = JSON.parse(await readFile(path, 'utf8'));
    const ids = new Set();
    return items.map(({ id, title, year, url, sha256 }) => {
      const link = new URL(url);
      if (
        typeof id !== 'string' ||
        !/^[a-zA-Z0-9_-]{1,96}$/.test(id) ||
        ids.has(id) ||
        typeof title !== 'string' ||
        !title.trim() ||
        title.length > 160 ||
        /\p{C}/u.test(title) ||
        (year != null && (!Number.isInteger(year) || year < 1000 || year > 9999)) ||
        link.protocol !== 'https:' ||
        link.port ||
        link.username ||
        link.password ||
        link.hash ||
        isIP(link.hostname) ||
        !link.hostname.includes('.') ||
        !Array.isArray(origins) ||
        !origins.includes(link.origin) ||
        !video.test(extname(link.pathname)) ||
        (sha256 !== undefined && (typeof sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(sha256)))
      )
        throw new Error();
      ids.add(id);
      return { id, title, year, link, sha256 };
    });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw new Problem('Revise o catálogo de fontes na VPS.');
  }
}

async function inspect(path, kind, signal) {
  try {
    const { stdout } = await promisify(execFile)(
      'ffprobe',
      [
        '-v',
        'error',
        '-protocol_whitelist',
        'file',
        '-format_whitelist',
        'mov,mp4,m4a,3gp,3g2,mj2,matroska,webm,avi,mp3,aac,wav,ogg,flac',
        '-show_entries',
        'format=duration:stream=codec_type,codec_name:stream_disposition=attached_pic',
        '-of',
        'json',
        path,
      ],
      { timeout: 30000, maxBuffer: 131072, signal },
    );
    const { streams, format } = JSON.parse(stdout);
    const list = streams.filter(
      (s) => s.codec_type === (kind === 'film' ? 'video' : 'audio') && !s.disposition?.attached_pic,
    );
    if (!list.length) throw new Error();
    return [
      list[0].codec_name,
      Number(format.duration) > 0 ? Math.round(format.duration) + ' s' : '',
      streams.some((s) => s.codec_type === 'subtitle') ? 'com legenda embutida' : '',
    ]
      .filter(Boolean)
      .join(' · ');
  } catch {
    throw new Problem('Mídia inválida ou ffprobe indisponível.');
  }
}

async function directory(root, parts) {
  if ((await realpath(root)) !== root) throw new Problem('Confira a montagem do acervo.');
  let path = root;
  for (const component of parts) {
    if (!valid(component)) throw new Problem('Pasta inválida.');
    path = join(path, component);
    await mkdir(path).catch((e) => {
      if (e.code !== 'EEXIST') throw e;
    });
    if (!(await lstat(path)).isDirectory()) throw new Problem('Destino inválido.');
  }
  return path;
}
async function exists(path) {
  try {
    return await lstat(path);
  } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw e;
  }
}

export function createIngest({
  root,
  state,
  refresh,
  download = fetchSource,
  probe = inspect,
  maxBytes = Number(process.env.MEDIA_MAX_BYTES || 50 * 1024 ** 3),
}) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) throw new Error('MEDIA_MAX_BYTES');
  const db = new DatabaseSync(join(state, 'ingest.sqlite'));
  db.exec(`CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,status TEXT, data TEXT, digest TEXT);
 CREATE INDEX IF NOT EXISTS job_hash ON jobs(digest);
 CREATE INDEX IF NOT EXISTS job_status ON jobs(status);
 UPDATE jobs SET status='queued' WHERE status IN ('downloading','processing','indexing')`);
  const decode = (row) => ({ ...JSON.parse(row.data), status: row.status });
  const find = (id) => {
    const row = db.prepare('SELECT * FROM jobs WHERE id=?').get(id);
    return row && decode(row);
  };
  let current = null,
    closed = false,
    receiving = null,
    working = false;
  const controller = new AbortController();
  const signal = controller.signal;
  const save = (job, status, detail = '') => {
    Object.assign(job, { status, detail });
    if (status === 'done') job.completed = new Date().toISOString();
    if (closed) return;
    db.prepare(
      'INSERT INTO jobs(id,status,data,digest) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status,data=excluded.data,digest=excluded.digest',
    ).run(job.id, status, JSON.stringify(job), job.hash || null);
  };
  const fail = (job, e) =>
    save(job, 'failed', e instanceof Problem ? e.message : 'Falha de transferência ou armazenamento.');
  const spool = async (job) => {
    if ((await readFile(join(root, '.hub-storage'), 'utf8')).trim() !== 'hub-media')
      throw new Problem('Confira a montagem do armazenamento.');
    return join(await directory(root, ['hub-incoming']), job.id + '.part');
  };
  async function receive(job, input) {
    const path = await spool(job);
    const hash = createHash('sha256');
    job.bytes = 0;
    try {
      await pipeline(
        input,
        async function* (stream) {
          for await (const chunk of stream) {
            job.bytes += chunk.length;
            if (job.bytes > maxBytes) throw new Problem('Arquivo acima do limite.');
            hash.update(chunk);
            yield chunk;
          }
        },
        createWriteStream(path, { flags: 'wx', mode: 0o640 }),
        { signal },
      );
      if (!job.bytes) throw new Problem('Arquivo vazio.');
      job.hash = hash.digest('hex');
    } catch (error) {
      await rm(path, { force: true });
      throw error;
    }
  }
  async function known(digest, id) {
    const matches = db
      .prepare('SELECT * FROM jobs WHERE digest=? AND id<>? AND status IN (?,?)')
      .all(digest, id, 'done', 'failed')
      .map(decode);
    for (const match of matches) {
      if (!match.published) continue;
      const dest = join(root, roots.get(match.kind), ...match.folder, match.name);
      const stat = await exists(dest);
      if (stat?.isFile() && stat.size === match.bytes && (await realpath(dest)) === dest) return true;
    }
    return false;
  }
  async function processJob(job) {
    const path = await spool(job);
    if (!job.hash) {
      if (!job.source) throw new Problem('Reenvie o arquivo original.');
      save(job, 'downloading', 'Consultando fonte');
      const source = (await sources(state)).find((s) => s.id === job.source);
      if (!source || fingerprint(source) !== job.reference)
        throw new Problem('Fonte alterada. Confirme o título novamente.');
      await rm(path, { force: true });
      if (source.sha256 && (await known(source.sha256, job.id)))
        return save(job, 'duplicate', 'Conteúdo já importado');
      const input = await download(source.link, signal);
      try {
        await receive(job, input);
        if (source.sha256 && source.sha256 !== job.hash) {
          delete job.hash;
          await rm(path, { force: true });
          throw new Problem('O arquivo diverge do catálogo.');
        }
      } finally {
        input.destroy();
      }
    }
    save(job, 'processing', 'Verificando mídia');
    const dest = join(await directory(root, [roots.get(job.kind), ...job.folder]), job.name);
    if (!job.published) {
      if (await known(job.hash, job.id)) {
        await rm(path, { force: true });
        return save(job, 'duplicate', 'Conteúdo já importado');
      }
      const staged = await exists(path);
      if (staged) {
        if (!staged.isFile() || staged.size !== job.bytes) throw new Problem('Arquivo incompleto.');
        job.metadata = await probe(path, job.kind, signal);
        if (await exists(dest)) throw new Problem('Destino ocupado. Revise o arquivo existente.');
        job.moving = true;
        save(job, 'processing', 'Organizando');
        signal.throwIfAborted();
        await rename(path, dest);
      } else if (!job.moving || !(await exists(dest))?.isFile()) throw new Problem('Arquivo pendente ausente.');
      job.published = true;
    }
    save(job, 'indexing', 'Atualizando biblioteca');
    try {
      await refresh(job.kind);
    } catch {
      throw new Problem('Arquivo salvo. Tente atualizar a biblioteca novamente.');
    }
    save(job, 'done', job.metadata);
  }
  async function run() {
    if (working || closed) return;
    working = true;
    try {
      while (!closed) {
        const row = db.prepare("SELECT * FROM jobs WHERE status='queued' ORDER BY rowid LIMIT 1").get();
        if (!row) break;
        current = decode(row);
        try {
          await processJob(current);
        } catch (e) {
          fail(current, e);
        }
        current = null;
      }
    } finally {
      working = false;
    }
  }
  for (const row of db.prepare("SELECT * FROM jobs WHERE status='receiving'").all()) {
    const interrupted = decode(row);
    save(interrupted, 'failed', 'Envio interrompido. Reenvie o arquivo original.');
    void spool(interrupted)
      .then((path) => rm(path, { force: true }))
      .catch(() => {});
  }
  function start() {
    setImmediate(() =>
      run().catch(() => {
        console.error('Falha na fila de mídia. Verifique o volume local da VPS.');
      }),
    );
  }
  function fingerprint(s) {
    return createHash('sha256').update(JSON.stringify(s)).digest('hex');
  }
  function snapshot() {
    const rows = db
      .prepare(
        "SELECT * FROM jobs ORDER BY (status IN ('downloading','receiving','processing','indexing')) DESC,rowid DESC LIMIT 200",
      )
      .all();
    return rows.map((row) => {
      const { id, title, status, detail, bytes, kind } =
        current?.id === row.id ? current : receiving?.id === row.id ? receiving : decode(row);
      return { id, title, status, detail, bytes, kind };
    });
  }
  async function handle(req, _res, url, send) {
    const p = url.searchParams,
      id = p.get('id'),
      route = url.pathname;
    const reject = (code, error) => send(code, { error });
    const accept = (job) => {
      save(job, 'queued');
      start();
      send(202, { id: job.id, status: job.status });
    };
    try {
      if (req.method === 'GET' && route === '/sources') {
        const query = normalize(p.get('q') || '');
        const matches = (await sources(state)).filter((s) =>
          normalize(s.title + ' ' + (s.year || '')).includes(query),
        );
        return send(200, { items: matches.slice(0, 50).map(({ id, title, year }) => ({ id, title, year })) });
      }
      if (req.method !== 'POST') return reject(405, 'Método inválido.');
      if (db.prepare("SELECT COUNT(*) AS n FROM jobs WHERE status='queued'").get().n >= 100)
        return reject(429, 'Fila cheia.');
      if (route === '/retry') {
        const job = find(id);
        if (!job || job.status !== 'failed') return reject(409, 'Tarefa indisponível.');
        if (!job.source && !job.hash) return reject(409, 'Reenvie o arquivo original.');
        return accept(job);
      }
      if (route === '/acquire') {
        const source = (await sources(state)).find((s) => s.id === id);
        if (!source) return reject(404, 'Fonte indisponível.');
        const title = source.title + (source.year ? ' (' + source.year + ')' : '');
        const stem = title
          .replace(/[\\/:*?"<>|]/gu, ' ')
          .replace(/\s+/gu, ' ')
          .trim();
        const name = stem + extname(source.link.pathname).toLowerCase();
        if (!valid(stem) || !valid(name)) return reject(400, 'Nome inválido.');
        return accept({
          id: randomUUID(),
          title,
          source: id,
          reference: fingerprint(source),
          kind: 'film',
          folder: [stem],
          name,
        });
      }
      if (route !== '/upload') return reject(404, 'Rota inválida.');
      if (receiving) return reject(409, 'Já existe um envio em andamento.');
      const kind = p.get('kind'),
        name = p.get('name'),
        folder = p.get('folder')?.split('/') || [];
      if (
        !roots.has(kind) ||
        !valid(name) ||
        folder.length > 8 ||
        !folder.every(valid) ||
        !(kind === 'film' ? video : audio).test(extname(name))
      )
        return reject(400, 'Confira a pasta e o formato.');
      if (Number(req.headers['content-length']) > maxBytes) return reject(413, 'Arquivo acima do limite.');
      const job = { id: randomUUID(), kind, title: name, name, folder };
      save(job, 'receiving', 'Recebendo arquivo');
      receiving = job;
      try {
        await receive(job, req);
        return accept(job);
      } catch (e) {
        fail(job, e);
        return reject(422, job.detail);
      } finally {
        receiving = null;
      }
    } catch (e) {
      return reject(503, e instanceof Problem ? e.message : 'Confira o armazenamento da VPS.');
    }
  }
  start();
  return {
    handle,
    snapshot,
    totals() {
      return db
        .prepare(
          "SELECT count(*) AS files, coalesce(sum(json_extract(data,'$.bytes')),0) AS volume FROM jobs WHERE status='done' AND json_extract(data,'$.completed')>=?",
        )
        .get(new Date().toISOString().slice(0, 7));
    },
    close() {
      closed = true;
      controller.abort();
      db.close();
    },
  };
}
