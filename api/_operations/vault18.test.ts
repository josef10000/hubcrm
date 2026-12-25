import { randomBytes, randomUUID } from 'node:crypto';
import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { manage, executeVirtual } from './vault18';
import { root18 } from './access18';
import { invoke } from './providers18';
const rows = vi.hoisted(() => new Map<string, unknown>());
vi.mock('../_utils/firebase.js', () => {
  const pathRef = (path: string) => ({
    path,
    collection: (sub: string) => ({
      doc: (key: string = randomUUID()): ReturnType<typeof pathRef> => pathRef(path + '/' + sub + '/' + key),
    }),
  });
  const set = ({ path }: { path: string }, data: object, options?: { merge: boolean }) =>
    rows.set(path, structuredClone(options?.merge ? { ...Object(rows.get(path)), ...data } : data));
  return {
    db: {
      ...pathRef(''),
      runTransaction: (run: (tx: unknown) => Promise<unknown>) =>
        run({
          get: ({ path }: { path: string }) => ({ data: () => structuredClone(rows.get(path)) }),
          set,
          create: set,
          delete: ({ path }: { path: string }) => rows.delete(path),
        }),
    },
  };
});
vi.mock('./providers18', () => ({ reservation: () => 100, invoke: vi.fn(), testCredential: async () => true }));
const config = {
  name: 'Teste',
  project: '',
  kind: 'API Key',
  provider: 'openai',
  environment: 'test',
  budgetMicros: 150,
  expiresAt: 0,
  grants: [{ agentId: 'davinci', capabilities: ['chat'], budgetMicros: 150 }],
};
const secret = 'only-for-unit-tests';
const agent = '/organizations/hub/operationAgents/davinci';
const owner = (action: string, body: object = {}) =>
  manage('hub', 'owner', Math.floor(Date.now() / 1000), '', { action, ...body });
const call = (token: string, capability = 'chat') =>
  executeVirtual('hub', 'Bearer ' + token, { capability, input: {} });
async function setup() {
  const { id, version } = (await owner('create', { config, secret })).items[0];
  const ref = { id, version };
  const state = await owner('issue', {
    ...ref,
    name: 'API',
    agentId: 'davinci',
    capabilities: ['chat'],
    expiresAt: Date.now() + 3600000,
  });
  return { token: state.token!, ref };
}
beforeEach(() => {
  vi.stubEnv('HUB_OPERATIONS_ENCRYPTION_KEY', randomBytes(32).toString('base64'));
  rows.clear();
  rows.set(agent, { enabled: true });
  vi.mocked(invoke).mockReset().mockResolvedValue({ result: 'ok', costMicros: 40 });
});
afterEach(() => vi.unstubAllEnvs());
it('keeps originals and client tokens out of storage, list, audit and backups', async () => {
  const { token, ref } = await setup();
  const { backup } = await owner('backup', ref);
  const snapshot = JSON.stringify([[...rows], await owner('list'), backup]);
  expect(snapshot).not.toContain(secret);
  expect(snapshot).not.toContain(token);
  expect((await owner('restore', { backup })).items[0]).toMatchObject({ enabled: false, grants: [] });
  await expect(
    manage('other', 'owner', Math.floor(Date.now() / 1000), '', { action: 'restore', backup }),
  ).rejects.toThrow();
});
it('rejects stale sessions and missing passkey proofs', async () => {
  await expect(manage('hub', 'owner', 1, '', { action: 'list' })).rejects.toThrow();
  rows.set(root18('hub').path + '/access/owner', { id: 'registered' });
  await expect(owner('list')).rejects.toThrow();
});
it('rechecks identity, scope, signature, enabled agent and revocation', async () => {
  const { token } = await setup();
  await expect(call(token, 'models')).rejects.toThrow();
  await expect(call(token.slice(0, -2) + 'xx' + token.slice(-1))).rejects.toThrow();
  rows.set(agent, { enabled: false });
  await expect(call(token)).rejects.toThrow();
  rows.set(agent, { enabled: true });
  await owner('revoke', { id: token.split('.')[1] });
  await expect(call(token)).rejects.toThrow();
  expect(invoke).not.toHaveBeenCalled();
});
it('settles reservations and holds ambiguous costs', async () => {
  const { token } = await setup();
  await call(token);
  expect((await owner('list')).items[0].usedMicros).toBe(40);
  vi.mocked(invoke).mockRejectedValueOnce(new Error(secret));
  await expect(call(token)).rejects.toMatchObject({ status: 502 });
  await expect(call(token)).rejects.toMatchObject({ status: 429 });
  expect((await owner('list')).items[0].usedMicros).toBe(140);
});
it('blocks parallel overcommit while a provider is running', async () => {
  const { token } = await setup();
  vi.mocked(invoke).mockImplementationOnce(async () => {
    await expect(call(token)).rejects.toMatchObject({ status: 429 });
    return { result: 'ok', costMicros: 40 };
  });
  await call(token);
  expect(invoke).toHaveBeenCalledTimes(1);
});
it.each(['rotate', 'disable', 'delete', 'update', 'lock'])('invalidates clients after %s', async (action) => {
  const { token, ref } = await setup();
  await owner(action, { ...ref, secret: 'new-test-value', config });
  if (action === 'lock') await owner('unlock');
  await expect(call(token)).rejects.toThrow();
  expect((await owner('list')).keys[0].revoked).toBe(true);
});
it('restores a portable backup under another master and organization without granting access', async () => {
  const { ref, token } = await setup();
  const passphrase = randomBytes(24).toString('hex');
  const { backup } = await owner('portable-export', { ...ref, passphrase });
  expect(backup).toMatch(/^hub-portable-v1\./);
  const snapshot = JSON.stringify([[...rows], backup, await owner('list')]);
  for (const value of [secret, token, passphrase]) expect(snapshot).not.toContain(value);
  vi.stubEnv('HUB_OPERATIONS_ENCRYPTION_KEY', randomBytes(32).toString('base64'));
  const result = await manage('new-org', 'owner', Math.floor(Date.now() / 1000), '', {
    action: 'portable-restore',
    passphrase,
    backup,
  });
  expect(result.items[0]).toMatchObject({ enabled: false, grants: [], provider: 'openai', version: 1 });
  expect(result.items[0].id).not.toBe(ref.id);
  expect(result.keys).toEqual([]);
  expect(JSON.stringify([result, [...rows]])).not.toContain(secret);
});
it('rejects weak passwords, unknown formats, modified files, wrong passwords and emergency exports', async () => {
  const { ref } = await setup();
  const passphrase = randomBytes(24).toString('hex');
  await expect(owner('portable-export', { ...ref, passphrase: 'x'.repeat(24) })).rejects.toMatchObject({
    status: 400,
  });
  const { backup } = await owner('portable-export', { ...ref, passphrase });
  const changed =
    backup!.slice(0, -6) + (backup!.charAt(backup!.length - 6) === 'A' ? 'B' : 'A') + backup!.slice(-5);
  for (const file of [changed, backup!.replace('v1', 'v2'), 'bad'])
    await expect(owner('portable-restore', { backup: file, passphrase })).rejects.toMatchObject({
      status: 400,
    });
  await expect(owner('portable-restore', { backup, passphrase: passphrase + 'x' })).rejects.toMatchObject({
    status: 400,
  });
  expect((await owner('list')).items).toHaveLength(1);
  await owner('lock');
  await expect(owner('portable-export', { ...ref, passphrase })).rejects.toMatchObject({ status: 403 });
});

