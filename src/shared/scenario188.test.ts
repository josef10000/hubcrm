import { expect, it } from 'vitest';
import { launch188, thresholds188, factorScenario188, parse188, type Launch188 } from './scenario188';

const base: Launch188 = {
  month: '2026-01',
  price: 2000,
  fx: 1000000,
  units: 100,
  variable: 80,
  ads: 400,
  fixed: 0,
  employees: 0,
  salary: 0,
  payrollRate: 0,
  proLabore: 0,
  fee: 750,
  rate: 600,
  mode: 'manual',
  annual: 0,
  credit: 0,
  withholdings: [],
};
it('simula venda de R$ 20 sem descontar retenção duas vezes', () => {
  const result = launch188({ ...base, withholdings: [100, 200], credit: 14000 });
  expect(result).toMatchObject({
    revenue: 200000,
    margin: 62.5,
    unitProfit: 1250,
    totalHeld: 6000,
    profit: 125000,
    netTaxAfterCredit: 0,
    unusedCredit: 2000,
    fees: 15000,
  });
});
it('confere arredondamento, câmbio e encargos', () => {
  expect(parse188('2,34')).toBe(234);
  expect(parse188('5,123456', 6)).toBe(5123456);
  expect(() => parse188('12,345')).toThrow();
  expect(() => parse188('2.2', 0)).toThrow();
  expect(
    launch188({ ...base, employees: 2, salary: 100000, proLabore: 100000, payrollRate: 5000, fx: 5000000 }),
  ).toMatchObject({ personnel: 400000, revenue: 1000000 });
  expect(launch188({ ...base, units: 3, fixed: 1 }).unitProfit).toBe(1250);
});
it('bloqueia tabela futura e aproveita anexo já testado', () => {
  expect(() => launch188({ ...base, month: '2027-01', mode: 'I', annual: 100 })).toThrow();
  expect(launch188({ ...base, mode: 'I', annual: 22000000, units: 1250 }).tax).toBe(115000);
  expect(() => launch188({ ...base, withholdings: [5500, 4501] })).toThrow();
});
it('mede mudança de anexo ao atingir 28%', () => {
  const result = factorScenario188('2026-03', 10000000, 2799999, 1, 100000);
  expect(result.current.annex).toBe('V');
  expect(result.proposed.annex).toBe('III');
  expect(result.gap).toBe(1);
});
it('calcula sublimite proporcional e separa mercados', () => {
  const r = thresholds188('2026-12', '2026-12', 360000000, 36000000, 36000001);
  expect(r.ceiling).toBe(30000000);
  expect(r.domestic.over20).toBe(false);
  expect(r.exported.over20).toBe(true);
  expect(() => thresholds188('2027-01', '2026-01', 360000000, 0, 0)).toThrow();
});
