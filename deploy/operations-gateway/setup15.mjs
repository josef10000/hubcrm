import { readFile, writeFile, lstat } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { pathToFileURL } from 'node:url';
import { readConfig, CONTRACT_VERSION } from './config.mjs';
import { createHubClient } from './hub-client.mjs';

export function preflight(env) {
  const config = readConfig(env);
  const host = new URL(config.hubUrl);
  if (
    !env.HUB_URL ||
    host.protocol !== 'https:' ||
    host.hostname === 'example.com' ||
    /\.(invalid|example|test|example.com)$/.test(host.hostname) ||
    config.orgId.startsWith('replace-') ||
    env.HUB_MEMORY_ADMIN_TOKEN ||
    env.HUB_MEMORY_WRITE_TOKEN ||
    config.enableCodingTools ||
    config.enableGrowthPublishing ||
    config.enableTelegram ||
    config.port !== 8787 ||
    env.HUB_DATA_DIR !== '/data'
  )
    throw Error('Unsafe staging configuration');
  if (
    env.HUB_MEMORY_ENABLED === 'true' &&
    (!/^[\w-]{1,128}$/.test(env.HUB_MEMORY_OWNER_UID || '') ||
      !/^[\w-]{1,80}(,[\w-]{1,80}){0,19}$/.test(env.HUB_MEMORY_AGENTS || '') ||
      !env.HUB_MEMORY_READ_TOKEN ||
      env.HUB_MEMORY_READ_TOKEN.length < 24 ||
      env.HUB_MEMORY_READ_TOKEN === config.token)
  )
    throw Error('Reader required');
  return config;
}
export async function pairing(config, hub = createHubClient(config)) {
  const remote = await hub('runtime-config');
  if (
    remote.contractVersion !== CONTRACT_VERSION ||
    remote.policy?.paused !== true ||
    !Array.isArray(remote.agents)
  )
    throw Error('Pause required');
  return { contract: CONTRACT_VERSION, paused: true, agents: remote.agents.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [, , mode = 'check', url, org, uid] = process.argv;
    const file = new URL('.env', import.meta.url);
    if (mode === 'init') {
      if (
        !/^https:\/\/[a-zA-Z0-9.-]+(:[0-9]+)?$/.test(url) ||
        !/^[-\w]{1,80}$/.test(org) ||
        !/^[-\w]{1,128}$/.test(uid)
      )
        throw Error();
      const token = await readFileFromPipe();
      const text = (await readFile(new URL('.env.example', import.meta.url), 'utf8'))
        .replace(/^HUB_URL=.*/m, 'HUB_URL=' + url)
        .replace(/^HUB_ORG_ID=.*/m, 'HUB_ORG_ID=' + org)
        .replace(/^HUB_MEMORY_OWNER_UID=.*/m, 'HUB_MEMORY_OWNER_UID=' + uid)
        .replace(/^HUB_GATEWAY_TOKEN=.*/m, 'HUB_GATEWAY_TOKEN=' + token);
      preflight(parseEnv(text));
      await writeFile(file, text, { flag: 'wx', mode: 0o600 });
    }
    const stat = await lstat(file);
    if (!stat.isFile() || stat.mode & 0o077) throw Error();
    const local = parseEnv(await readFile(file, 'utf8'));
    const config = preflight(local);
    if (process.env.HUB_MEMORY_ADMIN_TOKEN && [local.HUB_MEMORY_READ_TOKEN,config.token].includes(process.env.HUB_MEMORY_ADMIN_TOKEN)) throw Error();
    if (mode === 'pair') console.log(await pairing(config));
    else if (['check', 'init'].includes(mode))
      console.log('Configuração local válida. Nenhum serviço iniciado.');
    else throw Error();
  } catch {
    console.error(
      'Preparação recusada. Confira parâmetros, arquivo .env privado, token, contrato e pausa global.',
    );
    process.exitCode = 1;
  }
}
async function readFileFromPipe() {
  let token = '';
  for await (const chunk of process.stdin) {
    token += chunk;
    if (token.length > 100) throw Error();
  }
  if (!/^hubrt_[a-f0-9]{64}$/.test(token.trim())) throw Error();
  return token.trim();
}
