import { it, expect } from 'vitest';
import { linkInput, destinationFor, countClick } from './hubLinks';
it('validates destinations and maintains tracking across redirect', () => {
  for (const destination of ['javascript:alert(1)', 'http://site.test', 'https://user:pass@site.test'])
    expect(linkInput.safeParse({ title: 'Teste', destination }).success).toBe(false);
  const value = linkInput.parse({
    title: 'Teste',
    destination: 'https://site.test/a?x=1#oferta',
    source: 'tiktok',
    publicationId: 'publicação 1',
  });
  const url = new URL(destinationFor(value));
  expect(url.hash).toBe('#oferta');
  expect(url.searchParams.get('x')).toBe('1');
  expect(url.searchParams.get('utm_content')).toBe('publicação 1');
});
it('does not inflate counts for HEAD, preview or known crawlers', () => {
  expect(countClick('GET', 'Mozilla/5.0', '')).toBe(true);
  expect(countClick('HEAD', 'Mozilla/5.0', '')).toBe(false);
  expect(countClick('GET', 'TelegramBot', '')).toBe(false);
  expect(countClick('GET', 'Mozilla/5.0', 'prefetch')).toBe(false);
});
