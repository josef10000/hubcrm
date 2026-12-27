import { simples78, type Annex } from './regimes78.js';
import { version148 } from './tax148.js';
import { factor78 } from './mei78.js';

export type Launch188 = {
  month: string;
  price: number;
  fx: number;
  units: number;
  variable: number;
  fee: number;
  ads: number;
  fixed: number;
  employees: number;
  salary: number;
  payrollRate: number;
  proLabore: number;
  withholdings: number[];
  credit: number;
  mode: 'manual' | Annex;
  rate: number;
  annual: number;
};
const safe = (...ns: number[]) => {
  if (ns.some((n) => !Number.isSafeInteger(n) || n < 0 || n >= 1e12))
    throw Error('Revise os valores. A base máxima é inferior a R$ 10 bilhões.');
};
const ratio = (cents: number, num: number, den = 10000) =>
  Number((BigInt(cents) * BigInt(num) + BigInt(Math.floor(den / 2))) / BigInt(den));
export function parse188(s: string, places = 2) {
  const clean = s.trim().replace(',', '.');
  if (!new RegExp('^\\d{1,10}' + (places ? '(\\.\\d{1,' + places + '})?' : '') + '$').test(clean))
    throw Error('Preencha os campos com valores positivos ou zero, sem separador de milhar.');
  const [whole, fraction = ''] = clean.split('.');
  const value = Number(whole + fraction.padEnd(places, '0'));
  safe(value);
  return value;
}
export function launch188(x: Launch188) {
  safe(
    x.price,
    x.fx,
    x.units,
    x.variable,
    x.fee,
    x.ads,
    x.fixed,
    x.employees,
    x.salary,
    x.payrollRate,
    x.proLabore,
    x.credit,
    x.rate,
    x.annual,
    ...x.withholdings,
  );
  if (!x.units || !x.fx || !x.price || x.units > 1000000)
    throw Error('Informe preço e câmbio positivos e de 1 a 1 milhão de vendas.');
  if (x.employees && !x.salary) throw Error('Preencha o salário mensal para os funcionários.');
  if (x.fee > 10000 || x.rate > 10000 || x.withholdings.reduce((a, b) => a + b, 0) > 10000)
    throw Error('Revise os percentuais. Confira se as retenções somadas passam de 100%.');
  if (x.mode !== 'manual' && !version148(x.month))
    throw Error('Sem tabela revisada para o mês. Use uma carga manual apenas para planejar.');
  const price = ratio(x.price, x.fx, 1000000);
  if (!price) throw Error('O preço convertido ficou abaixo de um centavo.');
  const revenue = price * x.units;
  const payroll = x.employees * x.salary;
  const operating = (x.ads + x.variable) * x.units;
  safe(price, revenue, payroll, operating);
  const personnel = payroll + ratio(payroll, x.payrollRate) + x.proLabore;
  safe(personnel);
  const fees = ratio(price, x.fee) * x.units;
  const tax = x.mode === 'manual' ? ratio(revenue, x.rate) : simples78(x.mode, x.annual, revenue).amount;
  const withheld = x.withholdings.map((rate) => ratio(revenue, rate));
  const totalHeld = withheld.reduce((a, b) => a + b, 0);
  const grossCash = revenue - fees - totalHeld;
  const profit = revenue - operating - fees - x.fixed - personnel - tax;
  return {
    price,
    revenue,
    operating,
    fees,
    withheld,
    totalHeld,
    grossCash,
    tax,
    profit,
    personnel,
    margin: (profit * 100) / revenue,
    unitProfit: Math.sign(profit) * ratio(Math.abs(profit), 1, x.units),
    netTaxAfterCredit: Math.max(0, tax - x.credit),
    unusedCredit: Math.max(0, x.credit - tax),
  };
}
export function factorScenario188(
  month: string,
  rbt12: number,
  fs12: number,
  eligible: number,
  subject: number,
) {
  safe(rbt12, fs12, eligible, subject);
  if (!version148(month) || !rbt12) throw Error('Fator R indisponível para este período ou base.');
  const compare = (pay: number) => {
    const factor = factor78(rbt12, pay);
    const annex = factor >= 28 ? 'III' : 'V';
    return { factor, annex, tax: simples78(annex, rbt12, subject).amount };
  };
  const current = compare(fs12),
    proposed = compare(fs12 + eligible);
  return {
    current,
    proposed,
    saving: current.tax - proposed.tax,
    gap: Math.max(0, Math.ceil((rbt12 * 28) / 100) - fs12),
  };
}
export function thresholds188(
  month: string,
  opening: string,
  annual: number,
  domestic: number,
  exported: number,
) {
  safe(annual, domestic, exported);
  if (
    !version148(month) ||
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(opening) ||
    opening > month ||
    ![180000000, 360000000].includes(annual)
  )
    throw Error('Confirme o sublimite da UF, a data de abertura e a vigência da tabela.');
  const count = opening.startsWith(month.slice(0, 4)) ? 13 - Number(opening.slice(5)) : 12;
  const ceiling = (annual * count) / 12;
  const check = (amount: number) => ({
    amount,
    room: ceiling - amount,
    over20: amount > (ceiling * 6) / 5,
    federal: (480000000 * count) / 12 - amount,
  });
  return { ceiling, domestic: check(domestic), exported: check(exported) };
}
