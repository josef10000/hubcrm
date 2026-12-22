import { expect, it } from 'vitest';
import { cueReceiver, matchesCue } from './media16';
it('uses only anonymous playback cues and forgets a closed player', () => {
  const signal = cueReceiver();
  signal.accept({ kind: 'audio', title: 'private' }, 0);
  signal.accept(Object.assign(Object.create({ kind: 'audio' }), { name: 'private' }), 0);
  expect(signal.read(1)).toBe('off');
  signal.accept({ kind: 'video' }, 5);
  expect(matchesCue(signal.read(6), 'cinema')).toBe(true);
  expect(matchesCue(signal.read(6), 'cafe')).toBe(false);
  expect(signal.read(25005)).toBe('off');
  signal.accept({ kind: 'audio' }, 30000);
  expect(matchesCue(signal.read(30001), 'music')).toBe(true);
  signal.accept({ kind: 'off' }, 30002);
  expect(signal.read(30003)).toBe('off');
});
