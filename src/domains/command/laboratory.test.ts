import { describe, it, expect } from 'vitest';
import { project, planDefaults, variant, evaluate, fromGrowth } from './laboratory';
import type { GrowthSession, GrowthOrder } from '@/shared/growth/contracts';

describe('projeção mensal', () => {
  it('projeta o exemplo de vinte produtos e mantém o tráfego constante', () => {
    const result = project({ ...planDefaults, target: 60000, products: 20, price: 20 })!;
    expect(result.visits).toBe(150000);
    expect(result.requiredOrders).toBe(3000);
    expect(result.results.map((r) => r.gross)).toEqual([48000, 60000, 72000]);
  });
  it('aplica 365 dias de vendas e 12 meses de fixos, sem multiplicar o mês de 30 dias por 12', () => {
    const plan = { ...planDefaults, target: 60000, products: 20, price: 20, fixed: 150, ai: 90, hosting: 60 };
    const day = project(plan, 'day')!;
    const year = project(plan, 'year')!;
    expect(day.results[1]).toMatchObject({ orders: 100, gross: 2000, profit: 1990 });
    expect(day.periodTarget).toBe(2000);
    expect(project(plan)?.results[1]).toMatchObject({ gross: 60000, profit: 59700 });
    expect(year.results[1]).toMatchObject({ orders: 36500, gross: 730000, profit: 726400 });
    expect(year.periodTarget).toBe(720000);
    expect(year.fixedCosts).toBe(3600);
  });
  it('preserva a média diária de produtos com menos de um pedido por dia', () => {
    const plan = { ...planDefaults, products: 1, daily: 0.2, price: 100 };
    expect(project(plan, 'day')?.results[1]).toMatchObject({ orders: 0.2, gross: 20 });
    expect(project(plan)?.results[1]).toMatchObject({ orders: 6, gross: 600 });
  });
  it('arredonda visitas para o orçamento sem inflar a quantidade de pedidos', () => {
    const result = project({ ...planDefaults, daily: 1, products: 1, conversion: 95, variation: 0, cpc: 1 }, 'day')!;
    expect(result.advertising).toBe(2);
    expect(result.results.map(row => row.orders)).toEqual([1, 1, 1]);
  });
  it('combina produtos com tickets e custos diferentes sem multiplicar vendas pelo número de itens', () => {
    const result = project({ ...planDefaults, days: 30, conversion: 2, mix: [
      { name: 'A', price: 20, daily: 5, unit: 4 },
      { name: 'B', price: 50, daily: 2, unit: 10 },
    ] })!;
    expect(result.visits).toBe(10500);
    expect(result.results[1]).toMatchObject({ orders: 210, gross: 6000, goods: 1200, profit: 4800 });
    expect(project({ ...planDefaults, mix: [{ name: '', price: 10, daily: 1, unit: 0 }] })).toBeNull();
  });
  it('considera o custo dos pedidos devolvidos e despesas independentes', () => {
    const result = project({
      ...planDefaults,
      target: 80,
      price: 10,
      daily: 10,
      products: 1,
      days: 1,
      conversion: 10,
      returns: 20,
      fee: 10,
      tax: 5,
      unit: 1,
      cpc: 0.1,
      fixed: 2,
      hosting: 5,
      ai: 3,
    })!;
    expect(result.results[1]).toMatchObject({ gross: 100, refunds: 20, fees: 10, taxes: 4, profit: 36 });
    expect(result.goalVisits).toBe(100);
  });
  it('rejeita valores inválidos, limita a conversão e sinaliza meta inviável', () => {
    expect(project({ ...planDefaults, price: 0 })).toBeNull();
    expect(project({ ...planDefaults, conversion: NaN })).toBeNull();
    expect(project({ ...planDefaults, days: 32 })).toBeNull();
    const result = project({ ...planDefaults, conversion: 95, returns: 100 })!;
    expect(result.goalVisits).toBeNull();
    expect(result.results[2].rate).toBe(1);
  });
});
describe('laboratório de experimentos', () => {
  const a = { ...variant('A'), visitors: 1000, conversions: 40, revenue: 500, cost: 200 };
  const b = { ...variant('B'), visitors: 1000, conversions: 120, revenue: 600, cost: 250 };
  it('só indica vantagem quando a diferença é significativa e há amostra', () => {
    expect(evaluate(a, b, 200)?.winner).toBe('B');
    expect(evaluate(a, b, 200)?.impact).toBeCloseTo(50);
    expect(evaluate(a, a, 200)?.winner).toBeNull();
    expect(evaluate(a, b, 2000)?.winner).toBeNull();
    expect(evaluate(a, { ...b, conversions: 0 }, 100)?.winner).toBeNull();
    expect(evaluate(a, { ...b, conversions: 1001 }, 100)).toBeNull();
  });
  it('exclui visitantes expostos aos dois grupos e conta um comprador por visitante', () => {
    const session = (visitorKey: string, publicationId: string): GrowthSession => ({
      id: visitorKey + publicationId,
      visitorKey,
      publicationId,
      steps: { lead_created: true },
      day: '2026-01-01',
      productId: 'p',
      source: 'blog',
      firstAt: 0,
      lastAt: 1,
    });
    const order = (id: string, visitorKey: string): GrowthOrder => ({
      id,
      visitorKey,
      offerId: 'p',
      amount: 20,
      status: 'paid',
      attribution: { utmContent: 'aa' },
    });
    const data = {
      sessions: [
        session('a', 'aa'),
        session('a', 'aa'),
        session('b', 'bb'),
        session('c', 'aa'),
        session('c', 'bb'),
      ],
      orders: [order('1', 'a'), order('2', 'a'), order('3', 'b'), order('4', 'c')],
      partial: false,
    };
    const first = { ...a, publication: 'aa' },
      second = { ...b, publication: 'bb' };
    const result = fromGrowth(data, first, second, 'Compra');
    expect(result.excluded).toBe(1);
    expect(result.groups[0]).toMatchObject({ visitors: 1, conversions: 1, revenue: 40 });
    expect(result.groups[1]).toMatchObject({ visitors: 1, conversions: 0, revenue: 0 });
    expect(fromGrowth(data, first, second, 'Lead').groups[1].conversions).toBe(1);
    expect(() => fromGrowth({ ...data, partial: true }, first, second, 'Compra')).toThrow();
    expect(() => fromGrowth(data, first, first, 'Compra')).toThrow();
  });
});
