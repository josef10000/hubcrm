export const accounts: Record<string, string> = {
  '1.1.01': 'Caixa e bancos',
  '1.1.02': 'Clientes',
  '1.1.03': 'Estoque',
  '1.1.04': 'Valores a receber de gateways',
  '1.2.01': 'Imobilizado',
  '1.2.02': 'Depreciação acumulada',
  '1.2.03': 'Intangível',
  '1.2.04': 'Amortização acumulada',
  '2.1.01': 'Fornecedores',
  '2.1.02': 'Tributos a recolher',
  '2.1.03': 'Folha a pagar',
  '2.1.04': 'Receita diferida',
  '2.2.01': 'Empréstimos de sócios',
  '3.1.01': 'Capital social',
  '3.1.02': 'Lucros acumulados',
  '3.1.03': 'Distribuição de lucros',
  '4.1.01': 'Receita de vendas',
  '4.1.02': 'Serviços e assinaturas',
  '4.1.03': 'Comissões recebidas',
  '4.2.01': 'Devoluções',
  '4.2.02': 'Tributos sobre vendas',
  '5.1.01': 'CMV',
  '5.1.02': 'Publicidade',
  '5.1.03': 'Taxas de pagamento',
  '5.1.04': 'Frete',
  '5.1.05': 'Pró-labore',
  '5.1.06': 'Folha e encargos',
  '5.1.07': 'Depreciação',
  '5.1.08': 'Amortização',
  '5.1.09': 'Despesas gerais',
  '5.1.10': 'Variação cambial',
  '5.1.11': 'Impostos sobre o lucro',
};
export const lines = [
  'Digital',
  'SaaS',
  'Afiliados',
  'E-commerce',
  'Serviços',
  'Exterior',
  'Publicidade',
  'Administrativo',
];
export const regimes = [
  'MEI',
  'Lucro Arbitrado',
  'Simples Nacional',
  'Lucro Presumido',
  'Lucro Real',
  'Outro',
];
export const taxes = [
  'DAS',
  'ISS',
  'ICMS',
  'IRPJ',
  'CSLL',
  'PIS',
  'Cofins',
  'IBS',
  'CBS',
  'Retenção',
  'INSS',
  'FGTS',
  'Outro',
];
export const folders = [
  'NF-e',
  'NFS-e',
  'NFC-e',
  'XML recebido',
  'DANFE',
  'Nota cancelada',
  'Devolução',
  'Extrato',
  'Comprovante',
  'Guia',
  'Contrato',
  'Folha',
  'Societário',
  'Inventário',
  'Imobilizado',
  'Relatório',
];
export const checks = [
  'Extratos e saldos conferidos',
  'Recebimentos, taxas e estornos conferidos',
  'Documentos e notas revisados',
  'Folha e sócios revisados',
  'Estoque e CMV revisados',
  'Obrigações fiscais conferidas',
  'Saldos iniciais e livros revisados',
];
export type Posting = {
  date: string;
  memo: string;
  amount: number;
  debit: string;
  credit: string;
  line: string;
  center: string;
  brand: string;
  product: string;
  source: string;
  flow: string;
};
export type Duty = {
  fixed?: number;
  name: string;
  date: string;
  base: number;
  rate: number;
  paid: boolean;
  ref: string;
};
export type File58 = {
  invoice?: { key: string; cents: number; issued: string; model: string; outgoing: boolean };
  name: string;
  folder: string;
  ref: string;
  hash: string;
  id: string;
};
export type Book = {
  policyRevision?: number;
  policyConflict?: boolean;
  idleReason?: string;
  mei?: import('./mei78.js').MeiReport;
  fiscal?: import('./fiscal78.js').Item78[];
  version: number;
  closed: boolean;
  agentId: string;
  checks: string[];
  regime: string;
  entries: Posting[];
  duties: Duty[];
  files: File58[];
  history: { at: number; action: string; reason: string }[];
};
export const emptyBook = (): Book => ({
  version: 0,
  closed: false,
  agentId: '',
  checks: [],
  regime: '',
  entries: [],
  duties: [],
  files: [],
  history: [],
});
export const taxAmount = (d: Duty) => d.fixed ?? Math.round((d.base * d.rate) / 10000);
export function cnpjValid(s: string) {
  if (!/^[A-Z0-9]{12}\d{2}$/.test(s) || /^(.)\1+$/.test(s)) return false;
  for (const n of [12, 13]) {
    const sum = [...s.slice(0, n)].reduce(
      (a, x, i) => a + (x.charCodeAt(0) - 48) * (2 + ((n - 1 - i) % 8)),
      0,
    );
    if (((11 - (sum % 11)) % 11) % 10 !== Number(s[n])) return false;
  }
  return true;
}
export function statements(rows: Posting[]) {
  const trial = Object.entries(accounts).map(([code, name]) => {
    let debit = 0,
      credit = 0;
    for (const r of rows) {
      if (r.debit === code) debit += r.amount;
      if (r.credit === code) credit += r.amount;
    }
    return { code, name, debit, credit, balance: debit - credit };
  });
  const group = (prefix: string) =>
    trial.filter((a) => a.code.startsWith(prefix)).reduce((a, b) => a + b.balance, 0);
  const revenue = -group('4'),
    expense = group('5'),
    profit = revenue - expense,
    assets = group('1'),
    liabilities = -group('2'),
    equity = -group('3');
  const flows: Record<string, number> = {};
  for (const r of rows) {
    const cash = Number(r.debit === '1.1.01') - Number(r.credit === '1.1.01');
    if (cash) flows[r.flow] = (flows[r.flow] || 0) + cash * r.amount;
  }
  return {
    trial,
    flows,
    revenue,
    expense,
    profit,
    assets,
    liabilities,
    equity,
    cash: group('1.1.01'),
    balanced:
      assets === liabilities + equity + profit &&
      rows.every(
        (r) =>
          Number.isSafeInteger(r.amount) &&
          r.amount > 0 &&
          r.debit !== r.credit &&
          Object.hasOwn(accounts, r.debit) &&
          Object.hasOwn(accounts, r.credit),
      ),
  };
}
export const canBeIdle148 = (book: Book) =>
  !book.entries.length &&
  !book.duties.some((d) => d.base > 0 && d.name !== 'DAS') &&
  !book.files.some((f) => f.invoice) &&
  !book.mei?.amounts.some(Boolean) &&
  !book.mei?.employees;
