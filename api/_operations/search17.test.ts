import { expect, it, vi } from 'vitest';
import { searchTitles } from './search17';
const env = {
  ...process.env,
  HUB_TITLE_SEARCH_ENABLED: 'true',
  HUB_TITLE_SEARCH_ORG: 'Org',
  HUB_TITLE_SEARCH_ORIGIN: 'https://search.example.org',
  HUB_TITLE_SEARCH_KEY: 'x'.repeat(48),
};
const body = { orgId: 'Org', reviewed: true, query: 'Projetos' };
it('requires explicit opt-in, reviewed query and exact organization before contacting the server', async () => {
  const fetcher = vi.fn();
  for (const test of [
    { ...body, reviewed: false },
    { ...body, query: 'token pessoal' },
    { ...body, orgId: 'org' },
    { ...body, filter: 'x' },
  ])
    await expect(searchTitles('Org', test, env, fetcher)).rejects.toThrow();
  for (const settings of [
    { ...env, HUB_TITLE_SEARCH_ENABLED: 'false' },
    { ...env, HUB_TITLE_SEARCH_ORIGIN: 'http://search.invalid' },
    { ...env, HUB_TITLE_SEARCH_ORG: 'other' },
  ])
    await expect(searchTitles('Org', body, settings, fetcher)).rejects.toThrow();
  expect(fetcher).not.toHaveBeenCalled();
});
it('uses the reviewed index only and drops private metadata', async () => {
  const record = { title: 'Plano', id: 'idea_a', kind: 'idea' };
  const fetcher = vi.fn(async (url, opts) => {
    expect(url.href).toBe('https://search.example.org/indexes/hub17_4f7267/search');
    expect(opts.redirect).toBe('error');
    expect(JSON.parse(opts.body)).toEqual({
      q: 'Projetos',
      limit: 15,
      attributesToRetrieve: ['id', 'kind', 'title'],
    });
    return Response.json({ hits: [{ ...record, extra: 'private' }], key: 'secret' });
  });
  expect(await searchTitles('Org', body, env, fetcher)).toEqual({ hits: [record] });
});
