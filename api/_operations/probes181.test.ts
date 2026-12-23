import { afterEach, beforeEach, it, expect, vi } from 'vitest';
import { probe181 } from './probes181';
const network = vi.fn<typeof fetch>();
const { send, destroy } = vi.hoisted(() => ({ send: vi.fn(), destroy: vi.fn() }));
vi.mock('@aws-sdk/client-s3', () => ({
  HeadBucketCommand: class {
    constructor(public input: object) {}
  },
  S3Client: class {
    send = send;
    destroy = destroy;
  },
}));
const database = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const fake = 'test-value-only';
const pair = JSON.stringify([fake, fake]);
beforeEach(() => {
  vi.stubGlobal('fetch', network);
  vi.stubEnv('HUB_JOURNEY_D1_ACCOUNT_ID', '');
  vi.stubEnv('HUB_JOURNEY_D1_DATABASE_ID', database);
  vi.stubEnv('R2_ACCOUNT_ID', 'a'.repeat(32));
  vi.stubEnv('R2_BUCKET_NAME', 'private-bucket');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
it.each([
  ['asaas', 'api.asaas.com', { balance: 0 }],
  ['brapi', 'brapi.dev', { results: [{ symbol: 'WEGE3', data: { regularMarketPrice: 10 } }] }],
  ['hubcrm', 'api.openweathermap.org', { cod: 200, main: { temp: 20 } }],
  ['youtube', 'www.googleapis.com', { kind: 'youtube#i18nRegionListResponse' }],
  ['resend', 'api.resend.com', { object: 'list', data: [] }],
  ['uptime', 'api.uptimerobot.com', { stat: 'ok', monitors: [] }],
  ['d1', 'api.cloudflare.com', { success: true, result: { uuid: database } }],
] as const)('checks %s on its own host and only returns a boolean', async (provider, host, data) => {
  network.mockResolvedValueOnce(Response.json(data));
  expect(await probe181(provider, fake)).toBe(true);
  const [url, opts] = network.mock.calls[0];
  const target = new URL(String(url));
  expect(target.origin).toBe('https://' + host);
  expect(target.href.includes(fake)).toBe(provider === 'hubcrm');
  expect(opts).toMatchObject({
    method: provider === 'uptime' ? 'POST' : 'GET',
    redirect: 'error',
    cache: 'no-store',
    signal: expect.any(AbortSignal),
  });
  if (provider === 'uptime') expect(target.pathname).toBe('/v2/getMonitors');
  network.mockResolvedValueOnce(Response.json(data, { status: 403 }));
  expect(await probe181(provider, fake)).toBe(false);
  network.mockResolvedValueOnce(Response.json({ success: false, error: fake }));
  expect(await probe181(provider, fake)).toBe(false);
  network.mockRejectedValueOnce(new Error(fake));
  expect(await probe181(provider, fake)).toBe(false);
});
it('only inspects bucket headers and releases the client on success or failure', async () => {
  send.mockResolvedValueOnce({ $metadata: { httpStatusCode: 200 } }).mockRejectedValueOnce(new Error(fake));
  expect(await probe181('r2', pair)).toBe(true);
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({ input: { Bucket: 'private-bucket' } }),
    expect.objectContaining({ abortSignal: expect.any(AbortSignal) }),
  );
  expect(await probe181('r2', pair)).toBe(false);
  expect(destroy).toHaveBeenCalledTimes(2);
});
it('fails closed for unexpected keys, orgs, hosts or credential shapes', async () => {
  vi.stubEnv('R2_ACCOUNT_ID', 'bad/path');
  for (const id of ['https://example.org', 'd1', 'r2', 'constructor', 'unknown']) {
    expect(await probe181(id, id === 'r2' ? pair : fake)).toBe(false);
  }
  expect(await probe181('asaas', fake + '\r\nheader')).toBe(false);
  expect(network).not.toHaveBeenCalled();
  expect(send).not.toHaveBeenCalled();
});
