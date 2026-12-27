import { statements, taxAmount, type Book, type Posting } from './books58.js';

type Row = [string, number];
const cents = (raw: string) => Math.round(Number(raw) * 100);
const index = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7));
const net = (r: Posting, prefix: string) =>
  (Number(r.credit.startsWith(prefix)) - Number(r.debit.startsWith(prefix))) * r.amount;

export function assets188(book: Book, month: string) {
  return (book.fiscal || [])
    .filter((x) => x.area === 'asset')
    .map(({ values: v }) => {
      const cost = cents(v[2]),
        base = cost - cents(v[3]),
        life = Number(v[4]);
      const elapsed = index(month) - index(v[1]) + 1;
      // Difference of cumulative amounts carries fractional cents to the next month.
      const cumulative = (n: number) =>
        Number(
          (BigInt(base) * BigInt(Math.max(0, Math.min(life, n))) + BigInt(Math.floor(life / 2))) /
            BigInt(life),
        );
      const accrued = cumulative(elapsed);
      return {
        name: v[0],
        kind: v[5],
        due: accrued - cumulative(elapsed - 1),
        accrued,
        remaining: cost - accrued,
        active: elapsed > 0,
      };
    });
}

export function accounting188(book: Book, month: string) {
  const opening = book.entries.filter((e) => e.flow === 'Abertura');
  const movement = book.entries.filter((e) => e.flow !== 'Abertura');
  const start = statements(opening),
    current = statements(movement),
    end = statements(book.entries);
  const balance = (s: typeof end, prefix: string) =>
    s.trial.reduce((n, a) => n + (a.code.startsWith(prefix) ? a.balance : 0), 0);
  const retained = -balance(end, '3.1.02') - balance(end, '3.1.03') + current.profit;
  const pl = end.equity + current.profit;
  const gross = -balance(current, '4.1.'),
    cost = balance(current, '5.1.01');
  const profitTax = balance(current, '5.1.11');
  const reports: Record<string, Row[]> = {
    'Balanço patrimonial': [
      ['Ativo circulante', balance(end, '1.1.')],
      ['Ativo não circulante', balance(end, '1.2.')],
      ['Ativo total', end.assets],
      ['Passivo circulante', -balance(end, '2.1.')],
      ['Passivo não circulante', -balance(end, '2.2.')],
      ['Patrimônio líquido', pl],
      ['Passivo + patrimônio líquido', end.liabilities + pl],
    ],
    'DRE · resultado do período': [
      ['Receita bruta', gross],
      ['Devoluções', -balance(current, '4.2.01')],
      ['Tributos sobre vendas', -balance(current, '4.2.02')],
      ['Receita líquida', current.revenue],
      ['CMV', -cost],
      ['Lucro bruto', current.revenue - cost],
      ...current.trial
        .filter((a) => a.code.startsWith('5.') && !['5.1.01', '5.1.11'].includes(a.code))
        .map((a): Row => [a.name, -a.balance]),
      ['Resultado antes de impostos sobre lucro', current.profit + profitTax],
      ['Impostos sobre lucro', -profitTax],
      ['Resultado líquido', current.profit],
    ],
    'DFC · fluxo de caixa direto': [
      ['Caixa inicial', start.cash],
      ...['Operacional', 'Investimento', 'Financiamento'].map((k): Row => [k, current.flows[k] || 0]),
      ['Variação de caixa', current.cash],
      ['Caixa final', end.cash],
    ],
    'DMPL · mutações do patrimônio': [
      ['Patrimônio inicial', start.equity],
      ['Variação do capital social', -balance(current, '3.1.01')],
      ['Variação de lucros acumulados', -balance(current, '3.1.02')],
      ['Distribuições e estornos', -balance(current, '3.1.03')],
      ['Resultado do período', current.profit],
      ['Patrimônio final', pl],
    ],
  };
  const assets = assets188(book, month);
  const differences = ['Depreciação', 'Amortização'].map((kind, i) => {
    const scheduled = assets.filter((a) => a.kind === kind).reduce((n, a) => n + a.due, 0);
    const posted = balance(current, i ? '5.1.08' : '5.1.07');
    return { kind, scheduled, posted, variance: scheduled - posted };
  });
  const reserve = book.duties.reduce((n, d) => (d.paid ? n : n + taxAmount(d)), 0);
  const otherPayables = end.trial
    .filter((a) => a.code.startsWith('2.1.') && a.code !== '2.1.02')
    .reduce((n, a) => n + Math.max(0, -a.balance), 0);
  const freeCash = end.cash - otherPayables - Math.max(reserve, -balance(end, '2.1.02'));
  const alerts: string[] = [];
  if (!opening.length) alerts.push('Sem partidas de abertura. Confira os saldos iniciais.');
  if (opening.some((r) => /^[45]/.test(r.credit) || /^[45]/.test(r.debit)))
    alerts.push('Abertura com conta de resultado. Revise a classificação.');
  if (!end.balanced || end.assets !== pl + end.liabilities) alerts.push('Balanço inconsistente.');
  if (differences.some((d) => d.variance !== 0)) alerts.push('Apropriações de bens divergem do livro.');
  if (!book.closed) alerts.push('Competência em aberto.');
  const distribution = alerts.length ? null : Math.max(0, Math.min(retained, freeCash));

  const grouped = new Map<
    string,
    { name: string; gross: number; deductions: number; cost: number; profit: number; reserve: number }
  >();
  const sales: { source: string; name: string; amount: number; reserve: number }[] = [];
  let total = 0;
  for (const e of movement) {
    const g = net(e, '4.1.'),
      deductions = -net(e, '4.2.'),
      cost = -net(e, '5.');
    if (!g && !deductions && !cost) continue;
    const name = e.product.trim();
    const row = grouped.get(name) || { name, gross: 0, deductions: 0, cost: 0, profit: 0, reserve: 0 };
    row.gross += g;
    row.deductions += deductions;
    row.cost += cost;
    row.profit += g - deductions - cost;
    grouped.set(name, row);
    if (g > 0) {
      sales.push({ source: e.source, name, amount: g, reserve: 0 });
      total += g;
    }
  }
  // Allocate remaining duties only once, independently of expense recognition.
  if (total > 0 && reserve > 0) {
    const denominator = BigInt(total);
    let left = reserve;
    const sorted = sales
      .map((s) => {
        const product = BigInt(reserve) * BigInt(s.amount);
        s.reserve = Number(product / denominator);
        left -= s.reserve;
        return { s, rem: product % denominator };
      })
      .sort((a, b) => (a.rem === b.rem ? a.s.source.localeCompare(b.s.source) : a.rem > b.rem ? -1 : 1));
    for (let i = 0; i < left; i++) sorted[i].s.reserve++;
    for (const s of sales) grouped.get(s.name)!.reserve += s.reserve;
  }
  const products = Array.from(grouped.values()).sort((a, b) => b.profit - a.profit);
  return { reports, assets, differences, reserve, freeCash, retained, alerts, distribution, products, sales };
}
