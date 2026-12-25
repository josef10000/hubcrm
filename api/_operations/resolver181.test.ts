import { randomBytes, randomUUID } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  env181,
  resolve181,
  migration181,
  initialMigration181,
  infrastructureRef,
  serviceSecret,
  type Entry181,
} from './resolver181';
import { probe181 } from './probes181';
const rows = vi.hoisted(() => new Map<string, unknown>());
vi.mock('./probes181.js', () => ({ probe181: vi.fn() }));
vi.mock('../_utils/firebase.js', () => {
  const ref = (path: string) => ({
    path,
    get: async () => ({ docs: [], data: () => structuredClone(rows.get(path)) }),
    collection: (sub: string) => ({
      ...{ get: async () => ({ docs: [] }) },
      doc: (id = randomUUID() as string): ReturnType<typeof ref> => ref(path + '/' + sub + '/' + id),
    }),
  });
  const set = ({ path }: { path: string }, data: object) => rows.set(path, structuredClone(data));
  return {
    db: {
      ...ref(''),
      runTransaction: (run: (tx: unknown) => Promise<unknown>) =>
        run({
          set,
          create: set,
          get: ({ path }: { path: string }) => ({ data: () => structuredClone(rows.get(path)) }),
        }),
    },
  };
});
const fake = 'example-only-asaas';
const call = (action: string, version = 0, other: object = {}) =>
  migration181('hub', 'owner', Math.floor(Date.now() / 1000), '', { id: 'asaas', version, action, ...other });
function state() {
  return (rows.get(infrastructureRef().path) as { entries: Record<string, Entry181> }).entries;
}
beforeEach(() => {
  rows.clear();
  vi.stubEnv('HUB_OPERATIONS_ENCRYPTION_KEY', randomBytes(32).toString('base64'));
  vi.stubEnv('ASAAS_API_KEY', fake);
  vi.stubEnv('CodexD1Vercel', 'd1-test-only');
  vi.stubEnv('HubCrm', 'weather-example');
  vi.mocked(probe181).mockReset().mockResolvedValue(true);
});
afterEach(() => vi.unstubAllEnvs());
it('stages encrypted copies without sending values, hashes or ciphertext to the UI', async () => {
  const snapshot = await call('inventory');
  expect(JSON.stringify([...rows])).not.toContain(fake);
  expect(JSON.stringify(snapshot)).not.toMatch(/example-only|sealed|hash/);
  expect(await serviceSecret('asaas')).toBe(fake);
  await expect(call('activate', 1)).rejects.toThrow();
  await expect(call('import', 0, { id: 'd1' })).rejects.toThrow();
  await expect(call('import', 0, { id: 'FIREBASE_SERVICE_ACCOUNT' })).rejects.toThrow();
});
it('migrates matching, approved copies once only and keeps review services separate', async () => {
  await initialMigration181();
  expect(state().asaas.mode).toBe('dual');
  expect(state().d1).toBeUndefined();
  expect(state().hubcrm).toBeUndefined();
  expect(probe181).not.toHaveBeenCalledWith('d1', expect.anything());
  expect(probe181).not.toHaveBeenCalledWith('hubcrm', expect.anything());
  await call('rollback', 2);
  await initialMigration181();
  expect(state().asaas.mode).toBe('environment');
});
it('does not promote failures or overwritten copies', async () => {
  vi.mocked(probe181).mockResolvedValue(false);
  await initialMigration181();
  expect(state().asaas.mode).toBe('environment');
  expect(state().asaas.valid).toBe(false);
  await call('rotate', 2, { value: 'rotated-test-value' });
  await initialMigration181();
  expect(await serviceSecret('asaas')).toBe(fake);
  await expect(call('activate', 3)).rejects.toThrow();
});
it('falls back only to matched values and never bypasses revocation or expiry', async () => {
  await initialMigration181();
  const e = state().asaas;
  e.active!.sealed = 'damaged';
  expect(resolve181('asaas', e, false, fake)).toEqual({ value: fake, fallback: true });
  expect(() => resolve181('asaas', e, false, 'different')).toThrow();
  expect(() => resolve181('asaas', e, true, fake)).toThrow();
  expect(() => resolve181('asaas', { ...e, blocked: true }, false, fake)).toThrow();
  expect(() => resolve181('asaas', { ...e, mode: 'vault' }, false, fake)).toThrow();
  e.active!.expires = Date.now() - 1;
  expect(() => resolve181('asaas', e, false, fake)).toThrow();
});
it('rotation waits for verification and never restores the previous key after activation', async () => {
  await initialMigration181();
  await call('rotate', 2, { value: 'rotated-test-only' });
  expect(await serviceSecret('asaas')).toBe(fake);
  await call('verify', 3);
  await expect(call('activate', 3)).rejects.toThrow();
  await call('activate', 4);
  expect(await serviceSecret('asaas')).toBe('rotated-test-only');
  await expect(call('rollback', 5)).rejects.toThrow();
  await call('pause', 5);
  await expect(serviceSecret('asaas')).rejects.toThrow();
});
it('retains legacy alias precedence and requires complete R2 pairs', () => {
  vi.stubEnv('BRAPI_API_KEY', 'previous');
  vi.stubEnv('BRAPI_TOKEN', 'preferred');
  expect(env181('brapi')).toBe('preferred');
  vi.stubEnv('R2_ACCESS_KEY_ID', 'sample');
  vi.stubEnv('R2_SECRET_ACCESS_KEY', '');
  expect(env181('r2')).toBe('');
  vi.stubEnv('R2_SECRET_ACCESS_KEY', 'second');
  expect(JSON.parse(env181('r2'))).toEqual(['sample', 'second']);
});

it('sends the identical Asaas request through environment, dual and vault-only, then blocks access on pause', async () => {
  const {asaasRequest} = await import('../_utils/asaas');
  const network = vi.fn<typeof fetch>(async () => Response.json({data:[],totalCount:0}));
  vi.stubGlobal('fetch',network);
  try {
    const read = () => asaasRequest('/customers?limit=1','GET');
    const baseline = await read();
    await call('inventory');
    await call('verify',1);
    await call('activate',2);
    expect(state().asaas.mode).toBe('dual');
    expect(await read()).toEqual(baseline);
    await call('finish',3);
    vi.stubEnv('ASAAS_API_KEY','');
    expect(state().asaas.mode).toBe('vault');
    expect(await read()).toEqual(baseline);
    await call('pause',4);
    await expect(read()).rejects.toThrow();
    expect(network).toHaveBeenCalledTimes(3);
    for (const [url,options] of network.mock.calls) {
      expect(url).toBe('https://api.asaas.com/v3/customers?limit=1');
      expect(options?.method).toBe('GET');
      expect(new Headers(options?.headers).get('access_token')===fake).toBe(true);
    }
  } finally {vi.unstubAllGlobals()}
});
