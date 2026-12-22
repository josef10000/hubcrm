import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';
const safe = (id) => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(id);
const text = (t) =>
  typeof t === 'string' &&
  t.trim() &&
  t.length <= 180 &&
  !/[\x00-\x1F]|https?:|@|token|senha|secret|password|hubrt_|cfut_/i.test(t);
// A reviewed allowlist of titles only. No Firestore dump, credentials, memory or chat history.
export function documents(input) {
  if (!Array.isArray(input) || !input.length || input.length > 1000) throw Error('LIST');
  const keys = new Set();
  return input.map((row) => {
    if (
      !row ||
      !safe(row.id) ||
      !text(row.title) ||
      !['product', 'idea', 'project'].includes(row.kind) ||
      Object.keys(row).length !== 3
    )
      throw Error('ITEM');
    const id = row.kind + '_' + row.id;
    if (keys.has(id)) throw Error('DUPLICATE');
    keys.add(id);
    return { id, title: row.title.trim(), kind: row.kind };
  });
}
export async function execute(mode, org, query, send) {
  if (mode === 'health')
    return (await send('/health')).status === 'available' ? 'ready' : Promise.reject(Error('offline'));
  if (!safe(org)) throw Error('ORG');
  // Namespace includes uppercase/lowercase distinction via byte encoding.
  const path = '/indexes/hub17_' + Buffer.from(org).toString('hex');
  if (mode === 'find' && text(query)) {
    const { hits } = await send(path + '/search', {
      q: query,
      limit: 15,
      attributesToRetrieve: ['id', 'kind', 'title'],
    });
    return hits.map(({ title, id, kind }) => ({ title, id, kind }));
  }
  if (mode === 'issue-read-key') {
    const index = path.split('/').at(-1);
    const expiresAt = new Date(Date.now() + 90 * 86400000).toISOString();
    const result = await send('/keys', {
      actions: ['search'],
      indexes: [index],
      expiresAt,
      name: 'Hub 17 · consulta de títulos',
    });
    if (!result.key || !result.uid) throw Error('KEY');
    return { index, expiresAt, key: result.key, uid: result.uid };
  }
  let task;
  if (mode === 'upsert') task = await send(path + '/documents?primaryKey=id', documents(query));
  else if (
    mode === 'remove' &&
    typeof query === 'string' &&
    /^(product|idea|project)_[a-zA-Z0-9_-]{1,100}$/.test(query)
  )
    task = await send(path + '/documents/delete-batch', [query]);
  else throw Error('MODE');
  if (!Number.isInteger(task.taskUid)) throw Error('TASK');
  for (let i = 0; i < 30; i++) {
    const { status } = await send('/tasks/' + task.taskUid);
    if (status === 'succeeded') return status;
    if (!['processing', 'enqueued'].includes(status)) throw Error('TASK');
    await wait(400);
  }
  throw Error('TIMEOUT');
}
async function main() {
  const secret = (await readFile('/run/secrets/meili', 'utf8')).trim();
  const [, , mode, org, q] = process.argv;
  async function send(path, body) {
    const response = await fetch('http://search:7700' + path, {
      method: body ? 'POST' : 'GET',
      signal: AbortSignal.timeout(6000),
      headers: { authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' },
      redirect: 'error',
      body: body && JSON.stringify(body),
    });
    if (!response.ok) throw Error('SEARCH');
    return response.json();
  }
  let query = q;
  if (mode === 'upsert') {
    let raw = '';
    process.stdin.setEncoding('utf8');
    for await (const chunk of process.stdin) {
      raw += chunk;
      if (raw.length > 400000) throw Error('LIMIT');
    }
    query = JSON.parse(raw);
  }
  console.log(JSON.stringify(await execute(mode, org, query, send)));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch(() => {
    console.error('Revise o comando, os títulos, a chave e a disponibilidade do Meilisearch.');
    process.exitCode = 1;
  });
