import { expect, it } from 'vitest';
import { attribute, evaluate } from './mailPolicy28';
const scope = { org: 'a', brandId: 'a', contactId: '1' };
it('atribui apenas uma vez, desconta devoluções e isola marcas', () => {
  const order = {
    ...scope,
    orderId: '1',
    paidAt: 1e10,
    gross: 2000,
    refund: 300,
    fees: 50,
    tax: 100,
    cost: 500,
  };
  const click = { ...scope, at: 1e10 - 100, campaignId: 'a', eligible: true };
  expect(attribute([order, order], [click, { ...click, at: 1e10, campaignId: 'b', brandId: 'b' }])).toEqual([
    { orderId: '1', brandId: 'a', campaignId: 'a', net: 1700, contribution: 1050 },
  ]);
  expect(attribute([order], [{ ...click, at: 1 }])).toEqual([]);
});
it('impede reenvio, saturação, revogação ou mudança de versão', () => {
  const job = { ...scope, campaignId: 'a', version: 1, scheduledAt: 1, purpose: 'newsletter' };
  const g = {
    confirmed: true,
    authorized: true,
    ready: true,
    suppressed: false,
    lastRevokedAt: 0,
    approvedAt: 1,
    approvedVersion: 1,
    sent24h: 0,
    limit: 2,
    alreadyProcessed: false,
  };
  expect(evaluate(job, g, 2)).toBe(true);
  for (const change of [
    { ready: false },
    { lastRevokedAt: 2 },
    { approvedVersion: 2 },
    { sent24h: 2 },
    { alreadyProcessed: true },
    { suppressed: true },
  ])
    expect(evaluate(job, { ...g, ...change }, 2)).toBe(false);
});
