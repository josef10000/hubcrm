import { it, expect } from 'vitest';
import { planDefaults } from '../laboratory';
import { assumptions, forecast, trial, sampleShop } from './model';
it('matches a deterministic plan with zero variance', () => {
  const data = forecast({ ...planDefaults, variation: 0 }, { ...assumptions, growth: 0 });
  expect(data.result.last.revenue).toBe(60000);
  expect(data.goal).toBe(1);
  expect(data.p10).toBe(data.p90);
  expect(data.baseline.last).toEqual(data.result.last);
});
it('projects insolvency on complete loss of traffic with monthly expenses', () => {
  const result = forecast({ ...planDefaults, fixed: 1000 }, { ...assumptions, loss: 100 });
  expect(result.risk).toBe(1);
  expect(result.result.last.balance).toBe(-2000);
});
it('respects stock, refunds and outages without altering input', () => {
  const result = trial(sampleShop);
  expect(result.paid).toBe(sampleShop.inventory);
  expect(result.returned).toBe(result.remaining);
  expect(trial({ ...sampleShop, failure: 100 }).paid).toBe(0);
});
