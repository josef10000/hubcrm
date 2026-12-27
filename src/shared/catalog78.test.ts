import { it, expect } from 'vitest';
import table from './occupations78.json';
import { emptyBook, review } from './books58';
import { reportSchema } from './mei78';

it('mantém referências da Tabela A e separa software da ocupação de digitador', () => {
  expect(new Set(table.map(row => row[4])).size).toBe(467);
  expect(table.every(([code, name, flags]) => /^\d{4}-\d\/\d\d$/.test(String(code)) && name && /^[SN]{2}$/.test(String(flags)))).toBe(true);
  expect(table.find(row => row[0] === '4781-4/00')?.[2]).toBe('NS');
  expect(table.find(row => row[0] === '8219-9/99')?.[2]).toBe('SN');
  expect(table.some(row => String(row[0]).startsWith('620'))).toBe(false);
});
it('bloqueia fechamento MEI incompleto e preserva planos sem alterar valores', () => {
  const b = emptyBook();
  b.regime = 'MEI';
  expect(review(b).blockers.join()).toContain('Salvar relatório mensal');
  b.mei = reportSchema.parse({ amounts: Array(6).fill(0), plans: ['saas'], activity: 'Planejamento', incidence: 'A confirmar', employees: false });
  expect(b.mei.plans).toEqual(['saas']);
  expect(review(b).blockers.join()).toContain('Confirmar incidência');
  expect(reportSchema.safeParse({...b.mei, plans: Array(17).fill('saas')}).success).toBe(false);
});
