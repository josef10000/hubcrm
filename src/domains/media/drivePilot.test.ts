import { afterEach, expect, it, vi } from 'vitest';
import { inspectPilot, pilotOrigin } from './pilotConnection';
it('aceita apenas o domínio exato do cinema', () => {
  const site = 'https://filmes.hubsymples.com.br';
  expect(pilotOrigin(site)).toBe(site);
  expect(pilotOrigin(site + '.example.com')).toBe('');
});
const origin = 'https://hub-media-pilot.test.workers.dev';
afterEach(() => vi.unstubAllGlobals());
it('restringe o endereço do piloto e rejeita tokens', () => {
  expect(pilotOrigin(origin + '/')).toBe(origin);
  for (const v of [
    origin + '/setup',
    origin + '?secret=test',
    origin + '.example.org',
    origin.replace('https', 'http'),
    origin.replace('//', '//user@'),
  ])
    expect(pilotOrigin(v)).toBe('');
});
it('valida a identidade e consulta sem sessão do Hub', async () => {
  const fake = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ service: 'hub-media-2', database: true, drive: false, tmdb: false }),
    )
    .mockResolvedValueOnce(Response.json({}));
  vi.stubGlobal('fetch', fake);
  expect(await inspectPilot(origin)).toEqual({ drive: false, tmdb: false });
  expect(fake).toHaveBeenCalledWith(
    origin + '/hub-media/health',
    expect.objectContaining({ credentials: 'omit', redirect: 'error' }),
  );
  await expect(inspectPilot(origin)).rejects.toThrow();
});
