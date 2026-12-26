import { it, expect } from 'vitest';
import { attributedLeads } from './attribution';
const piece = (id: string, trackingCode: string) => ({ id, trackingCode, origin: 'own' as const });
it('does not count ambiguous codes, manual conversions or unmatched leads', () => {
  const result = attributedLeads(
    [piece('a', 'A'), piece('b', 'A'), piece('c', 'C')],
    ['A', 'C', 'D', 'C'].map((leadSource) => ({ leadSource })),
  );
  expect(result.total).toBe(2);
  expect(result.winner).toBe('c');
  expect(result.byId.has('a')).toBe(false);
});
it('makes ties explicit', () => {
  const result = attributedLeads(
    [piece('a', 'A'), piece('b', 'B')],
    [{ leadSource: 'A' }, { leadSource: 'B' }],
  );
  expect(result.tie).toBe(true);
  expect(result.winner).toBeUndefined();
});
