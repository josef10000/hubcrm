import { cpus, freemem, totalmem, uptime } from 'node:os';
import { readFile, writeFile, rename, statfs } from 'node:fs/promises';
import { join } from 'node:path';

const id = (v) => typeof v === 'string' && /^[0-9a-z_-]{1,100}$/i.test(v);
const label = (v) => (typeof v === 'string' ? v.slice(0, 150) : '');
const nullable = (promise) => promise.catch(() => null);
const day = 86400000;
export function projection(points) {
  const a = points[0],
    b = points.at(-1);
  if (!a || !b || b.day - a.day < 3 || b.total !== a.total || a.free <= b.free) return null;
  return Math.ceil((b.free * (b.day - a.day)) / (a.free - b.free));
}
function processor() {
  let total = 0,
    idle = 0;
  for (const c of cpus()) {
    total += Object.values(c.times).reduce((a, b) => a + b, 0);
    idle += c.times.idle;
  }
  return { total, idle };
}
async function network() {
  const events = (await readFile('/proc/net/dev', 'utf8'))
    .split('\n')
    .map((line) => line.trim().split(/[:\s]+/))
    .filter((parts) => parts.length === 17 && parts[0] !== 'lo');
  if (!events.length) return null;
  return {
    time: Date.now(),
    rx: events.reduce((n, p) => n + Number(p[1]), 0),
    tx: events.reduce((n, p) => n + Number(p[9]), 0),
  };
}
function rates(before, now) {
  if (!before || !now || now.time <= before.time) return { rx: null, tx: null };
  const rate = (key) => Math.max(0, Math.round((1000 * (now[key] - before[key])) / (now.time - before.time)));
  return { rx: rate('rx'), tx: rate('tx') };
}
export function createMonitor({ root, state, env, load = fetch }) {
  let cpu = processor(),
    latest = 0,
    net = null,
    speed = { rx: null, tx: null },
    history = [],
    running = false;
  const path = join(state, 'capacity.json');
  async function sample() {
    if (running) return;
    running = true;
    try {
      const next = processor();
      if (next.total > cpu.total)
        latest = Math.round(100 * (1 - (next.idle - cpu.idle) / (next.total - cpu.total)));
      cpu = next;
      const now = await nullable(network());
      speed = rates(net, now);
      net = now;
      const today = Math.floor(Date.now() / day);
      if (history.at(-1)?.day !== today) {
        const disk = await statfs(root);
        const points = await nullable(readFile(path, 'utf8').then(JSON.parse));
        const snapshot = { day: today, free: disk.bavail * disk.bsize, total: disk.blocks * disk.bsize };
        const rows = Array.isArray(points)
          ? points.filter((p) => p && p.day < today && p.day >= today - 30 && Number.isFinite(p.free))
          : [];
        history = [...rows, snapshot];
        await writeFile(path + '.tmp', JSON.stringify(history), { mode: 0o600 });
        await rename(path + '.tmp', path);
      }
    } finally {
      running = false;
    }
  }
  void nullable(sample());
  const timer = setInterval(() => void nullable(sample()), 10000);
  timer.unref();
  async function jelly(route, token, method = 'GET', body) {
    if (!token) throw Error('disabled');
    const resp = await load('http://jellyfin:8096' + route, {
      method,
      headers: { 'X-Emby-Token': token, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(6000),
      redirect: 'error',
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!resp.ok) throw Error('unavailable');
    if (method !== 'GET') {
      await resp.body?.cancel();
      return null;
    }
    return resp.status === 204 ? null : resp.json();
  }
  const admin = (...args) => jelly(args[0], env.JELLY_ADMIN_TOKEN, args[1], args[2]);
  async function sessions() {
    const list = await admin('/Sessions?ActiveWithinSeconds=180');
    return list
      .filter((s) => s.UserId)
      .map((s) => ({
        name: label(s.UserName),
        device: label(s.DeviceName),
        playing: Boolean(s.NowPlayingItem && !s.PlayState?.IsPaused),
        transcoding: Boolean(s.TranscodingInfo),
      }));
  }
  async function catalog(params) {
    if (!id(env.JELLY_USER)) throw Error('disabled');
    const data = await jelly(
      '/Users/' + env.JELLY_USER + '/Items?Recursive=true&IncludeItemTypes=Movie,Episode&Limit=6&' + params,
      env.JELLY_TOKEN,
    );
    return {
      count: data.TotalRecordCount,
      items: data.Items.map((item) => ({
        title: [label(item.SeriesName), label(item.Name)].filter(Boolean).join(' · '),
        count: item.UserData?.PlayCount ?? 0,
      })),
    };
  }
  async function music() {
    if (!env.NAV_USER || !env.NAV_PASSWORD) throw Error('disabled');
    const r = await load('http://navidrome:4533/rest/getAlbumList2.view', {
      method: 'POST',
      body: new URLSearchParams({
        u: env.NAV_USER,
        p: env.NAV_PASSWORD,
        v: '1.16.1',
        c: 'hubmedia',
        f: 'json',
        type: 'frequent',
        size: '6',
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(6000),
    });
    const data = (await r.json())['subsonic-response'];
    if (!r.ok || data?.status !== 'ok') throw Error('unavailable');
    return (data.albumList2?.album ?? []).map((a) =>
      [label(a.artist), label(a.name)].filter(Boolean).join(' · '),
    );
  }
  async function ratings() {
    return (await admin('/Localization/ParentalRatings'))
      .filter((r) => Number.isInteger(r.Value) && r.Name)
      .map((r) => ({ name: label(r.Name), value: r.Value }));
  }
  const locked = (u) => u.Policy?.IsAdministrator !== false || u.Id === env.JELLY_USER;
  async function accounts() {
    const users = await admin('/Users');
    return users
      .filter((u) => id(u.Id))
      .map((u) => ({
        id: u.Id,
        name: label(u.Name),
        protected: locked(u),
        disabled: !!u.Policy?.IsDisabled,
        rating: u.Policy?.MaxParentalRating ?? null,
        last: label(u.LastLoginDate),
      }));
  }
  async function devices() {
    const data = await admin('/Devices');
    return data.Items.filter((d) => d.Id && d.LastUserId).map((d) => ({
      id: d.Id,
      user: d.LastUserId,
      name: label(d.Name),
      client: label(d.AppName),
      last: label(d.DateLastActivity),
    }));
  }
  async function change(req, send) {
    if (!env.JELLY_ADMIN_TOKEN) return send(403, {});
    let length = 0,
      input;
    const chunks = [];
    for await (const chunk of req) {
      length += chunk.length;
      if (length > 2048) return send(413, {});
      chunks.push(chunk);
    }
    try {
      input = JSON.parse(Buffer.concat(chunks).toString());
    } catch {
      return send(400, {});
    }
    if (input?.action === 'create') {
      const { name, password } = input;
      if (
        typeof name !== 'string' ||
        !/^([\p{L}\p{N} ._-]){1,48}$/u.test(name) ||
        !name.trim() ||
        typeof password !== 'string' ||
        password.length < 12 ||
        password.length > 128
      )
        return send(400, {});
      await admin('/Users/New', 'POST', { Name: name.trim(), Password: password });
    } else {
      if (!id(input?.id)) return send(400, {});
      const u = await admin('/Users/' + input.id);
      if (!u || u.Id !== input.id || locked(u)) return send(403, {});
      if (input.action === 'revoke') {
        const device = (await devices()).find((d) => d.id === input.device && d.user === input.id);
        if (!device) return send(404, {});
        await admin('/Devices?id=' + encodeURIComponent(device.id), 'DELETE');
      } else {
        const patch = {};
        if (input.action === 'rating') {
          if (input.value !== null && !(await ratings()).some((r) => r.value === input.value))
            return send(400, {});
          patch.MaxParentalRating = input.value;
        } else if (input.action === 'disable' && typeof input.disabled === 'boolean')
          patch.IsDisabled = input.disabled;
        else return send(400, {});
        await admin('/Users/' + input.id + '/Policy', 'POST', { ...u.Policy, ...patch });
      }
    }
    return send(200, { ok: true });
  }
  async function handle(req, res, url, send) {
    const path = url.pathname;
    if (path === '/monitor/user' && req.method === 'POST') return change(req, send);
    if (req.method !== 'GET') return send(405, {});
    if (path === '/monitor') {
      const live = await nullable(sessions());
      return send(200, {
        cpu: latest,
        ram: Math.round((1 - freemem() / totalmem()) * 100),
        ...speed,
        uptime: Math.floor(uptime()),
        sessions: live?.length ?? null,
        playing: live?.filter((x) => x.playing).length ?? null,
        transcoding: live?.filter((x) => x.transcoding).length ?? null,
      });
    }
    if (path === '/monitor/users') {
      const [users, devicesList, options, live] = await Promise.all(
        [accounts(), devices(), ratings(), sessions()].map(nullable),
      );
      return send(200, { users, devices: devicesList, options, live, configured: !!env.JELLY_ADMIN_TOKEN });
    }
    if (path === '/monitor/insights') {
      const [popular, unfinished, unplayed, albums] = await Promise.all(
        [
          catalog('Filters=IsPlayed&SortBy=PlayCount&SortOrder=Descending'),
          catalog('Filters=IsResumable&SortBy=DatePlayed&SortOrder=Descending'),
          catalog('Filters=IsUnplayed&SortBy=DateCreated&SortOrder=Ascending'),
          music(),
        ].map(nullable),
      );
      return send(200, {
        popular,
        unfinished,
        unplayed,
        albums,
        days: projection(history),
        samples: history.length,
      });
    }
    return send(404, {});
  }
  return {
    async watching(){
      if(!env.JELLY_ADMIN_TOKEN)return false
      const list=await admin('/Sessions?ActiveWithinSeconds=90')
      return list.some(s=>s.NowPlayingItem?.MediaType==='Video'&&!s.PlayState?.IsPaused)
    },
    handle,
    close() {
      clearInterval(timer);
    },
  };
}
