import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { Readable } from 'node:stream';
import { createMonitor, projection } from './monitor.mjs';
function run(t, load, env = { JELLY_ADMIN_TOKEN: 'private', JELLY_USER: 'reader' }) {
  const monitor = createMonitor({ state: '/absent', root: '/absent', env, load });
  t.after(monitor.close);
  return (path, body) => {
    const req = Readable.from([Buffer.from(JSON.stringify(body ?? {}))]);
    req.method = body ? 'POST' : 'GET';
    return monitor.handle(req, null, { pathname: '/monitor' + path }, (status, data) => ({ status, data }));
  };
}
test('does not fake missing data or make upstream requests without credentials', async (t) => {
  let calls = 0;
  const request = run(
    t,
    async () => {
      calls++;
    },
    {},
  );
  assert.equal((await request('')).data.sessions, null);
  assert.equal((await request('/users')).data.users, null);
  assert.equal((await request('/insights')).data.albums, null);
  assert.equal((await request('/user', { action: 'create' })).status, 403);
  assert.equal(calls, 0);
});
test('admin and reader accounts protected, respects upstream rating list and retains independent policies', async (t) => {
  const writes = [];
  const request = run(t, async (url, options) => {
    assert.equal(options.redirect, 'error');
    if (options.method === 'POST') {
      writes.push(JSON.parse(options.body));
      return new Response(null, { status: 204 });
    }
    if (url.includes('ParentalRatings')) return Response.json([{ Name: 'L', Value: 1 }]);
    const Id = url.split('/').at(-1);
    return Response.json({ Id, Policy: { IsAdministrator: Id === 'owner', EnableRemoteAccess: false } });
  });
  for (const id of ['owner', 'reader'])
    assert.equal((await request('/user', { action: 'disable', id, disabled: true })).status, 403);
  assert.equal((await request('/user', { action: 'rating', id: 'kid', value: 2 })).status, 400);
  assert.equal(
    (await request('/user', { action: 'rating', id: 'kid', value: 1, IsAdministrator: true })).status,
    200,
  );
  assert.deepEqual(writes, [{ IsAdministrator: false, EnableRemoteAccess: false, MaxParentalRating: 1 }]);
});
test('session data is scoped and private', async (t) => {
  const request = run(t, async () =>
    Response.json([
      {
        UserId: 'me',
        UserName: 'Me',
        DeviceName: 'TV',
        NowPlayingItem: { Name: 'PRIVATE' },
        RemoteEndPoint: 'SECRET',
      },
      { DeviceName: 'anonymous' },
    ]),
  );
  const { data } = await request('');
  assert.equal(data.playing, 1);
  assert.equal(data.sessions, 1);
  assert.doesNotMatch(JSON.stringify(data), /PRIVATE|SECRET/);
});
test('requires comparable daily samples before estimating capacity', () => {
  const first = { day: 10, total: 100, free: 80 };
  assert.equal(projection([first, { day: 11, total: 100, free: 60 }]), null);
  assert.equal(projection([first, { day: 14, total: 200, free: 60 }]), null);
  assert.equal(projection([first, { day: 14, total: 100, free: 60 }]), 12);
});
test('creating a user sends only name and password, never policy overrides', async (t) => {
  const requests = [];
  const request = run(t, async (url, options) => {
    requests.push([url, JSON.parse(options.body)]);
    return Response.json({ Name: 'New', Id: 'private' });
  });
  const body = { action: 'create', name: ' Ana ', password: '123456789012', Policy: { IsAdministrator: true } };
  assert.equal((await request('/user', { ...body, password: 'short' })).status, 400);
  const result = await request('/user', body);
  assert.deepEqual(result, { status: 200, data: { ok: true } });
  assert.deepEqual(requests, [['http://jellyfin:8096/Users/New', { Name: 'Ana', Password: body.password }]]);
});
test('device revocation requires matching user and device before deletion', async (t) => {
  const writes = [];
  const request = run(t, async (url, options) => {
    if (options.method === 'DELETE') {
      writes.push(url);
      return new Response(null, { status: 204 });
    }
    if (url.endsWith('/Devices')) return Response.json({ Items: [{ Id: 'TV+2', LastUserId: 'kid' }] });
    return Response.json({ Id: url.split('/').at(-1), Policy: { IsAdministrator: false } });
  });
  const body = { action: 'revoke', id: 'kid', device: 'TV+2' };
  assert.equal((await request('/user', { ...body, id: 'other' })).status, 404);
  assert.equal((await request('/user', body)).status, 200);
  assert.deepEqual(writes, ['http://jellyfin:8096/Devices?id=TV%2B2']);
});
