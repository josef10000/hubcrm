import { sections } from '@/shared/fiscal78';
import { zipSync, strToU8 } from 'fflate';
import { accounts, statements, csv58, taxAmount, review, type Book } from '@/shared/books58';
export async function export58(book: Book, key: string, file: (id: string) => Promise<string>) {
  download188(await bookFiles188(book, key, file), key);
}
export async function bookFiles188(book: Book, key: string, file: (id: string) => Promise<string>) {
  const files: Record<string, Uint8Array> = {};
  const csv = (name: string, rows: unknown[][]) => {
    files[name + '.csv'] = strToU8(csv58(rows));
  };
  const rows = [...book.entries].sort((a, b) => a.date.localeCompare(b.date));
  const s = statements(rows);
  csv('Diario', [
    [
      'Data',
      'Referência',
      'Histórico',
      'Débito',
      'Crédito',
      'Centavos',
      'Atividade',
      'Centro',
      'Marca',
      'Produto',
      'Fluxo',
    ],
    ...rows.map((r) => [
      r.date,
      r.source,
      r.memo,
      r.debit,
      r.credit,
      r.amount,
      r.line,
      r.center,
      r.brand,
      r.product,
      r.flow,
    ]),
  ]);
  csv('Razao', [
    ['Conta', 'Nome', 'Data', 'Referência', 'Débito', 'Crédito', 'Saldo em centavos'],
    ...Object.keys(accounts).flatMap((k) => {
      let balance = 0;
      return rows
        .filter((r) => r.debit === k || r.credit === k)
        .map((r) => {
          const d = r.debit === k ? r.amount : 0,
            c = r.credit === k ? r.amount : 0;
          balance += d - c;
          return [k, accounts[k], r.date, r.source, d, c, balance];
        });
    }),
  ]);
  csv('Balancete', [
    ['Conta', 'Nome', 'Débitos', 'Créditos', 'Saldo D-C em centavos'],
    ...s.trial.map((r) => [r.code, r.name, r.debit, r.credit, r.balance]),
  ]);
  csv('Balanco-DRE-DFC', [
    ['Movimento da competência', 'Centavos'],
    ['Ativo', s.assets],
    ['Passivo', s.liabilities],
    ['PL antes do resultado', s.equity],
    ['Receita líquida', s.revenue],
    ['Despesas', s.expense],
    ['Resultado', s.profit],
    ...Object.entries(s.flows),
  ]);
  csv('Fiscal', [
    [
      'Tributo',
      'Referência',
      'Vencimento',
      'Base em centavos',
      'Alíquota %',
      'Estimativa em centavos',
      'Pago',
    ],
    ...book.duties.map((d) => [
      d.name,
      d.ref,
      d.date,
      d.fixed ? '' : d.base,
      d.fixed ? 'Fixo' : d.rate / 100,
      taxAmount(d),
      d.paid ? 'Sim' : 'Não',
    ]),
  ]);
  csv('Documentos', [
    ['Pasta', 'Nome', 'Referência', 'SHA256'],
    ...book.files.map((f) => [f.folder, f.name, f.ref, f.hash]),
  ]);
  files['Revisao.json'] = strToU8(
    JSON.stringify(
      {
        key,
        regime: book.regime,
        mei: book.mei,
        closed: book.closed,
        checks: book.checks,
        history: book.history,
        review: review(book),
      },
      null,
      2,
    ),
  );
  csv('Memória fiscal', [
    ['Área', 'Versão', 'Campo', 'Valor'],
    ...(book.fiscal || []).flatMap((i) =>
      sections[i.area].fields.map((f, k) => [sections[i.area].name, i.version, f.label, i.values[k]]),
    ),
  ]);
  for (const f of book.files) {
    const bytes = Uint8Array.from(atob(await file(f.id)), (x) => x.charCodeAt(0));
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (n) =>
      n.toString(16).padStart(2, '0'),
    ).join('');
    if (digest !== f.hash) throw Error('Documento divergente. Exportação interrompida.');
    files[f.folder + '/' + f.id + '-' + f.name.replace(/[^\w.-]/g, '_')] = bytes;
  }
  return files;
}
export function download188(files: Record<string, Uint8Array>, key: string) {
  const url = URL.createObjectURL(
    new Blob([new Uint8Array(zipSync(files, { level: 0 }))], { type: 'application/zip' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = key + '.zip';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
