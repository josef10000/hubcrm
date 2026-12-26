import { describe, expect, it } from 'vitest';
import { planDefaults } from '../laboratory';
import { reprice, expansion, growthSignals, inventorySignals } from './model';
import type { GrowthOverview } from '@/shared/growth/contracts';
const sample: GrowthOverview = {
  from: '2027-01-01',
  to: '2027-01-28',
  partial: false,
  secretsReady: false,
  products: [{ id: 'p', kind: 'own', name: 'Livro', niche: 'Leitura' }],
  daily: [
    {
      id: 'm',
      day: '2027-01-02',
      productId: 'p',
      source: 'blog',
      publicationId: 'c',
      steps: { session_started: 100, checkout_started: 10 },
    },
    {
      id: 'n',
      day: '2027-01-22',
      productId: 'p',
      source: 'blog',
      publicationId: 'c',
      steps: { session_started: 150, checkout_started: 4 },
    },
  ],
  publications: [],
  queue: [],
  orders: [],
  sessions: [],
  connections: [],
  sites: [],
};
describe('Central de decisões', () => {
  it('não mistura períodos incompletos nem registros de outros produtos', () => {
    expect(growthSignals({ ...sample, partial: true }, '')).toEqual([]);
    expect(growthSignals(sample, 'other')).toEqual([]);
  });
  it('separa aumento de sessões de queda na chegada ao checkout e baixa conversão', () => {
    expect(growthSignals(sample, 'p').map((v) => v.rank)).toEqual([4, 2, 2]);
  });
  it('desconta lotes vencidos e reservas sem reativar produtos arquivados', () => {
    const p = {
      id: 'a',
      name: 'Camisa',
      status: 'active',
      variants: [{ id: 'v', sku: 'M', costCents: 800, reorderPoint: 2 }],
    };
    const stock = {
      productId: 'a',
      variantId: 'v',
      onHand: 4,
      reserved: 2,
      updatedAt: 1,
      lots: [{ expires: '2026-01-01', quantity: 2 }],
    };
    const at = Date.parse('2027-02-01');
    expect(inventorySignals([p], [stock], at)[0].rank).toBe(0);
    expect(inventorySignals([{ ...p, status: 'archived' }], [stock], at)).toEqual([]);
    expect(inventorySignals([p], [{ ...stock, reserved: 0, onHand: 10 }], at)[0].rank).toBe(2);
  });
  it('cobra a VPS uma vez e preserva o plano base', () => {
    const scenario = expansion(planDefaults, 5, 20, 300)!;
    expect(scenario.base.sales).toBe(60000);
    expect(scenario.sales.sales).toBe(90000);
    expect(scenario.sales.profit).toBe(89700);
    expect(scenario.even).toBe(15);
    expect(expansion({ ...planDefaults, unit: 22 }, 0, 0, 0)?.even).toBeNull();
    expect(expansion(planDefaults, -1, 0, 0)).toBeNull();
  });
  it('mantém o preço ponderado da carteira sem multiplicar a demanda duas vezes', () => {
    const mix = [
      { name: 'A', price: 10, daily: 1, unit: 0 },
      { name: 'B', price: 20, daily: 3, unit: 0 },
    ];
    const scenario = expansion({ ...planDefaults, mix }, 2, 0, 0)!;
    expect(scenario.sales.sales).toBe(2 * scenario.base.sales);
  });
});

it('simula um preço alternativo com o mesmo investimento', () => {
  const r = reprice({ ...planDefaults, cpc: 0.1 }, 40, 1)!;
  expect(r.scenarios[1].orders).toBe(1500);
  expect(r.scenarios[1].profit).toBe(r.base.profit);
  expect(reprice(planDefaults, 100, 0)).toBeNull();
});
it('oculta sinais de produtos fora da marca', () => {
  expect(growthSignals(sample, '', [], new Set())).toEqual([]);
  expect(growthSignals(sample, '', [], new Set(['p']))).toEqual(growthSignals(sample, ''));
});
