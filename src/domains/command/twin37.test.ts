import { expect, it } from 'vitest';
import { planDefaults } from './laboratory';
import { defaults37, twin } from './twin37';
const p = {
  ...planDefaults,
  price: 20,
  products: 20,
  daily: 5,
  days: 30,
  fee: 0,
  returns: 0,
  tax: 0,
  unit: 0,
  cpc: 0,
  fixed: 0,
  hosting: 0,
  ai: 0,
};
it('calcula vendas, retirada e equilíbrio sem alterar o plano', () => {
  const result = twin(p, { ...defaults37, more: 10, draw: 15000 })!;
  expect(result.rows[1].net).toBe(75000);
  expect(result.target).toBe(750);
  expect(p.products).toBe(20);
});
it('perda total preserva fixos e sinaliza falta de caixa', () => {
  expect(twin(p, { ...defaults37, lost: 100, cash: 200, server: 90 })?.rows[1].months).toBe(2);
  expect(twin(p, { ...defaults37, lost: 105 })).toBeNull();
  expect(twin({ ...p, unit: 21 }, defaults37)?.target).toBeNull();
});
