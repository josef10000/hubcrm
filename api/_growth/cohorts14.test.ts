import { it, expect } from 'vitest';
import { buyersInWindow } from './cohorts14';
it('agrupa por primeira compra observada em Brasília sem divulgar identidade ou reunir desconhecidos', () => {
  const buyers = buyersInWindow();
  const at = Date.parse('2026-04-01T02:00:00Z');
  buyers.add('Digital', 'test-user', at + 86400000, 100);
  buyers.add('Digital', 'test-user', at, 200);
  buyers.add('Físico', 'test-user', at, 10);
  buyers.add('Digital', undefined, at, 100);
  buyers.add('Digital', 'test-user', at, 0);
  expect(buyers.summary()).toEqual({
    identified: 3,
    orders: 4,
    months: [{ month: '2026-03', people: 2, repeat: 1, cents: 310 }],
  });
});
