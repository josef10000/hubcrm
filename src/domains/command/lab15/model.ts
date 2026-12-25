import type { Plan } from '../laboratory';
export const assumptions = {
  cash: 10000,
  growth: 2,
  loss: 0,
  ads: 100,
  extra: 0,
  reinvest: 0,
  months: 12,
  launches: 0,
};
export type Settings = typeof assumptions;
export function forecast(plan: Plan, options: Settings) {
  let seed = 15;
  const sample = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const simulate = (s: Settings, random = false) => {
    let balance = s.cash,
      extraVisits = 0,
      low = balance;
    const curve = [];
    for (let month = 0; month < s.months; month++) {
      const visitors = Math.ceil(
        (((plan.products + month * s.launches) * plan.daily * plan.days * 100) / plan.conversion) *
          (1 + s.growth / 100) ** month *
          (1 - s.loss / 100) +
          extraVisits,
      );
      const rate = Math.min(
        1,
        (plan.conversion / 100) * (1 + ((random ? sample() * 2 - 1 : 0) * plan.variation) / 100),
      );
      const orders = Math.round(visitors * rate);
      const gross = orders * plan.price;
      const revenue = gross * (1 - plan.returns / 100);
      const cpc = (plan.cpc * s.ads) / 100;
      const profit =
        revenue * (1 - plan.tax / 100) -
        (gross * plan.fee) / 100 -
        orders * plan.unit -
        visitors * cpc -
        plan.fixed -
        plan.ai -
        plan.hosting -
        s.extra;
      balance += profit;
      low = Math.min(low, balance);
      extraVisits = cpc > 0 ? Math.floor((Math.max(0, profit) * s.reinvest) / 100 / cpc) : 0;
      if (
        !Number.isSafeInteger(Math.round(balance * 100)) ||
        !Number.isSafeInteger(visitors) ||
        !Number.isSafeInteger(Math.round(gross * 100))
      )
        throw Error('Limite de cálculo excedido');
      curve.push({ balance, profit, revenue, orders });
    }
    return { curve, low, last: curve[curve.length - 1] };
  };
  const baseline = simulate({ ...assumptions, cash: options.cash, growth: 0, months: options.months });
  const result = simulate(options);
  const stress = simulate({ ...options, ads: options.ads * 2, loss: Math.min(100, options.loss + 25) });
  const outcomes = Array.from({ length: 1000 }, () => simulate(options, true));
  const sorted = outcomes.map((o) => o.last.balance).sort((a, b) => a - b);
  return {
    result,
    baseline,
    stress,
    goal: outcomes.filter((o) => o.last.revenue >= plan.target).length / 1000,
    risk: outcomes.filter((o) => o.low < 0).length / 1000,
    p10: sorted[99],
    median: sorted[499],
    p90: sorted[899],
    sensitivity: [
      [
        'Custo por visita +10%',
        simulate({ ...options, ads: options.ads * 1.1 }).last.balance - result.last.balance,
      ],
      [
        'Tráfego −10 p.p.',
        simulate({ ...options, loss: Math.min(100, options.loss + 10) }).last.balance - result.last.balance,
      ],
    ] as const,
  };
}
export const sampleShop = {
  name: 'Caderno Aurora',
  visits: 100000,
  conversion: 5,
  price: 20,
  inventory: 4000,
  failure: 0,
  returns: 3,
  approval: 90,
};
export function trial(shop: typeof sampleShop) {
  const checkouts = Math.floor((shop.visits * shop.conversion) / 100);
  const attempts = Math.floor((checkouts * shop.approval) / 100);
  const errors = Math.round((attempts * shop.failure) / 100);
  const paid = Math.min(shop.inventory, attempts - errors);
  const shortage = attempts - errors - paid;
  const returned = Math.round((paid * shop.returns) / 100);
  return {
    checkouts,
    attempts,
    errors,
    paid,
    shortage,
    returned,
    remaining: shop.inventory - paid + returned,
    net: ((paid - returned) * Math.round(shop.price * 100)) / 100,
  };
}
