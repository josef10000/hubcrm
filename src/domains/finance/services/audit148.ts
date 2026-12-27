import type { Transaction } from '@/types';
import { statements, type Book } from '@/shared/books58';
import { calendar108 } from '@/shared/fiscal108';

// The Asaas reversal handler keeps the original amount and deducts cumulative refunds
// from amount and netAmount. Never deduct refundCents from either a second time.
type Payment148 = Transaction & {
  originalAmount?: number;
  refundCents?: number;
  reversalStatus?: string;
};
const cents = (value: number) => Math.round(value * 100);
const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' });
export function settlement148(t: Payment148) {
  const incoming = t.type === 'INCOME';
  const amount = cents(t.amount);
  const fee = incoming ? cents(t.gatewayFee ?? 0) : 0;
  const refund = incoming ? (t.refundCents ?? 0) : 0;
  const disputed = t.reversalStatus === 'chargeback';
  const gross = incoming && t.originalAmount != null ? cents(t.originalAmount) : amount + refund;
  const net = incoming ? (t.netAmount != null ? cents(t.netAmount) : amount - fee) : -amount;
  const stamp = new Date(t.paymentDate || t.date);
  const date = Number.isNaN(stamp.getTime()) ? '' : day.format(stamp);
  const valid =
    [amount, fee, refund, gross].every((v) => Number.isSafeInteger(v) && v >= 0) && Number.isSafeInteger(net);
  return {
    id: t.id,
    label: t.description,
    date,
    amount,
    gross,
    net,
    fee,
    refund,
    disputed,
    incoming,
    valid,
    account: t.bankAccountId,
    mismatch: !valid || gross - refund !== amount || (incoming && net !== amount - fee),
  };
}

export function audit148(paid: Transaction[], book: Book, month: string) {
  const entries = new Map(book.entries.map((e) => [e.source, e]));
  const byRef = new Map<string, Book['files']>();
  for (const file of book.files) {
    if (!file.invoice && !['NF-e', 'NFC-e', 'NFS-e'].includes(file.folder)) continue;
    const known = byRef.get(file.ref) || [];
    known.push(file);
    byRef.set(file.ref, known);
  }
  const all = paid.map(settlement148).filter((x) => x.date.startsWith(month));
  const total = { gross: 0, fees: 0, refunds: 0, disputes: 0, net: 0, spent: 0, invalid: 0 };
  const records = all.map((row) => {
    const e = entries.get(row.id);
    const docs = byRef.get(row.id) || [];
    const issues: string[] = [];
    if (!row.valid) {
      total.invalid++;
      issues.push('Valor inválido · fora dos totais');
    } else if (row.incoming) {
      total.gross += row.gross;
      total.fees += row.fee;
      total.net += row.net;
      if (row.disputed) total.disputes += row.refund;
      else total.refunds += row.refund;
      if (row.mismatch) issues.push('Divergência entre bruto, ajustes e líquido');
      if (row.disputed) issues.push('Contestação em aberto · confirmar no gateway');
      else if (row.refund) issues.push('Estorno registrado · conferir data e contrapartida');
    } else total.spent += row.amount;
    if (!e) issues.push('Pagamento sem partida vinculada');
    else if (e.amount !== row.gross) issues.push('Partida diferente do valor original');
    if (!docs.length && e?.credit.startsWith('4.1.')) issues.push('Receita sem nota vinculada');
    if (docs.length > 1) issues.push('Vários documentos na mesma referência');
    if (docs.some((f) => f.invoice && f.invoice.outgoing !== row.incoming))
      issues.push('Conferir sentido da operação e documento');
    if (docs.some((f) => f.invoice && f.invoice.cents !== row.gross))
      issues.push('Total do XML diferente do valor original');
    if (docs.some((f) => f.invoice && (f.invoice.issued || '').slice(0, 7) !== month))
      issues.push('XML emitido em outra competência');
    return { ...row, issues, entry: e?.amount, documents: docs.map((f) => f.name) };
  });
  const ledger = statements(book.entries);
  const balance = (code: string) => ledger.trial.find((x) => x.code === code)?.balance ?? 0;
  const differences = [
    { label: 'Taxas de pagamento', paid: total.fees, book: balance('5.1.03') },
    { label: 'Estornos confirmados e devoluções', paid: total.refunds, book: balance('4.2.01') },
    { label: 'Movimento líquido', paid: total.net - total.spent, book: ledger.cash },
  ];
  const alerts = records.filter((x) => x.issues.length);
  return { records, total, differences, alerts };
}

