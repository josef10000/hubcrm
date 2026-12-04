import { describe, expect, it } from 'vitest';
import { timestampToDate, timestampToMillis } from './timestamps';

describe('timestamp normalization', () => {
  it('normalizes numeric, ISO and Date inputs to milliseconds', () => {
    const date = new Date('2026-12-04T12:00:00.000Z');
    expect(timestampToMillis(date.getTime())).toBe(date.getTime());
    expect(timestampToMillis(date)).toBe(date.getTime());
    expect(timestampToMillis(date.toISOString())).toBe(date.getTime());
  });

  it('normalizes Firestore timestamps with either conversion method', () => {
    const date = new Date('2026-12-04T12:00:00.000Z');
    expect(timestampToMillis({ seconds: date.getTime() / 1000, nanoseconds: 0 })).toBe(date.getTime());
    expect(timestampToMillis({ seconds: 0, nanoseconds: 0, toMillis: () => date.getTime() })).toBe(date.getTime());
    expect(timestampToMillis({ seconds: 0, nanoseconds: 0, toDate: () => date })).toBe(date.getTime());
  });

  it('uses epoch zero for missing or invalid values', () => {
    expect(timestampToMillis(undefined)).toBe(0);
    expect(timestampToMillis(null)).toBe(0);
    expect(timestampToMillis('not-a-date')).toBe(0);
    expect(timestampToDate(undefined).getTime()).toBe(0);
  });
});
