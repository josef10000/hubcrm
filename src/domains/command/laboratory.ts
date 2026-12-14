import type { GrowthOverview } from '@/shared/growth/contracts';

export const todayBR = () => new Date(Date.now() - 10800000).toISOString().slice(0, 10);
export const brl = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const percentage = (ratio: number) =>
  ratio.toLocaleString('pt-BR', { style: 'percent', maximumFractionDigits: 2 });
export const quantity = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const rounded = (amount: number) => Math.round(amount * 100) / 100;
export const planDefaults = {
  target: 60000,
  price: 20,
  products: 20,
  daily: 5,
  days: 30,
  conversion: 2,
  variation: 20,
  returns: 0,
  fee: 0,
  tax: 0,
  unit: 0,
  cpc: 0,
  fixed: 0,
  hosting: 0,
  ai: 0,
};
export type ProductLine = { name: string; price: number; daily: number; unit: number };
export type Plan = typeof planDefaults & { mix?: ProductLine[] };
export function effectivePlan(plan: Plan): Plan | null {
  if (plan.mix === undefined) return plan;
  if (!Array.isArray(plan.mix)) return null;
  if (!plan.mix.length) return plan;
  if (plan.mix.length > 50 || plan.mix.some((line) => !line || typeof line.name !== 'string' || !line.name.trim() || [line.price, line.daily, line.unit].some((n) => !Number.isFinite(n) || n < 0 || n > 1e9) || line.price <= 0)) return null;
  const daily = plan.mix.reduce((total, line) => total + line.daily, 0);
  if (!daily || !Number.isSafeInteger(Math.round(daily * 1e4))) return null;
  return { ...plan, products: 1, daily, price: plan.mix.reduce((total, line) => total + line.price * line.daily, 0) / daily, unit: plan.mix.reduce((total, line) => total + line.unit * line.daily, 0) / daily, mix: undefined };
}

export type Horizon = 'day' | 'month' | 'year';
export function project(input: Plan, horizon: Horizon = 'month') {
  const plan = effectivePlan(input);
  if (!plan) return null;
  const {
    target,
    price,
    products,
    daily,
    days,
    conversion,
    variation,
    returns,
    fee,
    tax,
    unit,
    cpc,
    fixed,
    hosting,
    ai,
  } = plan;
  if (
    !Object.keys(planDefaults).every((k) => {
      const v = plan[k as keyof typeof planDefaults];
      return Number.isFinite(v) && v >= 0 && v <= 1e9;
    }) ||
    ![products, days].every((n) => n >= 1 && Number.isInteger(n)) ||
    days > 31 ||
    ![price, target, conversion].every((n) => n > 0) ||
    [returns, fee, tax, conversion, variation].some((v) => v > 100)
  )
    return null;
  const sellingDays = horizon === 'day' ? 1 : horizon === 'year' ? 365 : days;
  const months = horizon === 'day' ? 1 / days : horizon === 'year' ? 12 : 1;
  const periodTarget = rounded(target * months);
  const expectedOrders = daily * products * sellingDays;
  const visits = Math.ceil((expectedOrders * 100) / conversion);
  const expectedNet = price * (1 - returns / 100);
  const requiredOrders = expectedNet > 0 ? Math.ceil(periodTarget / expectedNet) : null;
  const goalVisits = requiredOrders === null ? null : Math.ceil((requiredOrders * 100) / conversion);
  const fixedCosts = rounded((fixed + hosting + ai) * months);
  const advertising = rounded(visits * cpc);
  const results = [-1, 0, 1].map((direction, i) => {
    const rate = Math.min(1, (conversion / 100) * (1 + (direction * variation) / 100));
    // Rounding traffic up to buy whole visits must not inflate the entered sales target.
    const demand = expectedOrders * Math.min(100 / conversion, 1 + (direction * variation) / 100);
    const orders = horizon === 'day' ? demand : Math.round(demand);
    const gross = rounded(orders * price);
    const refunds = rounded((gross * returns) / 100);
    const sales = rounded(gross - refunds);
    const fees = rounded((gross * fee) / 100);
    const taxes = rounded((sales * tax) / 100);
    const goods = rounded(orders * unit);
    const profit = rounded(sales - fees - taxes - goods - advertising - fixedCosts);
    const margin = sales > 0 ? profit / sales : null;
    return {
      name: ['Pessimista', 'Provável', 'Otimista'][i],
      orders,
      rate,
      gross,
      refunds,
      sales,
      fees,
      taxes,
      goods,
      profit,
      margin,
    };
  });
  if (
    ![visits, goalVisits ?? 0, ...results.flatMap((x) => [x.profit * 100, x.gross * 100, x.orders])].every((v) =>
      Number.isSafeInteger(Math.round(v)),
    )
  )
    return null;
  return { results, visits, requiredOrders, goalVisits, advertising, fixedCosts, sellingDays, periodTarget };
}

