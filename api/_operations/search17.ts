import { z } from 'zod';
import { OperationsError, parseInput } from './errors.js';
const text = z
  .string()
  .trim()
  .min(2)
  .max(180)
  .refine((t) => !/[\x00-\x1F]|https?:|@|token|senha|secret|password|hubrt_|cfut_/i.test(t));
const input = z.object({ orgId: z.string(), reviewed: z.literal(true), query: text }).strict();
const hits = z.object({
  hits: z
    .array(
      z.object({
        id: z.string().regex(/^(product|idea|project)_[a-zA-Z0-9_-]{1,100}$/),
        kind: z.enum(['idea', 'project', 'product']),
        title: z.string().trim().min(1).max(180),
      }),
    )
    .max(15),
});
export async function searchTitles(
  org: string,
  body: Record<string, unknown>,
  env: NodeJS.ProcessEnv = process.env,
  request = fetch,
) {
  const data = parseInput(input, body);
  const key = env.HUB_TITLE_SEARCH_KEY;
  const origin = env.HUB_TITLE_SEARCH_ORIGIN;
  if (
    env.HUB_TITLE_SEARCH_ENABLED !== 'true' ||
    org !== env.HUB_TITLE_SEARCH_ORG ||
    org !== data.orgId ||
    !/^[a-zA-Z0-9_-]{1,100}$/.test(org) ||
    !origin ||
    !key ||
    !/^\w{24,128}$/.test(key)
  )
    throw new OperationsError(
      503,
      'disabled',
      'A pesquisa remota ainda não foi ativada para esta organização.',
    );
  try {
    const endpoint = new URL(origin);
    if (endpoint.protocol !== 'https:' || endpoint.origin !== origin) throw Error();
    endpoint.pathname = '/indexes/hub17_' + Buffer.from(org).toString('hex') + '/search';
    const result = await request(endpoint, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: data.query, limit: 15, attributesToRetrieve: ['id', 'kind', 'title'] }),
    });
    if (!result.ok) throw Error();
    const raw = await result.text();
    if (raw.length > 40000) throw Error();
    return hits.parse(JSON.parse(raw));
  } catch {
    throw new OperationsError(
      502,
      'unavailable',
      'Pesquisa indisponível. Confira o serviço e a validade da chave na VPS.',
    );
  }
}
