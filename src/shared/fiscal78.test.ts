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
