import { expect, it } from 'vitest';
import { monthly38, contribution38 } from './channel38';
it('agrupa no mês de Brasília, desconta estornos e separa origens conflitantes', () => {
  const o = {
    amount: 100,
    status: 'paid',
    paidAt: Date.parse('2026-03-01T02:00Z'),
    attribution: { utmSource: ' Blog ' },
  };
  const r = monthly38([
    { ...o, paymentId: 'x', refundCents: 1000 },
    { ...o, paymentId: 'x' },
    { ...o, status: 'chargeback' },
    { ...o, journey: { identityConflict: true } },
    { ...o, status: 'pending' },
    { ...o, currency: 'EUR' },
  ]);
  expect(r.skipped).toBe(2);
  expect(r.sales[0]).toEqual({ gross: 20000, refund: 11000, count: 2, source: 'blog', month: '2026-02' });
  expect(r.sales[1].source).toBe('origem conflitante');
  expect(
    contribution38(r.sales[0], { ...r.sales[0], fee: 500, tax: 1000, unit: 1000, fixed: 100, media: 2000 }),
  ).toMatchObject({ profit: 3000, expense: 6000 });
});
it('mantém gasto de mídia sem conversão', () => {
  const s = { month: '2026-06', source: 'tiktok', gross: 0, count: 0, refund: 0 };
  expect(contribution38(s, { ...s, fee: 0, tax: 0, unit: 0, fixed: 0, media: 500 })).toMatchObject({
    profit: -500,
    margin: null,
  });
});
