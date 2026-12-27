import { useMemo, useState } from 'react';
import type { Transaction } from '@/types';
import { csv58, type Book } from '@/shared/books58';
import { real } from '@/shared/fiscal78';
import { accounting188 } from '@/shared/accounting188';
import { audit148 } from '../services/audit148';
const line = 'flex flex-wrap justify-between gap-2 border-b border-current/10 py-2 tabular-nums';
const panel = 'py-2 space-y-2 [&>summary]:cursor-pointer [&>summary]:font-semibold';
const button = 'text-primary-400 bg-primary-500/10 px-3 py-2 rounded-xl';
const number = (n: number) => (n / 100).toFixed(2).replace('.', ',');
const label = (s: string) => s || 'Sem produto · despesas comuns ou pendências';
export default function Accounting188({
  book,
  month,
  paid,
}: {
  book: Book;
  month: string;
  paid: Transaction[];
}) {
  const report = new URLSearchParams(window.location.search).get('report');
  const data = useMemo(() => accounting188(book, month), [book, month]);
  const reconciliation = useMemo(() => audit148(paid, book, month), [paid, book, month]);
  const [filter, search] = useState('');
  const matches = (s: string) => s.toLowerCase().includes(filter.trim().toLowerCase());
  const products = data.products.filter((p) => matches(label(p.name)));
  const sales = data.sales.filter((p) => matches(label(p.name) + ' ' + p.source));
  const receipt = reconciliation.total;
  function download() {
    const rows: unknown[][] = [
      ['Competência', month, 'Versão do livro', book.version, 'Prévia interna em reais'],
    ];
    for (const [title, items] of Object.entries(data.reports)) {
      rows.push([title, 'R$'], ...items.map(([key, n]) => [key, number(n)]));
    }
    rows.push(
      ['Produto', 'Receita bruta', 'Deduções', 'Despesas e CMV', 'Resultado', 'Reserva de caixa'],
      ...data.products.map((p) => [
        label(p.name),
        number(p.gross),
        number(p.deductions),
        number(p.cost),
        number(p.profit),
        number(p.reserve),
      ]),
    );
    rows.push(
      ['Venda', 'Produto', 'Crédito', 'Reserva de caixa'],
      ...data.sales.map((p) => [p.source, p.name, number(p.amount), number(p.reserve)]),
    );
    rows.push(
      ['Bem', 'Método', 'Parcela', 'Acumulada', 'Saldo teórico'],
      ...data.assets.map((a) => [a.name, a.kind, number(a.due), number(a.accrued), number(a.remaining)]),
    );
    rows.push(
      ['Conciliação', 'Financeiro', 'Livro'],
      ...reconciliation.differences.map((x) => [x.label, number(x.paid), number(x.book)]),
    );
    rows.push(...data.alerts.map((a) => ['Revisão', a]));
    const link = document.createElement('a');
    link.download = 'Hub-Central-demonstrativos-' + month + '.csv';
    link.href = URL.createObjectURL(new Blob([csv58(rows)], { type: 'text/csv;charset=utf-8' }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  }
  return (
    <section className="hub-panel p-4 break-words space-y-2 min-w-0">
      <div className="flex gap-2 flex-wrap justify-between items-center">
        <h3 className="font-bold">Demonstrativos internos · {month}</h3>
        <button type="button" className={button} onClick={download}>
          Exportar CSV completo
        </button>
      </div>
      <p>
        Valores em reais. Os saldos iniciais vêm das partidas marcadas como abertura. A DRE considera somente
        o movimento do mês.
      </p>
      {data.alerts.map((a) => (
        <p className="text-amber-400" key={a}>
          {a}
        </p>
      ))}
      {Object.entries(data.reports).map(([name, items]) => (
        <details
          className={panel}
          key={name}
          open={report === (name.startsWith('Balanço') ? 'balanco' : name.split(' ')[0].toLowerCase())}
        >
          <summary>{name}</summary>
          {items.map(([k, n], i) => (
            <div className={line} key={k}>
              <span>{k}</span>
              <span className={i === items.length - 1 ? 'font-bold' : ''}>{real(n || 0)}</span>
            </div>
          ))}
        </details>
      ))}
      <details className={panel} open={report === 'bens'}>
        <summary>Bens · apropriação mensal</summary>
        <p>
          Parcelas lineares desde o mês de disponibilidade. Confira os bens cadastrados antes de registrar a
          diferença em Lançamentos.
        </p>
        {data.differences.map((x) => (
          <div key={x.kind} className={line}>
            <b>{x.kind}</b>
            <span>
              Previsto {real(x.scheduled)} · livro {real(x.posted)} · diferença {real(x.variance)}
            </span>
          </div>
        ))}
        <div className="max-h-72 overflow-y-auto overscroll-contain">
          {data.assets.map((a) => (
            <div key={a.name} className={line}>
              <span>
                {a.name} · {a.kind}
              </span>
              <span>
                {a.active
                  ? 'Parcela ' +
                    real(a.due) +
                    ' · acumulado ' +
                    real(a.accrued) +
                    ' · saldo ' +
                    real(a.remaining)
                  : 'Ainda indisponível'}
              </span>
            </div>
          ))}
        </div>
      </details>
      <details className={panel} open={report === 'recebimentos'}>
        <summary>Checkout e demais recebimentos · {reconciliation.alerts.length} a conferir</summary>
        <p>
          Financeiro pago · bruto {real(receipt.gross)} · taxas {real(receipt.fees)} · estornos{' '}
          {real(receipt.refunds)} · contestações {real(receipt.disputes)} · líquido {real(receipt.net)}.
        </p>
        {reconciliation.differences.map((x) => (
          <div key={x.label} className={line}>
            <span>{x.label}</span>
            <span>
              Financeiro {real(x.paid)} · livro {real(x.book)} · diferença {real(x.paid - x.book)}
            </span>
          </div>
        ))}
        <p>Confira os vínculos em Prontidão e declarações. Nenhuma diferença é lançada automaticamente.</p>
      </details>
      <details className={panel} open={report === 'margem'}>
        <summary>Resultado por produto e reserva por venda</summary>
        <p>
          Tributos em aberto · {real(data.reserve)}. A reserva rateia o caixa proporcionalmente aos créditos
          positivos de receita. O resultado já considera as deduções e despesas escrituradas. Custos sem
          produto ficam separados.
        </p>
        {!data.sales.length && <p>Sem venda para ratear neste período.</p>}
        <input
          className="w-full rounded-lg border border-current/20 bg-transparent p-2"
          aria-label="Buscar produto ou referência de venda"
          placeholder="Produto ou referência de venda"
          value={filter}
          onChange={(e) => search(e.target.value)}
        />
        <p>
          {products.length} produtos e grupos · {sales.length} vendas. Prévia de até 50 linhas por lista.
        </p>
        <div className="max-h-72 overflow-y-auto overscroll-contain">
          {products.slice(0, 50).map((p) => (
            <article key={p.name} className="py-2 border-b border-current/10">
              <div className={line}>
                <b>{label(p.name)}</b>
                <strong>
                  {real(p.profit)} ·{' '}
                  {p.gross > 0
                    ? ((100 * p.profit) / p.gross).toFixed(2).replace('.', ',') + '% do bruto'
                    : 'Sem base de margem'}
                </strong>
              </div>
              <p>
                Bruto {real(p.gross)} · deduções {real(p.deductions)} · despesas e CMV {real(p.cost)} ·
                reserva {real(p.reserve)}
              </p>
            </article>
          ))}
        </div>
        <div className="max-h-56 overflow-y-auto overscroll-contain">
          {sales.slice(0, 50).map((s) => (
            <div className={line} key={s.source}>
              <span>
                {s.source} · {label(s.name)}
              </span>
              <span>
                Crédito {real(s.amount)} · reservar {real(s.reserve)}
              </span>
            </div>
          ))}
        </div>
      </details>
      <details className={panel} open={report === 'lucros'}>
        <summary>Distribuição de lucros · análise de caixa</summary>
        <p>Lucros acumulados após distribuições e resultado do mês · {real(data.retained)}</p>
        <p>
          Caixa livre após passivos circulantes e o maior entre tributos a recolher e guias em aberto ·{' '}
          {real(data.freeCash)}
        </p>
        <strong>
          {data.distribution === null
            ? 'Resolva os avisos do período antes de estimar.'
            : 'Menor valor positivo disponível entre lucro e caixa · ' + real(data.distribution)}
        </strong>
        <p>
          Estimativa gerencial. Confirme prejuízos, reservas legais, obrigações futuras, retenções e
          deliberação societária com o contador antes de retirar.
        </p>
      </details>
    </section>
  );
}
