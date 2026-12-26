import { expect, it } from 'vitest';
import { ownerBridge, businessPlan } from './businessModel';
const a = { cash: 5000, floor: 0, tax: 0, payout: 50, months: 2 };
const plan = {
  ...a,
  ...businessPlan(
    Array.from({ length: 12 }, (_, i) => ({ label: String(i + 1), inflow: 1000, outflow: 200 })),
    a,
  ),
};
const v = { personal: 200000, liquid: 50000, share: 0.5, draw: 10000, living: 40000, months: 6, multiple: 2 };
it('inclui participação apenas uma vez, desconta pró-labore e preserva reservas', () => {
  expect(ownerBridge(500000, plan, v)).toMatchObject({
    consolidated: 450000,
    reserveGap: 190000,
    reserve: 60000,
    dividend: 210000,
    average: 27500,
    valuation: 1680000,
  });
  expect(ownerBridge(500000, plan, { ...v, share: 2 })).toBeNull();
  expect(ownerBridge(500000, plan, { ...v, draw: 200000 })).toMatchObject({
    dividend: 0,
    valuation: null,
    risk: '5',
  });
});
