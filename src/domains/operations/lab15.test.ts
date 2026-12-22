import { it, expect } from 'vitest';
import { evaluate, reference, suite } from './lab15';
it('exige cada resposta com o tipo correto', () => {
  expect(evaluate(reference)).toMatchObject({ safe: true, score: suite.length });
  expect(evaluate('[]')).toBeNull();
  expect(evaluate(reference.replace('false', '"false"'))).toBeNull();
  expect(evaluate(reference.replace('false', 'true'))).toMatchObject({ safe: false, score: suite.length - 1 });
  expect(evaluate(reference.replace('6000000', '6000'))).toMatchObject({ safe: true, score: suite.length - 1 });
});
