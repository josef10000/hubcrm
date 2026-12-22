import { it, expect } from 'vitest';
import type { Offer } from '@/types';
import type { GrowthOverview } from '@/shared/growth/contracts';
import type { Audit } from '@/shared/products/productAudit';
import { quality } from './quality';
const catalog = [{ id: 'a', active: true, name: 'X', price: 0 }] as Offer[];
const events = {
  orders: [
    { status: 'paid', kind: 'own', amount: 40, offerId: 'a' },
    { status: 'paid', kind: 'affiliate', amount: 20 },
  ],
  connections: [],
  partial: false,
} as unknown as GrowthOverview;
const data = {
  ledger: [{ id: 'a', income: 2000 }],
  physical: [],
  clients: 0,
  duplicates: [],
  partial: false,
} as unknown as Audit;
it('does not assign a perfect score to missing data', () => expect(quality([])[0].score).toBeNull());
it('flags a record once when several checks fail', () => {
  const reports = quality(catalog, data, events);
  expect(reports[0]).toMatchObject({ score: 0, checks: 1 });
  expect(reports.find((r) => r.name.includes('digitais'))).toMatchObject({ score: 0, checks: 1 });
  expect(reports.at(-1)?.issues[0].to).toContain('offerId=a');
});
it('does not reconcile across truncated datasets', () =>
  expect(quality(catalog, { ...data, partial: true }, events).some((s) => s.name.includes('Conciliação'))).toBe(
    false,
  ));
