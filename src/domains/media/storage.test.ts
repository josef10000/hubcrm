import { it, expect } from 'vitest';
import { createItem, sequence, matches, classify } from './types';
import { fingerprint } from './storage';
const item = (name: string) => createItem(new File(['clip'], name), 'fp', name, 5);
it('orders episodes numerically and ignores other shows and trashed items', () => {
  const pilot = item('Café S01E02.mp4'),
    later = item('Café S02E01.mp4');
  expect(sequence([later, item('Outro S03E01.mp4'), { ...pilot, deleted: 1 }, pilot], pilot)).toEqual([
    pilot,
    later,
  ]);
  expect(matches(later, 'cafe s02')).toBe(true);
});
it('matches playlists, common extensions and names', () => {
  expect(classify({ type: '', name: 'Som.FLAC' })).toBe('audio');
  expect(matches({ ...item('Ária.mp3'), playlists: ['Foco'] }, 'foco aria')).toBe(true);
  expect(item('papers.pdf').kind).toBe('file');
});
it('finds duplicate content independently of filename and covers the last slice', async () => {
  const chunk = new Uint8Array(4 * 1024 * 1024);
  expect(await fingerprint(new File([chunk, 'A'], 'x'))).toBe(await fingerprint(new File([chunk, 'A'], 'y')));
  expect(await fingerprint(new Blob([chunk, 'B']))).not.toBe(await fingerprint(new Blob([chunk, 'A'])));
});
