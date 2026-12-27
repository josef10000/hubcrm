import { appendFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
const env = process.env;
for (const key of [
  'CLOUDFLARE_API_TOKEN',
  'CLOUDFLARE_ACCOUNT_ID',
  'ADMIN_PASSWORD',
  'MEDIA_KEY',
  'GDRIVE_CLIENT_ID',
  'GDRIVE_CLIENT_SECRET',
]) {
  if (!env[key]) throw Error('Falta configurar ' + key);
}
if (env.ADMIN_PASSWORD.length < 20 || env.MEDIA_KEY.length < 32 || env.ADMIN_PASSWORD === env.MEDIA_KEY)
  throw Error('Confira os comprimentos e use segredos diferentes');
if (!/^[a-f0-9]{32}$/.test(env.CLOUDFLARE_ACCOUNT_ID)) throw Error('Account ID inválido');
const name = 'hub-media-pilot';
async function api(path, body) {
  const response = await fetch(
    'https://api.cloudflare.com/client/v4/accounts/' + env.CLOUDFLARE_ACCOUNT_ID + path,
    {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + env.CLOUDFLARE_API_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  );
  const data = await response.json();
  if (!response.ok || !data.success) throw Error('Cloudflare ' + response.status + ' em ' + path);
  return data.result;
}
const current = (await api('/d1/database?name=' + name)).find((d) => d.name === name);
if (current && env.PILOT_DATABASE_ID !== current.uuid)
  throw Error('Banco já existe. Confira a propriedade e informe PILOT_DATABASE_ID antes de reutilizar.');
if (!current && env.PILOT_DATABASE_ID) throw Error('Banco não localizado. Confira a conta.');
const db = current || (await api('/d1/database', { name }));
if (!/^[a-f0-9-]{36}$/.test(db.uuid)) throw Error('D1 inválido');
appendFileSync('wrangler.toml', '\ndatabase_id = "' + db.uuid + '"\n');
appendFileSync(
  env.GITHUB_STEP_SUMMARY,
  'ID do D1 para a próxima execução de PILOT_DATABASE_ID — ' + db.uuid + '\n',
);
const file = join(env.RUNNER_TEMP, 'pilot-secrets.json');
try {
  writeFileSync(
    file,
    JSON.stringify(
      Object.fromEntries(
        ['ADMIN_PASSWORD', 'MEDIA_KEY', 'GDRIVE_CLIENT_ID', 'GDRIVE_CLIENT_SECRET', 'TMDB_API_KEY']
          .filter((k) => env[k])
          .map((k) => [k, env[k]]),
      ),
    ),
    { mode: 0o600, flag: 'wx' },
  );
  execFileSync('node_modules/.bin/wrangler', ['deploy', '--secrets-file', file, '--keep-vars'], {
    stdio: 'inherit',
  });
} finally {
  unlinkSync(file);
}
