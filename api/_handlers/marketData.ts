import { serviceSecret } from '../_operations/resolver181.js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import fetch from 'node-fetch';
import { db } from '../_utils/firebase.js';
import { verifyAuth } from '../_utils/authMiddleware.js';

// Free plan: 1,000/month. At most three UTC buckets in a 31-day provider cycle.
export const MONTHLY_MARKET_LIMIT = 250;
const QUOTE_CACHE_MS = 30 * 60 * 1000;
type Row = Record<string, unknown>;
const object = (value: unknown): Row => value && typeof value === 'object' ? value as Row : {};
const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? value : null;
const text = (value: unknown) => typeof value === 'string' ? value.slice(0, 100) : '';
const tickerPattern = /^[A-Z0-9.]{1,12}$/;

export function retrySeconds(value: string | null, now: number) {
  if (!value) return 60;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.max(1, Math.ceil(seconds));
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(1, Math.ceil((date - now) / 1000)) : 60;
}

async function reserveRequest(now: number) {
  const month = new Date(now).toISOString().slice(0, 7);
  const ref = db.collection('marketQuoteUsage').doc(month);
  return db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    const count = Number(snapshot.data()?.count ?? 0);
    if (!Number.isFinite(count) || count >= MONTHLY_MARKET_LIMIT) return false;
    transaction.set(ref, { count: count + 1, limit: MONTHLY_MARKET_LIMIT, month, updatedAtMs: now });
    return true;
  });
}

async function requestProvider(path: string, res: VercelResponse, now: number): Promise<Row | undefined> {
  // The user-facing contract is BRAPI_TOKEN. Legacy deployments can migrate without downtime.
  const key = await serviceSecret('brapi');
  if (!key) { res.status(503).json({ error: 'Configure BRAPI_TOKEN nas variáveis de ambiente do servidor.' }); return; }
  const cooldown = db.collection('marketProviderState').doc('brapi');
  const blockedUntil = Number((await cooldown.get()).data()?.blockedUntilMs ?? 0);
  if (blockedUntil > now) {
    const seconds = Math.ceil((blockedUntil - now) / 1000);
    res.setHeader('Retry-After', String(seconds));
    res.status(429).json({ error: `A fonte pediu uma pausa. Tente novamente em ${seconds} segundos.`, retryAfterSeconds: seconds }); return;
  }
  if (!await reserveRequest(now)) { res.status(429).json({ error: 'Limite mensal interno atingido. Novas consultas serão liberadas no próximo mês.' }); return; }
  let response;
  try {
    response = await fetch(`https://brapi.dev/api/v2/${path}`, { headers: { Authorization: `Bearer ${key}` }, timeout: 12_000 } as Parameters<typeof fetch>[1]);
  } catch {
    res.status(502).json({ error: 'A fonte de cotações está indisponível. Tente novamente mais tarde.' }); return;
  }
  if (!response.ok) {
    if (response.status === 429) {
      const seconds = retrySeconds(response.headers.get('Retry-After'), now);
      await cooldown.set({ blockedUntilMs: now + seconds * 1000 });
      res.setHeader('Retry-After', String(seconds));
      res.status(429).json({ error: `Limite da fonte atingido. Aguarde ${seconds} segundos antes de consultar.`, retryAfterSeconds: seconds });
    } else if (response.status === 401) {
      // Do not return a Hub-auth 401: authFetch would retry a rejected provider token.
      res.status(502).json({ error: 'A brapi recusou o token. Confira BRAPI_TOKEN no servidor.', providerStatus: 401 });
    } else if (response.status === 404) res.status(404).json({ error: 'Ativo não encontrado na fonte.', providerStatus: 404 });
    else if (response.status === 403) res.status(403).json({ error: 'O plano da brapi não inclui esta consulta.', providerStatus: 403 });
    else res.status(502).json({ error: 'A fonte não retornou os dados solicitados.', providerStatus: response.status });
    return;
  }
  try { return object(await response.json()); }
  catch { res.status(502).json({ error: 'A fonte retornou uma resposta inválida.' }); return; }
}

function fresh(value: FirebaseFirestore.DocumentData | undefined, now: number, duration: number) {
  return value && typeof value.updatedAtMs === 'number' && now - value.updatedAtMs >= 0 && now - value.updatedAtMs < duration;
}

export async function handleMarketQuote(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método não permitido.' });
  if (!await verifyAuth(req, res)) return;
  const input = req.query.symbols ?? req.query.ticker;
  const symbols = typeof input === 'string' ? [...new Set(input.toUpperCase().split(',').map(s => s.trim()))] : [];
  if (!symbols.length || symbols.length > 20 || symbols.some(s => !tickerPattern.test(s))) return res.status(400).json({ error: 'Informe de 1 a 20 tickers válidos da B3.' });
  const now = Date.now(); const results: Row[] = []; const missing: string[] = [];
  for (const ticker of symbols) {
    const cached = (await db.collection('marketQuoteCache').doc(ticker).get()).data();
    if (fresh(cached, now, QUOTE_CACHE_MS)) results.push({ ticker, name: cached!.name || ticker, priceCents: cached!.priceCents, changePercent: cached!.changePercent ?? null, updatedAt: cached!.updatedAt, cached: true });
    else missing.push(ticker);
  }
  // Free account supports one symbol. Larger batches require an explicitly configured plan.
  const batchSize = Math.max(1, Math.min(20, Math.floor(Number(process.env.BRAPI_BATCH_SIZE) || 1)));
  for (let offset = 0; offset < missing.length; offset += batchSize) {
    const batch = missing.slice(offset, offset + batchSize);
    const body = await requestProvider(`stocks/quote?symbols=${encodeURIComponent(batch.join(','))}`, res, now);
    if (!body) return;
    if (!Array.isArray(body.results)) return res.status(502).json({ error: 'A fonte retornou cotações inválidas.' });
    for (const ticker of batch) {
      const item = object(body.results.find(v => object(v).requestedSymbol === ticker || object(v).symbol === ticker));
      const quote = object(item.data); const price = number(quote.regularMarketPrice);
      if (price === null || price <= 0) { results.push({ ticker, error: 'Cotação indisponível para este ativo.' }); continue; }
      const result = { ticker, name: text(quote.longName || quote.shortName) || ticker, priceCents: Math.round(price * 100), changePercent: number(quote.regularMarketChangePercent), updatedAt: text(quote.regularMarketTime) || new Date(now).toISOString() };
      await db.collection('marketQuoteCache').doc(ticker).set({ ...result, updatedAtMs: now, source: 'brapi-v2' });
      results.push({ ...result, cached: false });
    }
  }
  if (symbols.length === 1 && !req.query.symbols) {
    const result = results[0];
    if (result?.error) return res.status(404).json({ error: result.error });
    return res.status(200).json(result);
  }
  return res.status(200).json({ results: symbols.map(symbol => results.find(r => r.ticker === symbol)), requestedAt: new Date(now).toISOString() });
}
