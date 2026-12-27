import { it, expect } from 'vitest';
import { score188 } from './search188';
it('encontra palavras fora de ordem, pontuação e acentos', () => {
  expect(score188('fluxo caixa', 'Fluxo de caixa')).toBeGreaterThan(0);
  expect(score188('fiscal historico', 'Histórico anual', 'Hub Fiscal')).toBeGreaterThan(0);
  expect(score188('NFSe', 'NFS-e')).toBeGreaterThan(0);
  expect(score188('11999991234', 'Contato', '(11) 99999-1234')).toBeGreaterThan(0);
  expect(score188('cofre', 'Cofre')).toBeGreaterThan(score188('cofre', 'Ajuda', 'cofre'));
  expect(score188('conta xyz', 'Conta')).toBe(-1);
});
