import { expansion } from './intelligence26/model';
import { effectivePlan, project, type Plan } from './laboratory';
export const defaults37 = { more: 0, traffic: 0, lost: 0, priceChange: 0, server: 0, draw: 0, cash: 0 };
export function twin(plan: Plan, v: typeof defaults37) {
  const p = effectivePlan(plan);
  if (
    !p ||
    !project(plan) ||
    Object.values(v).some((x) => !Number.isFinite(x) || Math.abs(x) > 1e8) ||
    !Number.isInteger(v.more) ||
    v.more < 0 ||
    v.lost < 0 ||
    v.lost > 100 ||
    v.priceChange <= -100 ||
    v.traffic < -100 ||
    Math.min(v.server, v.draw, v.cash) < 0
  )
    return null;
  const scenario = expansion(plan, v.more, v.traffic, v.server, v.lost, v.priceChange);
  if (!scenario) return null;
  const { changed: out, contribution } = scenario;
  const target = contribution > 0 ? Math.ceil((out.fixedCosts + v.draw) / contribution) : null;
  const rows = out.results.map((r) => {
    return { ...r, ...cash37(r.profit, v.draw, v.cash) };
  });
  const mix = (
    plan.mix?.length ? plan.mix : [{ name: 'Produto médio', price: p.price, unit: p.unit, daily: p.daily }]
  ).map((x) => {
    const unit =
      x.price * (1 + v.priceChange / 100) * ((1 - p.returns / 100) * (1 - p.tax / 100) - p.fee / 100) -
      x.unit -
      (p.cpc * 100) / p.conversion;
    return { name: x.name, unit, orders: unit > 0 ? Math.ceil((out.fixedCosts + v.draw) / unit) : null };
  });
  return { rows, target, mix, advertising: out.advertising };
}

export function cash37(profit: number, draw: number, cash: number) {
  const net = Math.round((profit - draw) * 100) / 100;
  return {
    net,
    months: net < 0 ? Math.floor(Math.round(cash * 100) / Math.round(-net * 100)) : null,
    year: cash + 12 * net,
  };
}
