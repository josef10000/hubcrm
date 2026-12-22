import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, mkdir, symlink, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { quality, library, gaps } from './library17.mjs';
test('identifica sinais técnicos sem confundir áudio em português com outros idiomas', () => {
  assert.equal(
    quality(
      {
        streams: [
          { codec_type: 'audio', tags: { language: 'por' } },
          { codec_type: 'video', height: 1080 },
          { codec_type: 'subtitle' },
        ],
      },
      true,
    ).score,
    100,
  );
  assert.deepEqual(gaps(['T S01E01.mkv', 'T S01E03.mp4']), ['T S01E02']);
});
test('mapa recursivo ignora atalhos e temporários, recusa navegação externa', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'acervo-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(root + '/audio');
  await writeFile(root + '/audio/a.mp3', 'abc');
  await writeFile(root + '/ignore', 'abc');
  await symlink(root + '/ignore', root + '/audio/symlink');
  const l = library(root);
  const get = (folder) =>
    l.handle({ method: 'POST' }, {}, new URL('https://test/library/map?folder=' + folder), (status, data) => ({
      status,
      data,
    }));
  assert.equal((await get('')).data.items[0].bytes, 3);
  assert.equal((await get('audio/..')).status, 400);
});
