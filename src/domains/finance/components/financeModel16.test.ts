import { it, expect } from 'vitest';
import type { Offer, Transaction } from '@/types';
import { ledger16, model16, roi16 } from './financeModel16';
import { operationalCosts } from '@/shared/financeInsight';
it('separa caixa pago por nicho e mantém despesas sem vínculo', () => {
  const item = { status: 'PAID', paymentDate: 10, type: 'INCOME', amount: 20, offerId: 'p', recurring: true };
  const result = ledger16(
    [
      item,
      { ...item, status: 'PENDING' },
      { ...item, paymentDate: 21 },
      { ...item, amount: NaN },
      { ...item, amount: 10, offerId: '', type: 'EXPENSE' },
    ] as Transaction[],
    [{ id: 'p', productConfig: { businessNiche: 'Jogos' } }] as Offer[],
    10,
    20,
  );
  expect(result.invalid).toBe(1);
  expect(result.all).toEqual({ entries: 2, income: 2000, expense: 1000, recurring: 2000 });
  expect(result.sectors.map(([key]) => key)).toEqual(['Jogos', 'Sem nicho vinculado']);
  expect(model16(result.all, 400, 2, 3, 80)).toEqual({
    perHour: 500,
    reserve: 3000,
    next: 1600,
    breakEven: 750,
  });
  expect(model16(result.all, 1500, 0, null, 120)).toEqual({
    perHour: null,
    reserve: null,
    next: null,
    breakEven: null,
  });
  expect(roi16(200, 100)).toBe(1);
  expect(roi16(0, 0)).toBeNull();
});
it('considera apenas itens recebidos, marca custos ausentes e amostra parcial', () => {
  const order = { supplierName: 'Empresa', lines: [{ qtyReceived: 3, unitCostCents: 200 }] };
  const data = operationalCosts(
    [order, { ...order, status: 'cancelled' }],
    [{ agentId: 'a', status: 'completed', actualCostCents: 5, costEstimated: true }, { agentId: 'a' }],
    [{ 'flow.id': 'b', 'flow.name': 'Teste' }],
    new Map([['a', 'Ana']]),
    true,
  );
  expect(data).toMatchObject({
    partial: true,
    suppliers: [{ name: 'Empresa', value: 600 }],
    agents: [{ count: 2, completed: 1, name: 'Ana', unknown: 1, cost: 5, estimates: 1 }],
    flows: [{ name: 'Teste' }],
  });
});
