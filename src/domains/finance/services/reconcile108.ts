import { audit148 } from './audit148';
import { parseOFX } from '@/lib/ofxParser';
import type { Book } from '@/shared/books58';
import type { Transaction } from '@/types';
import { z } from 'zod';
type Row = { date: string; cents: number; memo: string; bankId?: string };
export function statement108(raw: string): Row[] {
  const fail = () => {
    throw Error('Confira o formato do extrato. Use até 5000 linhas e valores com duas casas.');
  };
  const ofx = raw.includes('<STMTTRN>');
  const lines = raw.trim().split(/\r?\n/);
  if (!ofx && !/^data;valor;descri[cç][aã]o$/i.test(lines.shift() || '')) return fail();
  if (ofx) {
    const tags = raw.match(/<STMTTRN>/g) || [];
    const dates = [...raw.matchAll(/<DTPOSTED>([^<\r\n]*)/g)];
    const amounts = [...raw.matchAll(/<TRNAMT>([^<\r\n]*)/g)];
    if (
      tags.length !== dates.length ||
      tags.length !== amounts.length ||
      amounts.some((m) => !/^[-+]?\d+([,.]\d{1,2})?$/.test(m[1].trim())) ||
      dates.some(
        (m) =>
          !z.iso.date().safeParse(m[1].slice(0, 8).replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3')).success,
      )
    )
      return fail();
  }
  const bankIds = ofx
    ? raw
        .split('<STMTTRN>')
        .slice(1)
        .map((block) => block.match(/<FITID>([^<\r\n]+)/)?.[1]?.trim())
    : [];
  const rows = ofx
    ? parseOFX(raw).map((x, i) => ({
        ...(bankIds[i] ? { bankId: bankIds[i] } : {}),
        date: x.date.toLocaleDateString('sv-SE'),
        cents: Math.round(x.amount * 100),
        memo: x.memo,
      }))
    : lines.map((line) => {
        const [rawDate, rawValue, ...memo] = line.split(';');
        const date = rawDate.trim().replace(/^(\d\d)\/(\d\d)\/(\d{4})$/, '$3-$2-$1');
        const value = rawValue
          ?.trim()
          .replace(
            /^([-+]?\d{1,3})((?:\.\d{3})+),(\d{2})$/,
            (_, start: string, thousands: string, end: string) =>
              start + thousands.replace(/\./g, '') + ',' + end,
          );
        if (!/^[-+]?\d+([,.]\d{1,2})?$/.test(value) || !memo.length) return fail();
        return { date, cents: Math.round(Number(value.replace(',', '.')) * 100), memo: memo.join(';') };
      });
  if (
    !rows.length ||
    rows.length > 5000 ||
    (ofx && rows.length !== raw.split('<STMTTRN>').length - 1) ||
    rows.some((x) => !z.iso.date().safeParse(x.date).success || !Number.isSafeInteger(x.cents))
  )
    return fail();
  return rows;
}
export function reconcile108(rows: Row[], paid: Transaction[], book: Book, month: string) {
  const { records } = audit148(paid, book, month);
  type Settlement = (typeof records)[number];
  type Candidate = { basis: string; items: Settlement[] };
  const matches = new Map<string, Candidate[]>();
  const groups = new Map<string, Settlement[]>();
  const bankCounts = new Map<string, number>();
  function add(date: string, value: number, basis: string, items: Settlement[]) {
    if (!value || !Number.isSafeInteger(value)) return;
    const key = date + '_' + value;
    const candidates = matches.get(key) || [];
    candidates.push({ basis, items });
    matches.set(key, candidates);
  }
  for (const t of records) {
    if (!t.valid) continue;
    add(t.date, t.net, t.incoming ? 'Líquido' : 'Saída', [t]);
    if (!t.incoming) continue;
    if (t.gross !== t.net) add(t.date, t.gross, 'Bruto original', [t]);
    if (!t.account || t.disputed || t.refund || t.mismatch || t.net <= 0) continue;
    const group = t.date + '_' + t.account;
    const items = groups.get(group) || [];
    items.push(t);
    groups.set(group, items);
  }
  for (const items of groups.values()) {
    if (items.length > 1)
      add(
        items[0].date,
        items.reduce((n, t) => n + t.net, 0),
        'Possível lote da conta',
        items,
      );
  }
  // A single payment cannot validate both a net and gross line or a batch and its components.
  const counts = new Map<string, number>();
  const uses = new Map<string, number>();
  for (const r of rows) {
    const k = r.date + '_' + r.cents;
    counts.set(k, (counts.get(k) || 0) + 1);
    if (r.bankId) bankCounts.set(r.bankId, (bankCounts.get(r.bankId) || 0) + 1);
  }
  for (const [k, count] of counts) {
    for (const candidate of matches.get(k) || [])
      for (const t of candidate.items) uses.set(t.id, (uses.get(t.id) || 0) + count);
  }
  return rows.map((r) => {
    const k = r.date + '_' + r.cents;
    const candidates = matches.get(k) || [];
    const single = candidates.length === 1 ? candidates[0] : undefined;
    const duplicate = !!r.bankId && (bankCounts.get(r.bankId) || 0) > 1;
    const ambiguous =
      (counts.get(k) || 0) > 1 || candidates.length > 1 || single?.items.some((t) => uses.get(t.id) !== 1);
    const details = single && !ambiguous && !duplicate ? single.items : [];
    const x = details[0];
    const state = !r.date.startsWith(month)
      ? 'Outro mês'
      : duplicate
        ? 'FITID repetido · revisar extrato'
        : ambiguous
          ? 'Ambíguo · revisar'
          : !x
            ? /estorno|chargeback|devolu[cç][aã]o/i.test(r.memo)
              ? 'Possível estorno sem par'
              : /tarifa|taxa|comiss[aã]o/i.test(r.memo)
                ? 'Possível taxa sem par'
                : 'Sem par · conferir taxas e data'
            : details.length > 1
              ? 'Possível lote · validar comprovante'
              : x.issues.length
                ? x.issues.join(' · ')
                : !x.documents.length
                  ? 'Sem documento fiscal vinculado'
                  : 'Valores coincidentes · validar origem';
    return {
      ...r,
      state,
      basis: details.length ? single?.basis : undefined,
      ids: details.map((t) => t.id),
      fees: details.reduce((n, t) => n + t.fee, 0),
    };
  });
}
