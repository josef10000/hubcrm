import { it, expect } from 'vitest';
import { activeLine, clock, lines, resumeAt } from './timeline';
it('formats media time without wrapping after a day', () => {
  expect([NaN, -1, 59.99, 61, 3600, 108000].map(clock)).toEqual([
    '00:00',
    '00:00',
    '00:59',
    '01:01',
    '1:00:00',
    '30:00:00',
  ]);
});
it('resumes short clips and restarts completed content', () => {
  expect(resumeAt(0.7, 1)).toBe(0.7);
  expect(resumeAt(599, 600)).toBe(0);
  expect(resumeAt(590, 600)).toBe(590);
  expect(resumeAt(-2, 600)).toBe(0);
});
it('handles repeated and out-of-order LRC lines, plain text and metadata', () => {
  const list = lines('[ar:Nome]\n[00:05,12][01:05]refrão\n[00:03.002]antes');
  expect(list).toEqual([
    { time: 3.002, text: 'antes' },
    { time: 5.12, text: 'refrão' },
    { time: 65, text: 'refrão' },
  ]);
  expect([1, 3.002, 6, 65, 8].map((p) => activeLine(list, p))).toEqual([-1, 0, 1, 2, 1]);
  expect(lines('texto sem sincronização')).toEqual([]);
});
