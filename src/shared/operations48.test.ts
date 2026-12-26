import { it, expect } from 'vitest';
import { summary48, test48, assessment48, type Entry48 } from './operations48';
it('considera só planos revisados e vigentes', () => {
  const r: Entry48 = {
    area: 'license',
    id: 'a',
    kind: 'Anual',
    stage: 'Revisado',
    values: ['c', 'Pro', '120', '2027-01-01'],
    version: 1,
    at: 1,
  };
  expect(summary48([r, { ...r, stage: 'Rascunho' }, { ...r, kind: 'Suspenso' }], '2027-01-01')).toMatchObject(
    { active: 1, mrr: 10, arr: 120 },
  );
  expect(summary48([r], '2027-01-02').active).toBe(0);
});
it('evita conclusões sem dados suficientes', () => {
  expect(assessment48([], [], true)).toContain('incompleta');
  expect(test48(['x', '5', '1', '1', '10', '9', '4'])).toContain('Inconclusivo');
  expect(test48(['x', '100', '80', '10', '100', '20', '40'])).toContain('A converte');
  expect(() => test48(['x', '10', '11', '1', '10', '9', '4'])).toThrow();
});
