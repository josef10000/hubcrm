import { expect, it } from 'vitest';
import { version148, meiPlan148, segregated148, bases148, transition148 } from './tax148';

it('rejects stale, future and malformed periods', () => {
  for (const date of ['2025-12', '2027-01', '2026-00', '2026-13', '2026-1']) {
    expect(version148(date)).toBeUndefined();
    expect(() => meiPlan148(date, '2025-03', 0, 0)).toThrow();
  }
  expect(version148('2026-12')?.id).toBe('BR-2026.1');
});
it('separates the ordinary MEI ceiling and strict 20% crossing', () => {
  expect(meiPlan148('2026-12', '2026-12', 675000, 0).effect).toBeNull();
  expect(meiPlan148('2026-12', '2026-12', 810000, 0).effect).toBe('2027-01');
  expect(meiPlan148('2026-12', '2026-12', 810001, 0).effect).toBe('2026-12');
  expect(meiPlan148('2026-01', '2024-12', 0, 1000000)).toMatchObject({
    crossing: '2026-10',
    crossing20: '2026-11',
    effect: '2026-01',
  });
  expect(() => meiPlan148('2026-01', '2026-12', 0, 1)).toThrow();
});
it('uses the same RBT12 for segregated revenues and aggregates the factor-dependent amount once', () => {
  const rows = { I: 2500000, II: 0, III: 0, IV: 0, V: 0 };
  const preview = segregated148('2026-07', 22000000, 6160000, rows, 10000);
  expect(preview.rows[0].estimate.amount).toBe(115000);
  expect(preview.selected).toBe('III');
  expect(preview.rows).toHaveLength(2);
  const before = segregated148('2026-07', 22000000, 6159999, rows, 10000);
  expect(before).toMatchObject({ selected: 'V', factor: 27, missingPayroll: 1 });
  expect(() => segregated148('2026-07', 0, 0, rows, 1)).toThrow();
});
it('calculates partial quarterly bases separately and never pays a negative tax', () => {
  expect(bases148('2026-03', 'actual', -10000, 12000, 0, 0, 1000)).toMatchObject({
    irBase: 2000,
    csBase: -11000,
    total: 300,
  });
  expect(bases148('2026-06', 'presumed', 1000000, 800, 1200, 0, 0)).toMatchObject({
    irBase: 80000,
    csBase: 120000,
    total: 22800,
  });
  expect(() => bases148('2026-05', 'actual', 0, 0, 0, 0, 0)).toThrow();
});
it('never transfers an unused CBS credit to IBS and rejects the Simples transition', () => {
  expect(transition148('2026-01', 'Lucro Real', 100000, 10, 90, 0, 1000)).toMatchObject({
    ibs: { after: 100 },
    cbs: { after: 0, unused: 100 },
  });
  expect(() => transition148('2026-01', 'Simples Nacional', 0, 0, 0, 0, 0)).toThrow();
});
