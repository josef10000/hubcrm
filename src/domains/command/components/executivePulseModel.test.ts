import { describe, it, expect } from 'vitest';
import { monthlyPulse, conversionPaths } from './executivePulseModel';

describe('Pulso executivo', () => {
  it('projetar dias restantes e comparar semanas sem o dia em curso', () => {
    const daily = [...Array(7).fill(100), ...Array(7).fill(80), 2000];
    const costs = [...Array(7).fill(100), ...Array(7).fill(120), 0];
    const result = monthlyPulse({
      daily,
      costs,
      balance: -1,
      today: new Date(2028, 1, 15).getTime(),
      income: 3260,
    });
    expect(result.projection).toBe(4520);
    expect(result.alerts).toHaveLength(3);
  });
  it('não projeta os primeiros dias', () => {
    const result = monthlyPulse({
      daily: [10],
      costs: [0],
      balance: 10,
      today: new Date(2028, 1, 1).getTime(),
      income: 10,
    });
    expect(result.projection).toBeNull();
    expect(result.comparable).toBe(false);
  });
  it('só vincula sessões do mesmo navegador anteriores ao pagamento e preserva regiões desconhecidas', () => {
    const sale = { id: 'a', amount: 1, paidAt: 60001, productName: 'A', channel: 'Web' };
    const order = { id: 'a', visitorKey: 'v', status: 'paid', amount: 1, offerId: 'a' };
    const session = {
      visitorKey: 'v',
      firstAt: 1,
      lastAt: 6,
      id: 's',
      day: '1970-01-01',
      productId: '',
      publicationId: '',
      source: 'Site',
      steps: { lead_created: true },
    };
    const paths = conversionPaths(
      {
        orders: [order],
        sessions: [
          session,
          { ...session, lastAt: 70000, steps: { checkout_started: true } },
          { ...session, visitorKey: 'other', steps: { checkout_started: true } },
        ],
      },
      [sale, { ...sale, id: 'b' }],
    );
    expect(paths).toEqual([
      { id: 'a', source: 'Site', minutes: 1, lead: true, checkout: false, region: undefined },
    ]);
    expect(
      conversionPaths({ orders: [order], sessions: [{ ...session, firstAt: 65000, lastAt: 66000 }] }, [sale]),
    ).toEqual([]);
  });
});
