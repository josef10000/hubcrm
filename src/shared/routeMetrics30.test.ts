import { it, expect } from 'vitest';
import { record, resetMetrics, routeLabel, routeStats } from './routeMetrics30';
it('descarta parâmetros e identificadores mesmo em rotas desconhecidas', () => {
  expect(routeLabel('/products/123?secret=abc')).toBe(routeLabel('/products'));
  expect(routeLabel('/unknown/xyz')).toBe('Outras telas');
  resetMetrics('a');
  record('a', '/chat?private=q', 'errors');
  expect(JSON.stringify(routeStats('a'))).not.toContain('private');
});
it('isola escopos e limita amostras por tela', () => {
  resetMetrics('a');
  for (let i = 1; i <= 55; i++) record('a', '/chat', 'frame', i);
  expect(routeStats('a')[0].frames).toHaveLength(30);
  expect(routeStats('b')).toEqual([]);
  resetMetrics('b');
  record('a', '/products', 'stalls');
  expect(routeStats('a')).toEqual([]);
  expect(routeStats('b')).toEqual([]);
});
