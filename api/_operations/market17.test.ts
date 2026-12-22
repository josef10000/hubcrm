import { test, expect, vi } from 'vitest';
import { marketSignals } from './market17';
const env = {
  HUB_MARKET_ENABLED: 'true',
  HUB_MARKET_ORG: 'one',
  HUB_MARKET_URL: 'https://market.example/feed',
  HUB_MARKET_TOKEN: 'x'.repeat(24),
};
test('somente coleta sinais da empresa habilitada e com formato reconhecido', async () => {
  const row = {
    title: 'Exemplo',
    category: 'Preço',
    source: 'Pesquisa',
    date: '2026-12-01',
    summary: 'preço',
    price: 23,
  };
  const req = vi.fn(async () => Response.json([row]));
  await expect(marketSignals('other', env, req)).rejects.toMatchObject({ status: 503 });
  expect(req).not.toHaveBeenCalled();
  expect(await marketSignals('one', env, req)).toEqual({ items: [row] });
  await expect(
    marketSignals('one', env, async () => Response.json([{ ...row, secret: 'x' }])),
  ).rejects.toMatchObject({ status: 502 });
});