type AgendaItem = {
  name: string;
  date: string;
  state: string;
  proposed: boolean;
  period: string;
  reminder: string;
};
export function agenda148(book: Book, month: string, today = day.format(new Date())) {
  const all: AgendaItem[] = calendar108(book).map((x) => ({
    ...x,
    proposed: false,
    period: ['DASN-SIMEI', 'DEFIS'].includes(x.name) ? month.slice(0, 4) : month,
    reminder: '',
  }));
  const year = Number(month.slice(0, 4));
  const next = new Date(month + '-01T12:00:00Z');
  next.setUTCMonth(next.getUTCMonth() + 1);
  const monthly = next.toISOString().slice(0, 7) + '-20';
  function propose(name: string, date: string, period = month) {
    if (!all.some((x) => x.name === name))
      all.push({ name, date, period, state: 'Confirmar no portal', proposed: true, reminder: '' });
  }
  if (book.regime === 'MEI') {
    propose('DAS', monthly);
    propose('DASN-SIMEI', year + 1 + '-05-31', String(year));
  }
  if (book.regime === 'Simples Nacional') {
    propose('DAS', monthly);
    propose('PGDAS-D', monthly);
    propose('DEFIS', year + 1 + '-03-31', String(year));
  }
  for (const item of all) {
    if (['Pago', 'Recibo registrado', 'Dispensada'].includes(item.state)) continue;
    const offset = Math.round((Date.parse(item.date) - Date.parse(today)) / 86400000);
    const weekend = [0, 6].includes(new Date(item.date).getUTCDay());
    item.reminder =
      offset < 0
        ? 'Data ultrapassada'
        : offset === 0
          ? 'Hoje'
          : offset === 1
            ? 'Amanhã'
            : 'Em ' + offset + ' dias';
    if (weekend) item.reminder += ' · fim de semana';
  }
  return all.sort((a, b) => a.date.localeCompare(b.date));
}

type ReadinessContext = {
  events?: { form: string; period: string; kind: string; reference: string }[];
  mei?: { blockers: string[]; excess: boolean };
  simple?: { month: string; regime: string; unclassified: number; closed: boolean }[];
};
export function readiness148(item: AgendaItem, context: ReadinessContext) {
  const receipt = context.events?.find(
    (e) => e.form === item.name && e.period === item.period && e.kind !== 'Revisão',
  );
  if (receipt)
    return 'Registro manual · ' + receipt.kind + ' · ' + receipt.reference + ' · validar no portal';
  if (item.state === 'Dispensada') return 'Conferir fundamento da dispensa';
  if (item.state === 'Recibo registrado') return 'Validar recibo no portal';
  if (item.state === 'Pago') return 'Conferir comprovante e baixa';
  if (item.name === 'DASN-SIMEI') {
    if (!context.mei) return 'Preparar prévia anual em Declarações e recibos';
    if (context.mei.excess) return 'Revisar excesso e data do desenquadramento';
    if (context.mei.blockers.length) return 'Resolver períodos pendentes na prévia anual';
    return 'Prévia disponível · conferir e aprovar internamente';
  }
  if (item.name === 'PGDAS-D' || item.name === 'DEFIS') {
    if (!context.simple) return 'Preparar conferência do Simples em Declarações e recibos';
    const scope =
      item.name === 'PGDAS-D' ? context.simple.filter((x) => x.month === item.period) : context.simple;
    if (!scope.length || (item.name === 'DEFIS' && scope.length < 12))
      return 'Conferir meses faltantes, abertura e opção pelo Simples';
    if (scope.some((x) => x.regime !== 'Simples Nacional')) return 'Verificar mudança de regime no período';
    if (scope.some((x) => x.unclassified || !x.closed)) return 'Revisar classificação e fechar competências';
    return 'Bases internas disponíveis · realizar apuração oficial';
  }
  return item.proposed ? 'Consultar guia oficial e registrar em Tributos' : 'Conferir documento e prazo';
}
