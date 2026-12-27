import { it, expect } from 'vitest';
import { corporate78, mei78, simples78, annexes } from './regimes78';
import { validateItem, estimate, audit78 } from './fiscal78';
import { emptyBook } from './books58';
it('reproduces Receita Perguntas SN 5.3 example July 2026', () => {
  expect(simples78('I', 22000000, 2500000)).toMatchObject({ amount: 115000, band: 2, discount: 594000 });
});
it('checks bracket edges and rejects unsupported bases', () => {
  for (const a of annexes) {
    const bounds = [180000, 360000, 720000, 1800000, 3600000, 4800000];
    bounds.forEach((x, i) => {
      expect(simples78(a, x * 100, 10000).band).toBe(i + 1);
      if (i < 5) expect(simples78(a, x * 100 + 1, 10000).band).toBe(i + 2);
    });
  }
  expect(() => simples78('I', 0, 100)).toThrow();
  expect(() => simples78('V', 480000001, 100)).toThrow();
  expect(mei78(12, 675001)).toEqual({ limit: 675000, room: -1 });
  expect(corporate78(7000000, 6000000, 3)).toEqual({
    irpj: 1050000,
    additional: 100000,
    csll: 540000,
    total: 1690000,
  });
});
it('stores assumptions and rejects impossible deductions', () => {
  const item = validateItem(
    {
      area: 'scenario',
      values: [
        'A',
        'Simples Nacional',
        '25000',
        '100',
        '220000',
        '7,3',
        '5940',
        '0',
        'LC 123/2006',
        'Art 18',
      ],
    },
    1,
  );
  expect(estimate(item.values).tax).toBe(115000);
  item.values[4] = '0';
  expect(() => validateItem(item, 2)).toThrow();
  expect(audit78(emptyBook(), '2026-07').notices).toContain('Cadastro fiscal incompleto');
});

import { irpf78, dividends78 } from './regimes78';
import { salesPlan78, year78, das78, factor78, type Month78 } from './mei78';
it('uses 2026 Receita examples and tests dividend threshold against cumulative amount', () => {
  expect(irpf78(600000, 64960)).toMatchObject({ base: 535040, tax: 56263, reduction: 17975, net: 38288 });
  expect(irpf78(500000, 50000).net).toBe(0);
  expect(dividends78(5000000, 0).total).toBe(0);
  expect(dividends78(6000000, 510000).remaining).toBe(90000);
});
it('applies PGDAS-D item 8.2.1 without rounding up', () => {
  expect(factor78(10000, 2774)).toBe(27);
  expect(factor78(0, 1000)).toBe(28);
  expect(factor78(0, 0)).toBe(1);
  expect(factor78(10000, 2800)).toBe(28);
});
it('separates missing months, accumulated revenue, exact 20 percent and start date', () => {
  const row: Month78 = {
    month: '2026-11',
    opening: '2026-11-21',
    report: { amounts: [1620000, 0, 0, 0, 0, 0], activity: 'test', employees: false, incidence: 'ISS' },
    version: 1,
    closed: true,
  };
  expect(year78([row], row.opening, '2026-12')).toMatchObject({
    limit: 1350000,
    partial: true,
    excess: 'within',
    missing: ['2026-12'],
  });
  row.report.amounts[0]++;
  expect(year78([row], row.opening, '2026-11').excess).toBe('above');
  expect(das78(row.month, 'ISS')).toBe(8605);
  expect(das78('2027-01', 'ISS')).toBe(null);
});
it('keeps annual planning separate from the actual MEI ledger', () => {
  expect(salesPlan78(20, 5, 2000)).toEqual({ daily: 200000, month: 6000000, year: 73000000, over: 41 });
  expect(salesPlan78(1, 0, 20)).toBeNull();
});
