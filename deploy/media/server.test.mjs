import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { gateway } from './server.mjs';
import { adapter } from './adapter.mjs';

test('pareamento, autorização por título, intervalos e revogação', async (t) => {
  const origin = 'https://hub.example.org';
  const backend = {
    configured: (k) => k === 'film',
    list: async () => [{ id: 'x', title: 'Filme' }],
    stream: async (k, id, track, { range }) =>
      new Response(range, { status: 206, headers: { 'content-type': 'video/webm' } }),
  };
  const server = gateway(
    origin,
    backend,
    (s) => s === 'pair',
    () => ({ bsize: 10, bavail: 3, blocks: 7 }),
  );
  server.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const call = (path, headers = {}, method = 'GET') =>
    fetch('http://127.0.0.1:' + server.address().port + path, { headers: { origin, ...headers }, method });
  assert.equal((await call('/health', { origin: 'https://other.example.org' })).status, 403);
  assert.equal((await call('/pair', {}, 'POST')).status, 401);
  const pair = await call('/pair', { 'X-Hub-Pair': 'pair' }, 'POST');
  const cookie = pair.headers.get('set-cookie').split(';')[0];
  const h = { cookie, 'X-Hub-Session': (await pair.json()).session };
  assert.equal((await call('/health', { cookie })).status, 401);
  assert.equal((await (await call('/health', h)).json()).available, 30);
  const [item] = (await (await call('/catalog?kind=film', h)).json()).items;
  const stream = '/stream?kind=film&id=x';
  assert.equal((await call(stream, { cookie })).status, 403);
  const url = stream + '&ticket=' + item.ticket;
  assert.equal((await call(url, { cookie, range: 'bad' })).status, 416);
  const result = await call(url, { cookie, range: 'bytes=0-99' });
  assert.equal(result.status, 206);
  assert.equal(await result.text(), 'bytes=0-99');
  await call('/end', h, 'POST');
  assert.equal((await call(url, h)).status, 401);
});
test('normaliza os três catálogos sem repassar segredos ou URLs de arquivos', async () => {
  const api = adapter(
    {
      JELLY_USER: 'u',
      JELLY_TOKEN: 't',
      NAV_USER: 'n',
      NAV_PASSWORD: 'password',
      BOOKS_LIBRARY: 'l',
      BOOKS_TOKEN: 'b',
    },
    async (u, init) => {
      assert.equal(init.redirect, 'error');
      assert.ok(!u.href.includes('password'));
      if (u.hostname === 'jellyfin')
        return Response.json({ Items: [{ Id: '1', Name: 'Lua', Path: '/private' }] });
      if (u.hostname === 'navidrome')
        return Response.json({
          'subsonic-response': { status: 'ok', searchResult3: { song: [{ id: '2', title: 'Sol' }] } },
        });
      assert.equal(u.hostname, 'books');
      return Response.json(
        u.pathname.startsWith('/api/items')
          ? { media: { tracks: [{ ino: 4, title: 'A' }] } }
          : { results: [{ id: '3', media: { metadata: { title: 'Mar' } } }] },
      );
    },
  );
  assert.deepEqual(await api.list('film'), [{ id: '1', title: 'Lua' }]);
  assert.deepEqual(await api.list('music'), [{ id: '2', title: 'Sol' }]);
  assert.deepEqual(await api.list('book'), [{ id: '3', title: 'Mar' }]);
  assert.deepEqual(await api.parts('3'), [{ id: '4', title: 'A' }]);
  await assert.rejects(api.parts('../'));
  await assert.rejects(api.list('film', -1));
});

test('ponte administrativa isola a fila, lê diagnósticos e não oferece reprodução', async (t) => {
  const origin = 'https://hub.example.org';
  const admin = {
    state: '/path/without/markers',
    env: {},
    ingest: {
      snapshot: () => [{ title: 'Curta' }],
      totals: () => ({ files: 1, volume: 12 }),
      handle: (req, res, url, send) => send(202, { id: url.searchParams.get('id') }),
    },
  };
  const server = gateway(
    origin,
    { configured: () => false },
    (key) => key === 'yes',
    () => ({ bavail: 4, blocks: 9, bsize: 12 }),
    admin,
  );
  server.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const call = (path, headers = {}, method = 'GET') =>
    fetch('http://127.0.0.1:' + server.address().port + path, { headers: { origin, ...headers }, method });
  const paired = await call('/pair', { 'X-Hub-Pair': 'yes' }, 'POST');
  const cookie = paired.headers.get('set-cookie').split(';')[0];
  const h = { cookie, 'X-Hub-Session': (await paired.json()).session };
  assert.equal((await call('/acquire?id=7', { cookie }, 'POST')).status, 401);
  assert.equal((await call('/acquire?id=7', h, 'POST')).status, 202);
  assert.deepEqual((await (await call('/jobs', h)).json()).jobs, [{ title: 'Curta' }]);
  const health = await (await call('/health', h)).json();
  assert.equal(health.version, 2);
  assert.equal(health.month.volume, 12);
  assert.equal(health.diagnostics.backup, null);
  assert.equal((await call('/stream?kind=film&id=7', h)).status, 404);
});
