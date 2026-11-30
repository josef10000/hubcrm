import { beforeEach, describe, expect, it, vi } from 'vitest';
const { documents, fetchMock } = vi.hoisted(() => ({ documents: new Map<string, any>(), fetchMock: vi.fn() }));
vi.mock('node-fetch', () => ({ default: fetchMock }));
vi.mock('../_utils/authMiddleware.js', () => ({ verifyAuth: vi.fn(async () => 'owner') }));
vi.mock('../_utils/firebase.js', () => ({ db: {
  collection: (name: string) => ({ doc: (id: string) => ({
    key: `${name}/${id}`,
    get: async () => ({ data: () => documents.get(`${name}/${id}`) }),
    set: async (value: unknown) => { documents.set(`${name}/${id}`, value); },
  }) }),
  runTransaction: async (callback: any) => callback({
    get: (ref: any) => ref.get(), set: (ref: any, value: unknown) => documents.set(ref.key, value),
  }),
} }));
import { handleMarketQuote, MONTHLY_MARKET_LIMIT, retrySeconds } from '../_handlers/marketData';
const res = () => {
  const value: any = { statusCode: 200, body: null, headers: {} };
  value.status = (status: number) => { value.statusCode = status; return value; };
  value.json = (body: unknown) => { value.body = body; return value; };
  value.setHeader = (key: string, v: string) => { value.headers[key] = v; };
  return value;
};
const request = (query: Record<string, string>) => ({ method: 'GET', query }) as any;
const success = (results: unknown[]) => ({ ok: true, json: async () => ({ results }) });
const quote = (symbol: string, price: number | null = 40) => ({ requestedSymbol: symbol, symbol, data: { longName: symbol + ' Company', regularMarketPrice: price, regularMarketChangePercent: null } });

beforeEach(() => { documents.clear(); fetchMock.mockReset(); vi.stubEnv('BRAPI_TOKEN', 'private-test-key'); vi.stubEnv('BRAPI_BATCH_SIZE', '1'); });
describe('brapi v2', () => {
  it('batches symbols on the supported plan and serves the second request from shared cache', async () => {
    vi.stubEnv('BRAPI_BATCH_SIZE', '2');
    fetchMock.mockResolvedValue(success([quote('PETR4'), quote('VALE3', 50)]));
    const first = res(); await handleMarketQuote(request({ symbols: 'PETR4,VALE3' }), first);
    expect(first.statusCode).toBe(200);
    expect(first.body.results.map((q: any) => q.priceCents)).toEqual([4000, 5000]);
    expect(first.body.results[0].changePercent).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith('https://brapi.dev/api/v2/stocks/quote?symbols=PETR4%2CVALE3', expect.objectContaining({ headers: { Authorization: 'Bearer private-test-key' } }));
    const cached = res(); await handleMarketQuote(request({ symbols: 'PETR4,VALE3' }), cached);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(cached.body.results.every((q: any) => q.cached)).toBe(true);
    expect(JSON.stringify(first.body)).not.toContain('private-test-key');
  });
  it('uses one symbol per provider request on the free plan', async () => {
    fetchMock.mockResolvedValueOnce(success([quote('PETR4')])).mockResolvedValueOnce(success([quote('VALE3')]));
    await handleMarketQuote(request({ symbols: 'PETR4,VALE3' }), res());
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain('symbols=PETR4');
    expect(fetchMock.mock.calls[1][0]).toContain('symbols=VALE3');
  });
  it('does not invent a zero price for a null quote', async () => {
    fetchMock.mockResolvedValue(success([quote('PETR4', null)]));
    const response = res(); await handleMarketQuote(request({ ticker: 'PETR4' }), response);
    expect(response.statusCode).toBe(404);
    expect(documents.has('marketQuoteCache/PETR4')).toBe(false);
  });
  it.each([401, 404])('handles provider status %i without retrying or exposing its body', async status => {
    fetchMock.mockResolvedValue({ ok: false, status });
    const response = res(); await handleMarketQuote(request({ ticker: 'PETR4' }), response);
    expect(response.statusCode).toBe(status === 401 ? 502 : 404);
    expect(response.body.providerStatus).toBe(status);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it('honors Retry-After and blocks all subsequent provider calls during the pause', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 429, headers: { get: () => '120' } });
    const first = res(); await handleMarketQuote(request({ ticker: 'PETR4' }), first);
    expect(first.statusCode).toBe(429); expect(first.headers['Retry-After']).toBe('120');
    const next = res(); await handleMarketQuote(request({ ticker: 'VALE3' }), next);
    expect(next.statusCode).toBe(429); expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(retrySeconds(new Date(Date.now() + 60000).toUTCString(), Date.now())).toBeGreaterThan(58);
  });
  it('enforces the conservative monthly quote budget', async () => {
    documents.set(`marketQuoteUsage/${new Date().toISOString().slice(0, 7)}`, { count: MONTHLY_MARKET_LIMIT });
    const response = res(); await handleMarketQuote(request({ ticker: 'PETR4' }), response);
    expect(MONTHLY_MARKET_LIMIT * 3).toBeLessThan(1000);
    expect(response.statusCode).toBe(429); expect(fetchMock).not.toHaveBeenCalled();
  });
});
