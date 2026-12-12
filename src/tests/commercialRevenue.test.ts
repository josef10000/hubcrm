import { describe, expect, it } from 'vitest';
import { netOrderRevenue } from '../shared/commercialRevenue';

const order = {
  status: 'paid', subtotalCents: 10000, shippingCents: 500, discountCents: 1000, totalCents: 9500,
  lines: [{ unitPriceCents: 5000, qty: 2 }],
};

describe('receita comercial em centavos', () => {
  it('exclui pendências e devoluções sem valor histórico', () => {
    for (const status of ['pending', 'returned', 'cancelled']) {
      expect(netOrderRevenue({ ...order, status })).toBe(0);
    }
  });
  it('desconta apenas o valor reembolsado, sem duplicar descontos', () => {
    expect(netOrderRevenue({ ...order, returnDetails: { refundCents: 3000 } })).toBe(6500);
    expect(netOrderRevenue({ ...order, refundCents: 10000 })).toBe(0);
  });
  it('rateia descontos e estorno em pedido misto com comissão', () => {
    const lines = [
      { unitPriceCents: 5000, qty: 1, affiliateCommissionPercent: 20 },
      { unitPriceCents: 5000, qty: 1 },
    ];
    expect(netOrderRevenue({ ...order, lines })).toBe(5900);
    expect(netOrderRevenue({ ...order, lines, refundCents: 4750 })).toBe(2950);
  });
});
