import { parseOFX } from '@/lib/ofxParser';
import type { Book } from '@/shared/books58';
import type { Transaction } from '@/types';
import { z } from 'zod';
type Row = { date: string; cents: number; memo: string };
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
  const rows = ofx
    ? parseOFX(raw).map((x) => ({
        date: x.date.toLocaleDateString('sv-SE'),
        cents: Math.round(x.amount * 100),
        memo: x.memo,
      }))
    : lines.map((line) => {
        const [date, value, ...memo] = line.split(';');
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
  const counts = new Map<string, number>(),
    matches = new Map<string, string[]>(),
    entries = new Map(book.entries.map((e) => [e.source, e])),
    files = new Map(book.files.map((f) => [f.ref, f]));
  for (const t of paid) {
    const k =
      new Date(t.paymentDate || t.date).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }) +
      '_' +
      Math.round(t.amount * 100) * (t.type === 'INCOME' ? 1 : -1);
    const ids = matches.get(k) || [];
    ids.push(t.id);
    matches.set(k, ids);
  }
  for (const r of rows) {
    const k = r.date + '_' + r.cents;
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  return rows.map((r) => {
    const k = r.date + '_' + r.cents,
      ids = matches.get(k) || [],
      e = entries.get(ids[0]),
      f = files.get(ids[0]);
    const state = !r.date.startsWith(month)
      ? 'Outro mês'
      : !ids.length
        ? 'Sem par · conferir taxas e data'
        : ids.length > 1 || counts.get(k)! > 1
          ? 'Ambíguo · revisar'
          : !e
            ? 'Pagamento localizado · falta partida'
            : e.amount !== Math.abs(r.cents)
              ? 'Divergência contábil'
              : !f?.invoice
                ? 'Sem XML vinculado'
                : f.invoice.cents !== e.amount
                  ? 'Revisar valor da nota e taxas'
                  : 'Valores coincidentes · validar origem';
    return { ...r, state };
  });
}
