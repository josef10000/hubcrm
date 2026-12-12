import { describe, it, expect } from 'vitest';
import { summarize, windowFor, analyze } from './intelligence';
describe('inteligência empresarial', () => {
  it('compara meses civis fechados inclusive na virada do ano', () => {
    expect(windowFor('monthly', Date.parse('2027-01-01T11:00Z'))).toMatchObject({
      from: '2026-12-01',
      to: '2026-12-31',
      previous: '2026-11-01',
    });
    expect(windowFor('weekly', Date.parse('2027-01-04T11:00Z'))).toMatchObject({
      from: '2026-12-28',
      to: '2027-01-03',
      previous: '2026-12-21',
    });
    expect(windowFor('today', Date.parse('2027-01-01T01:00Z')).from).toBe('2026-12-31');
  });
  it('reconhece estorno sem contá-lo como nova venda', () => {
    const row = { origin: 'Digital', channel: 'Sem origem', at: 1, product: 'Teste', cents: 1200, status: 'paid' };
    const metrics = summarize([row, { ...row, status: 'refunded', cents: 0 }], []);
    expect(metrics).toMatchObject({ orders: 1, cents: 1200, digital: 1, refunds: 1, untagged: 1 });
  });
  it('detecta checkout sem pagamento, evita conclusões com janelas incompletas', () => {
    const metrics = summarize([], [{ day: '2026-01-01', steps: { checkout_started: 7 } }]);
    const before = { ...metrics, cents: 10000 };
    expect(analyze(metrics, before, 0, false)).toHaveLength(1);
    expect(analyze(metrics, before, 0, true)).toHaveLength(2);
  });
});