export function review(b: Book) {
  const s = statements(b.entries);
  const blockers = checks.filter((c) => !b.checks.includes(c));
  if (!b.regime) blockers.push('Definir regime');
  if (b.regime === 'MEI') {
    if (!b.mei) blockers.push('Salvar relatório mensal MEI, inclusive com receita zero');
    if (b.mei?.incidence === 'A confirmar') blockers.push('Confirmar incidência do MEI');
    if (!b.fiscal?.some((item) => item.area === 'profile')) blockers.push('Revisar cadastro MEI');
  }
  const idle = !!b.idleReason && canBeIdle148(b);
  if (b.policyConflict) blockers.push('Revisar a mudança de regime no Financeiro');
  if (!b.entries.length && !idle) blockers.push('Registrar partidas');
  if (!s.balanced) blockers.push('Revisar partidas');
  if (!b.files.length && !idle) blockers.push('Anexar documentação');
  const unlinked = b.entries.filter(
    (e) =>
      e.credit.startsWith('4.1.') &&
      !b.files.some((f) => f.ref === e.source && ['NF-e', 'NFS-e', 'NFC-e'].includes(f.folder)),
  ).length;
  const reserve = b.duties.reduce((a, d) => a + (d.paid ? 0 : taxAmount(d)), 0);
  return {
    blockers,
    unlinked,
    reserve,
    profit: s.profit,
    cash: s.cash,
    open: b.duties.filter((d) => !d.paid).length,
  };
}
export function csv58(rows: unknown[][]) {
  return (
    '\uFEFF' +
    rows
      .map((row) =>
        row
          .map((v) => {
            let s = String(v);
            if (typeof v === 'string' && /^\s*[=+@-]/.test(s)) s = "'" + s;
            return '"' + s.replaceAll('"', '""') + '"';
          })
          .join(';'),
      )
      .join('\r\n')
  );
}