export const variant = (label: string) => ({
  label,
  publication: '',
  visitors: 0,
  conversions: 0,
  revenue: 0,
  cost: 0,
});
export type Variant = ReturnType<typeof variant>;
export const metrics = ['Compra', 'Lead', 'Início do checkout', 'Clique'] as const;
export type Metric = (typeof metrics)[number];
const steps = { Lead: 'lead_created', 'Início do checkout': 'checkout_started', Clique: 'link_click' } as const;
export function validGroup(x: Variant) {
  return (
    x.label.trim().length > 0 &&
    [x.visitors, x.conversions].every((n) => Number.isSafeInteger(n) && n >= 0 && n <= 1e9) &&
    x.conversions <= x.visitors &&
    [x.revenue, x.cost].every((v) => Number.isFinite(v) && v >= 0 && v <= 1e12)
  );
}
export function evaluate(a: Variant, b: Variant, minimum: number) {
  if (
    !validGroup(a) ||
    !validGroup(b) ||
    !a.visitors ||
    !b.visitors ||
    !Number.isSafeInteger(minimum) ||
    minimum < 1
  )
    return null;
  const ra = a.conversions / a.visitors,
    rb = b.conversions / b.visitors;
  const diff = rb - ra;
  const enough = [a, b].every(
    (v) => v.visitors >= minimum && Math.min(v.conversions, v.visitors - v.conversions) >= 10,
  );
  const se = Math.sqrt((ra * (1 - ra)) / a.visitors + (rb * (1 - rb)) / b.visitors);
  const low = Math.max(-1, diff - 1.96 * se),
    high = Math.min(1, diff + 1.96 * se);
  const winner = !enough ? null : low > 0 ? 'B' : high < 0 ? 'A' : null;
  const perVisitor = (v: Variant) => (v.revenue - v.cost) / v.visitors;
  return {
    ra,
    rb,
    diff,
    low,
    high,
    enough,
    winner,
    lift: ra ? diff / ra : null,
    impact: (perVisitor(b) - perVisitor(a)) * 1000,
  };
}

export function fromGrowth(
  data: Pick<GrowthOverview, 'sessions' | 'orders' | 'observations' | 'partial'>,
  a: Variant,
  b: Variant,
  metric: Metric,
) {
  if (data.partial || data.sessions.length >= 1000)
    throw new Error('Amostra possivelmente incompleta. Encurte o período.');
  const ids = [a.publication.trim(), b.publication.trim()];
  if (!ids[0] || !ids[1] || ids[0] === ids[1]) throw new Error('Escolha duas publicações diferentes.');
  const sessions = data.sessions.filter((s) => s.visitorKey && ids.includes(s.publicationId));
  const exposed = ids.map(
    (id) => new Set(sessions.filter((s) => s.publicationId === id).map((s) => s.visitorKey)),
  );
  const mixed = new Set([...exposed[0]].filter((k) => exposed[1].has(k)));
  const groups = [a, b].map((v, i) => {
    const matching = sessions.filter((s) => s.publicationId === ids[i] && !mixed.has(s.visitorKey));
    const visitors = new Set(matching.map((s) => s.visitorKey));
    const orders = data.orders.filter(
      (o) =>
        o.status === 'paid' && o.visitorKey && visitors.has(o.visitorKey) && o.attribution?.utmContent === ids[i],
    );
    const converted =
      metric === 'Compra'
        ? new Set(orders.map((o) => o.visitorKey))
        : new Set(matching.filter((s) => s.steps[steps[metric]]).map((s) => s.visitorKey));
    const spend = data.observations?.filter((o) => o.publicationId === ids[i]) ?? [];
    return {
      ...v,
      visitors: visitors.size,
      conversions: converted.size,
      revenue: rounded(orders.reduce((sum, o) => sum + o.amount, 0)),
      cost: spend.reduce((sum, o) => sum + o.spendCents, 0) / 100,
    };
  });
  return { groups, excluded: mixed.size };
}
