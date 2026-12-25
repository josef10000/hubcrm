import { expect, it } from 'vitest';
import { ideaSteps } from './milestones';
it('distingue marcos explícitos, pesquisas e recortes parciais de vendas', () => {
  const steps = ideaSteps(
    [{ source: 'Decisão', note: 'Marco · Lançamento · publicado', url: '', at: 1, by: 'x' }],
    true,
    true,
    false,
  );
  expect(steps.filter((s) => s.done).map((s) => s.name)).toEqual([
    'Ideia',
    'Produto',
    'Lançamento',
    'Vendas no período',
  ]);
  expect(ideaSteps([], true, true, true)[5]).toEqual({ name: 'Primeira venda', done: true });
});
