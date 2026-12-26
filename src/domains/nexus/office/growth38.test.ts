import { expect, it } from 'vitest';
import { evolve38 } from './growth38';
import type { CityData60 } from './cityTypes60';
const day = (period: string, sales?: number): CityData60 => ({
  period,
  products: [{ id: 'offer:1', name: 'X', active: true, kind: 'digital', sales }],
});
it('não duplica vendas em atualizações e mantém o marco durante desconexões', () => {
  const first = evolve38(day('2026-08-01', 9), new Map());
  const second = evolve38(day('2026-08-01', 9), first.history);
  expect(second.products[0].observed38).toBe(9);
  const third = evolve38(day('2026-08-02', 1), second.history);
  expect(third.products[0].stage38).toBe(2);
  expect(evolve38(day('2026-08-03'), third.history).products[0].observed38).toBe(10);
  expect(evolve38(day('2026-08-01', 90), third.history).products[0].observed38).toBe(10);
});
