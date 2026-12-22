import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtemp, writeFile, readFile, mkdir, symlink, rm, readdir } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { setTimeout as wait } from 'node:timers/promises';
import { execFileSync } from 'node:child_process';
import { createIngest } from './ingest.mjs';

const origin = 'https://catalog.example.org';
const item = { id: 'x', title: 'Órbita', year: 2001, url: origin + '/test.mp4?secret=abc' };
async function setup(t, overrides = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'media-'));
  const root = join(dir, 'root');
  await mkdir(root);
  await writeFile(join(root, '.hub-storage'), 'hub-media');
  const catalog = async (items = [item]) =>
    writeFile(join(dir, 'sources.json'), JSON.stringify({ origins: [origin], items }));
  await catalog();
  let calls = 0;
  const open = () =>
    createIngest({
      root,
      state: dir,
      probe: async () => 'codec',
      download: async () => {
        calls++;
        return Readable.from([Buffer.from('movie')]);
      },
      refresh: async () => {},
      ...overrides,
    });
  let service = open();
  t.after(async () => {
    service.close();
    await rm(dir, { recursive: true, force: true });
  });
  async function request(path, body = 'movie') {
    const req = Readable.from([Buffer.from(body)]);
    req.headers = { 'content-length': String(Buffer.byteLength(body)) };
    req.method = path.startsWith('/sources') ? 'GET' : 'POST';
    let result;
    await service.handle(req, null, new URL(path, 'https://localhost'), (status, value) => {
      result = { ...value, status };
    });
    return result;
  }
  async function finish(id) {
    for (let n = 0; n < 300; n++) {
      const job = service.snapshot().find((j) => j.id === id);
      if (['done', 'duplicate', 'failed'].includes(job?.status)) return job;
      await wait(10);
    }
    throw Error('timeout');
  }
  return {
    root,
    catalog,
    request,
    finish,
    totals: () => service.totals(),
    calls: () => calls,
    restart() {
      service.close();
      service = open();
    },
  };
}
test('busca sem URL, download por ID, fila recuperada, reindexação sem baixar de novo', async (t) => {
  const scans = [];
  const s = await setup(t, {
    refresh: async (kind) => {
      scans.push(kind);
      if (scans.length === 1) throw Error();
    },
  });
  assert.deepEqual(await s.request('/sources?q=orbita'), {
    status: 200,
    items: [{ id: 'x', title: 'Órbita', year: 2001 }],
  });
  assert.equal((await s.request('/acquire?id=bad')).status, 404);
  const job = await s.request('/acquire?id=x');
  assert.equal(job.status, 202);
  s.restart();
  assert.equal((await s.finish(job.id)).status, 'failed');
  assert.equal(await readFile(join(s.root, 'video', 'Órbita (2001)', 'Órbita (2001).mp4'), 'utf8'), 'movie');
  s.restart();
  assert.equal((await s.request('/retry?id=' + job.id)).status, 202);
  assert.equal((await s.finish(job.id)).status, 'done');
  assert.deepEqual(scans, ['film', 'film']);
  assert.deepEqual({ ...s.totals() }, { files: 1, volume: 5 });
  assert.equal(s.calls(), 1);
  const duplicate = await s.request('/upload?kind=film&name=second.mp4');
  assert.equal((await s.finish(duplicate.id)).status, 'duplicate');
  assert.deepEqual(await readdir(join(s.root, 'hub-incoming')), []);
});
test('rejeita caminho inseguro, extensão indevida, tamanho e pasta simbólica', async (t) => {
  const s = await setup(t, { maxBytes: 8 });
  for (const path of ['name=..%2Fevil.mp4', 'name=x.mp4&folder=..', 'name=x.exe', 'name=x.mp4&folder=/tmp'])
    assert.equal((await s.request('/upload?kind=film&' + path)).status, 400);
  const path = '/upload?kind=film&name=a.mp4';
  assert.equal((await s.request(path, '123456789')).status, 413);
  await symlink(tmpdir(), join(s.root, 'video'));
  assert.equal((await s.finish((await s.request(path)).id)).status, 'failed');
});
test('catálogo restrito ao servidor e verificação de integridade', async (t) => {
  const s = await setup(t);
  for (const url of [
    'http://catalog.example.org/a.mp4',
    'https://else.example.org/a.mp4',
    'https://user@catalog.example.org/a.mp4',
  ]) {
    await s.catalog([{ ...item, url }]);
    assert.equal((await s.request('/acquire?id=x')).status, 503);
  }
  await s.catalog([{ ...item, sha256: '0'.repeat(64) }]);
  const job = await s.request('/acquire?id=x');
  assert.equal((await s.finish(job.id)).status, 'failed');
  assert.deepEqual(await readdir(join(s.root, 'hub-incoming')), []);
  await s.catalog();
  await s.request('/retry?id=' + job.id);
  assert.equal((await s.finish(job.id)).status, 'failed');
  assert.equal(s.calls(), 1);
});
test('ffprobe lê um WAV real e recusa mídia falsa', async (t) => {
  try {
    execFileSync('ffprobe', ['-version']);
  } catch {
    return t.skip('Instale ffprobe');
  }
  const s = await setup(t, { probe: undefined });
  const audio = Buffer.alloc(44 + 8000);
  audio.write('RIFF', 0);
  audio.writeUInt32LE(audio.length - 8, 4);
  audio.write('WAVEfmt ', 8);
  audio.writeUInt32LE(16, 16);
  audio.writeUInt16LE(1, 20);
  audio.writeUInt16LE(1, 22);
  audio.writeUInt32LE(8000, 24);
  audio.writeUInt32LE(8000, 28);
  audio.writeUInt16LE(1, 32);
  audio.writeUInt16LE(8, 34);
  audio.write('data', 36);
  audio.writeUInt32LE(8000, 40);
  const job = await s.request('/upload?kind=music&name=b.wav&folder=Artista/Album', audio);
  assert.match((await s.finish(job.id)).detail, /pcm_u8/);
  assert.deepEqual(await readFile(join(s.root, 'audio/Artista/Album/b.wav')), audio);
  const bad = await s.request('/upload?kind=music&name=b.wav');
  assert.equal((await s.finish(bad.id)).status, 'failed');
});

test('destino ocupado e armazenamento desconectado não recebem gravações', async (t) => {
  const s = await setup(t);
  await mkdir(join(s.root, 'video'));
  const original = join(s.root, 'video', 'first.mp4');
  await writeFile(original, 'original');
  const request = '/upload?kind=film&name=first.mp4';
  const job = await s.request(request);
  assert.equal((await s.finish(job.id)).status, 'failed');
  assert.equal(await readFile(original, 'utf8'), 'original');
  await rm(join(s.root, '.hub-storage'));
  assert.equal((await s.request(request)).status, 422);
});
