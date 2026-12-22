// Fixed Docker service names. Neither the browser nor media metadata chooses an upstream URL.
const upstream = { film: 'http://jellyfin:8096', music: 'http://navidrome:4533', book: 'http://books:80' };
export const kinds = Object.keys(upstream);
function safe(value) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_-]{1,160}$/.test(value)) throw Error('ID');
  return value;
}
const title = (v) => (typeof v === 'string' ? v.trim().slice(0, 180) : '');
export function adapter(env, load = fetch) {
  function configured(k) {
    return Boolean(
      k === 'music'
        ? env.NAV_USER && env.NAV_PASSWORD
        : k === 'film'
          ? env.JELLY_TOKEN && env.JELLY_USER
          : k === 'book' && env.BOOKS_TOKEN && env.BOOKS_LIBRARY,
    );
  }
  async function call(k, path, params = {}, stream) {
    if (!configured(k)) throw Error('inactive');
    const u = new URL(upstream[k] + path);
    const headers = {};
    if (stream?.range) headers.Range = stream.range;
    const init = { headers, redirect: 'error', signal: stream?.signal ?? AbortSignal.timeout(8000) };
    if (k === 'music') {
      init.method = 'POST';
      init.body = new URLSearchParams({
        u: env.NAV_USER,
        p: env.NAV_PASSWORD,
        v: '1.16.1',
        c: 'hubmedia',
        f: 'json',
        ...params,
      });
    } else {
      if (k === 'book') headers.Authorization = 'Bearer ' + env.BOOKS_TOKEN;
      else headers['X-Emby-Token'] = env.JELLY_TOKEN;
      u.search = new URLSearchParams(params).toString();
    }
    const res = await load(u, init);
    if (!res.ok) throw Error(res.status === 416 ? 'range' : 'upstream');
    if (stream) return res;
    const data = await res.json();
    if (k !== 'music') return data;
    const body = data['subsonic-response'];
    if (body?.status !== 'ok') throw Error('nav');
    return body;
  }
  async function list(k, page = 0) {
    if (!Number.isInteger(page) || page < 0 || page > 9999) throw Error('page');
    const offset = String(page * 30);
    let result;
    if (k === 'film') {
      const data = await call(k, '/Users/' + safe(env.JELLY_USER) + '/Items', {
        Recursive: 'true',
        IncludeItemTypes: 'Movie,Episode',
        StartIndex: offset,
        Limit: '30',
        SortBy: 'SortName',
      });
      result = data.Items.map((x) => ({
        id: safe(x.Id),
        title: [title(x.SeriesName), title(x.Name)].filter(Boolean).join(' · '),
      }));
    } else if (k === 'music') {
      const data = await call(k, '/rest/search3.view', {
        query: '',
        songCount: '30',
        songOffset: offset,
        artistCount: '0',
        albumCount: '0',
      });
      result = (data.searchResult3?.song ?? []).map((x) => ({
        id: safe(x.id),
        title: [title(x.artist), title(x.title)].filter(Boolean).join(' · '),
      }));
    } else {
      const data = await call(k, '/api/libraries/' + safe(env.BOOKS_LIBRARY) + '/items', {
        page: String(page),
        limit: '30',
      });
      result = data.results.map((x) => ({ id: safe(x.id), title: title(x.media?.metadata?.title) }));
    }
    return result.slice(0, 30);
  }
  async function parts(id) {
    const data = await call('book', '/api/items/' + safe(id), { expanded: '1' });
    return (data.media?.tracks ?? []).flatMap((t) => {
      const parts = typeof t.contentUrl === 'string' ? t.contentUrl.split('/') : [];
      const ino = String(t.ino ?? parts[5] ?? '');
      return /^[a-zA-Z0-9_-]{1,160}$/.test(ino)
        ? [{ id: ino, title: title(t.title) || 'Faixa ' + t.index }]
        : [];
    });
  }
  async function stream(k, id, track, request) {
    safe(id);
    if (k === 'music') return call(k, '/rest/stream.view', { id, format: 'raw' }, request);
    if (k === 'film')
      return call(k, '/Videos/' + id + '/stream', { Static: 'true', UserId: safe(env.JELLY_USER) }, request);
    if (k === 'book') return call(k, '/api/items/' + id + '/file/' + safe(track), {}, request);
    throw Error('unknown');
  }
  async function refresh(kind) {
    if (kind === 'music') return call('music', '/rest/startScan.view');
    const film = kind === 'film';
    const token = film ? env.JELLY_ADMIN_TOKEN : env.BOOKS_TOKEN;
    if (!token || (!film && kind !== 'book')) throw Error('Scan indisponível');
    const url = film
      ? upstream.film + '/Library/Refresh'
      : upstream.book + '/api/libraries/' + safe(env.BOOKS_LIBRARY) + '/scan';
    const response = await load(url, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
      headers: film ? { 'X-Emby-Token': token } : { Authorization: 'Bearer ' + token },
    });
    if (!response.ok) throw Error('Scan indisponível');
  }
  async function playing() {
    if (!configured('music')) return false;
    const data = await call('music', '/rest/getNowPlaying.view');
    return !!data.nowPlaying?.entry?.some((e) => e.username === env.NAV_USER);
  }
  return { list, stream, parts, configured, refresh, playing };
}
