import { expect, it } from 'vitest';
import { company, inSegment } from './context19';
const niches = new Map([['a', 'Casa']]);
const segment = { ...company, productId: 'a', channel: 'TikTok', campaign: 'dia', niche: 'Casa' };
const sale = { productId: 'a', channel: ' tiktok ', campaign: 'dia' };
it('combines filters, allowing unattributed rows only in compatible segments', () => {
  expect(inSegment({}, company, niches)).toBe(true);
  expect(inSegment(sale, segment, niches)).toBe(true);
  expect(inSegment({ ...sale, productId: 'b' }, segment, niches)).toBe(false);
  expect(inSegment({ ...sale, niche: 'Outro' }, segment, niches)).toBe(false);
  expect(inSegment({ ...sale, campaign: undefined }, segment, niches)).toBe(false);
  expect(inSegment({ ...sale, channel: undefined }, segment, niches)).toBe(false);
});
