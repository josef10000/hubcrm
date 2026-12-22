import { opendir, lstat, realpath } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join, extname } from 'node:path';
const run = promisify(execFile);
const categories = ['video', 'audio', 'books', 'podcasts'];
const allowed = /^\.(mkv|mp4|webm|mov|avi|m4v|mp3|aac|wav|ogg|opus|flac|m4a|m4b)$/i;
export function gaps(names) {
  const seasons = new Map();
  for (const name of names) {
    const found = name.match(/^(.*?)s(\d{1,2})e(\d{1,3})\b/i);
    if (!found) continue;
    const id = found[1] + 'S' + found[2];
    if (!seasons.has(id)) seasons.set(id, new Set());
    seasons.get(id).add(Number(found[3]));
  }
  const missing = [];
  for (const [s, episodes] of seasons) {
    for (let i = 1; i < Math.max(...episodes) && missing.length < 100; i++)
      if (!episodes.has(i)) missing.push(s + 'E' + String(i).padStart(2, '0'));
  }
  return missing;
}
export function quality(data, film) {
  const issues = [],
    streams = data.streams || [];
  const video = streams.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic);
  const audio = streams.filter((s) => s.codec_type === 'audio');
  if (film) {
    if (!video) issues.push('Sem vídeo');
    else if (video.height < 1080) issues.push('Abaixo de 1080p');
    if (!streams.some((s) => s.codec_type === 'subtitle')) issues.push('Sem legenda embutida');
    if (!audio.some((s) => /^(por|pt)([-_]|$)/i.test(s.tags?.language || '')))
      issues.push('Português não identificado');
  } else if (!streams.some((s) => s.disposition?.attached_pic)) issues.push('Sem capa embutida');
  if (!audio.length) issues.push('Sem áudio');
  return {
    issues,
    codecs: [...new Set(streams.map((s) => s.codec_name).filter(Boolean))],
    score: Math.max(0, 100 - issues.length * 25),
  };
}
export function library(root) {
  let cache = new Map(),
    pending = false;
  async function handle(req, res, url, send) {
    if (req.method !== 'POST') return send(405, {});
    if (pending) return send(409, { error: 'Há uma análise em andamento.' });
    pending = true;
    try {
      if (url.pathname === '/library/check') {
        const row = cache.get(url.searchParams.get('id'));
        if (!row || (await realpath(row.path)) !== row.path || !(await lstat(row.path)).isFile())
          return send(404, {});
        const { stdout } = await run(
          'ffprobe',
          [
            '-v',
            'error',
            '-protocol_whitelist',
            'file',
            '-format_whitelist',
            'mov,mp4,m4a,3gp,3g2,mj2,matroska,webm,avi,mp3,aac,wav,ogg,opus,flac',
            '-show_entries',
            'stream=codec_name,codec_type,height:stream_tags=language:stream_disposition=attached_pic',
            '-of',
            'json',
            row.path,
          ],
          { timeout: 20000, maxBuffer: 131072 },
        );
        return send(200, quality(JSON.parse(stdout), row.film));
      }
      const folder = url.searchParams.get('folder') || '';
      const parts = folder ? folder.split('/') : [];
      if (
        parts.length > 10 ||
        parts.some((k) => !k || k.startsWith('.') || k.includes('\\')) ||
        (parts.length && !categories.includes(parts[0]))
      )
        return send(400, {});
      const base = join(root, ...parts);
      if ((await realpath(base)) !== base) return send(400, {});
      const list = [],
        map = new Map(),
        until = Date.now() + 22000;
      let reads = 0,
        partial = false;
      async function scan(path, depth) {
        let size = 0;
        if (depth > 10) {
          partial = true;
          return size;
        }
        for await (const ent of await opendir(path)) {
          if (++reads > 4000 || Date.now() > until || res.destroyed) {
            partial = true;
            break;
          }
          if (ent.name.startsWith('.') || (path === root && !categories.includes(ent.name))) continue;
          const child = join(path, ent.name);
          if (ent.isSymbolicLink()) continue;
          const info = await lstat(child);
          if (info.isSymbolicLink() || (!info.isFile() && !info.isDirectory())) continue;
          const dir = info.isDirectory();
          const bytes = dir ? await scan(child, depth + 1) : info.size;
          size += bytes;
          if (path === base) {
            const id = String(list.length);
            if (!dir && allowed.test(extname(ent.name)))
              map.set(id, { path: child, film: parts[0] === 'video' });
            list.push({ id, name: ent.name, dir, bytes, check: map.has(id) });
          }
        }
        return size;
      }
      await scan(base, 0);
      cache = map;
      const candidates = new Map();
      for (const row of list.filter((r) => r.check)) {
        const key = row.name.slice(0, -extname(row.name).length).trim().toLowerCase();
        candidates.set(key, (candidates.get(key) || 0) + 1);
      }
      return send(200, {
        items: list.sort((a, b) => b.bytes - a.bytes),
        partial,
        gaps: gaps(list.filter((r) => r.check).map((r) => r.name)),
        duplicates: [...candidates].filter(([, n]) => n > 1).map(([name]) => name),
      });
    } catch {
      return send(422, { error: 'Não foi possível analisar. Confira o volume, formato ou acesso.' });
    } finally {
      pending = false;
    }
  }
  return { handle };
}
