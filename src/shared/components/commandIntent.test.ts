import { it, expect } from 'vitest';
import { intent } from './commandIntent';
it('interprets common requests without passing arbitrary URLs', () => {
  expect(intent('Mostrar despesas acima de R$ 1.250,50').expenses).toBe(1250.5);
  expect(intent('Abrir o funil do Café').funnel).toBe('cafe');
  expect(intent('Ver vendas de ontem').query).toBe('vendas de ontem');
  expect(intent('Localizar cliente José').query).toBe('jose');
});