it('requests a passkey only for its registered owner after fresh login and never accepts an invalid proof', async () => {
  const time = Math.floor(Date.now() / 1000);
  rows.set(root18('hub').path + '/access/owner', {
    uid: 'owner',
    id: 'registered',
    until: Date.now() + 120000,
    login: time,
    hash: 'invalid',
  });
  await expect(manage('hub', 'owner', time, '', { action: 'list' })).rejects.toMatchObject({
    status: 428,
    code: 'passkey_required',
  });
  await expect(manage('hub', 'owner', time, 'wrong', { action: 'list' })).rejects.toMatchObject({
    status: 403,
  });
  await expect(manage('hub', 'owner', time - 360, '', { action: 'list' })).rejects.toMatchObject({
    status: 403,
  });
});

it('routes a scoped virtual key through the actual provider adapter without forwarding that key', async () => {
  const real = await vi.importActual<typeof import('./providers18')>('./providers18');
  const request = { model: 'gpt-4.1-mini', messages: [{ role: 'user', content: 'Olá' }], max_tokens: 20 };
  const network = vi.fn<typeof fetch>(async () => Response.json({
    model: request.model + '-2025-04-14',
    choices: [{ message: { role: 'assistant', content: 'Oi' }, finish_reason: 'stop' }],
    usage: { prompt_tokens: 10, completion_tokens: 5 },
  }));
  vi.stubGlobal('fetch',network);
  try {
    const direct = await real.invoke(config.provider,'chat',secret,request);
    const {token} = await setup();
    vi.mocked(invoke).mockImplementationOnce(real.invoke);
    const throughVault = await executeVirtual('hub','Bearer '+token,{capability:'chat',input:request});
    expect(throughVault).toEqual(direct);
    expect(network).toHaveBeenCalledTimes(2);
    for (const [url,options] of network.mock.calls) {
      expect(url).toBe('https://api.openai.com/v1/chat/completions');
      expect(new Headers(options?.headers).get('authorization')==='Bearer '+secret).toBe(true);
      expect(JSON.stringify(options).includes(token)).toBe(false);
      expect(options?.body).toEqual(network.mock.calls[0][1]?.body);
    }
    await expect(executeVirtual('other','Bearer '+token,{capability:'chat',input:request})).rejects.toThrow();
    expect(network).toHaveBeenCalledTimes(2);
  } finally { vi.unstubAllGlobals(); }
});
