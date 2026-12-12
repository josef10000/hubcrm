import { describe, it, expect } from 'vitest';
import { accountSchema, counts, publicationSchema, nextPoll, platforms } from './distribution';
describe('distribution contracts', () => {
  it('accepts supported platforms but never browser connection flags or secret fields', () => {
    for (const platform of platforms)
      expect(accountSchema.safeParse({ id: 'a', name: 'Profile', platform }).success).toBe(true);
    expect(
      accountSchema.safeParse({ id: 'a', name: 'Profile', platform: 'youtube', verification: 'verified' }).success,
    ).toBe(false);
    expect(
      accountSchema.safeParse({ id: 'a', name: 'Profile', platform: 'youtube', secret: 'token' }).success,
    ).toBe(false);
  });
  it('preserves unavailable metrics as null and rejects negative counts', () => {
    expect(counts.parse({})).toMatchObject({ views: null, clicks: null });
    expect(counts.safeParse({ views: -1 }).success).toBe(false);
  });
  it('backs off failures and reduces calls for old content', () => {
    const now = 1800000000000;
    expect(nextPoll(now - 1000, now, 0) - now).toBe(900000);
    expect(nextPoll(now - 100 * 86400000, now, 0) - now).toBe(86400000);
    expect(nextPoll(now, now, 3) - now).toBe(3600000);
  });
  it('restricts public URLs and requires local relation identifiers', () => {
    expect(
      publicationSchema.safeParse({
        id: 'p',
        name: 'Name',
        contentId: 'c',
        accountId: 'a',
        publishedAt: 1,
        url: 'javascript:alert(1)',
      }).success,
    ).toBe(false);
    expect(
      publicationSchema.safeParse({ id: 'p', name: 'Name', contentId: '../other', accountId: 'a', publishedAt: 1 })
        .success,
    ).toBe(false);
  });
});
