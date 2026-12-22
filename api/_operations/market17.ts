import { marketFeed } from '../../src/shared/marketFeed17.js';
import { OperationsError } from './errors.js';
export async function marketSignals(org: string, env: NodeJS.ProcessEnv = process.env, request = fetch) {
  const url = env.HUB_MARKET_URL,
    key = env.HUB_MARKET_TOKEN;
  if (env.HUB_MARKET_ENABLED !== 'true' || env.HUB_MARKET_ORG !== org || !url || !key || key.length < 24)
    throw new OperationsError(503, 'disabled', 'Coleta de mercado desativada.');
  try {
    const endpoint = new URL(url);
    if (
      endpoint.protocol !== 'https:' ||
      endpoint.username ||
      endpoint.password ||
      endpoint.search ||
      endpoint.hash
    )
      throw Error();
    const result = await request(endpoint, {
      redirect: 'error',
      signal: AbortSignal.timeout(7000),
      headers: { Authorization: 'Bearer ' + key, Accept: 'application/json' },
    });
    if (!result.ok || !result.body) throw Error();
    const reader = result.body.getReader();
    const decoder = new TextDecoder();
    let size = 0,
      text = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 524288) {
        await reader.cancel();
        throw Error();
      }
      text += decoder.decode(value, { stream: true });
    }
    return { items: marketFeed.parse(JSON.parse(text + decoder.decode())) };
  } catch {
    throw new OperationsError(502, 'market_unavailable', 'Confira os dados e o acesso ao provedor de mercado.');
  }
}
