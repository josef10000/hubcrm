import { useMemo, useState } from 'react';
import type { Transaction } from '@/types';
import type { Book } from '@/shared/books58';
import { real } from '@/shared/fiscal78';
import { agenda148, audit148, readiness148 } from '../services/audit148';
import type { reconcile108 } from '../services/reconcile108';

const btn = 'rounded-lg px-3 py-2 bg-primary-500/10 text-primary-400';
const dateBR = (s: string) => s.split('-').reverse().join('/');
export function Agenda148({
  book,
  month,
  context,
}: {
  book: Book;
  month: string;
  context: Parameters<typeof readiness148>[1];
}) {
  const calendar = agenda148(book, month);
  if (!calendar.length)
    return <p>Nenhum prazo cadastrado para esta competência. Confira as obrigações aplicáveis.</p>;
  return (
    <div className="space-y-2">
      <ul className="divide-y divide-current/10">
        {calendar.map((item, i) => (
          <li key={i} className="flex flex-wrap items-baseline justify-between gap-1 py-2">
            <div>
              <strong>{item.name}</strong> · {dateBR(item.date)}
              <p className="text-xs opacity-80">
                {item.proposed ? 'Referência geral · ' + item.period : 'Prazo cadastrado'} · {item.state}
              </p>
              <p className="text-xs">{readiness148(item, context)}</p>
            </div>
            {item.reminder && (
              <span className={item.reminder.startsWith('Data ultrapassada') ? 'text-amber-400' : ''}>
                {item.reminder}
              </span>
            )}
          </li>
        ))}
      </ul>
      {calendar.some((x) => x.proposed) && (
        <p className="text-xs opacity-80">
          Datas sugeridas para exercício regular, sem ajustes de feriados, baixa ou prorrogações. Valide no{' '}
          <a
            className="underline"
            target="_blank"
            rel="noreferrer"
            href="https://www8.receita.fazenda.gov.br/SimplesNacional/"
          >
            Simples Nacional
          </a>
          . Uma referência não gera obrigação nem confirma entrega.
        </p>
      )}
    </div>
  );
}
export function Audit148({
  paid,
  book,
  month,
  navigate,
}: {
  paid: Transaction[];
  book: Book;
  month: string;
  navigate: (index: number) => void;
}) {
  const result = useMemo(() => audit148(paid, book, month), [paid, book, month]);
  const [onlyAlerts, toggle] = useState(true);
  const [count, show] = useState(30);
  const { total, alerts, differences, records } = result;
  const list = onlyAlerts ? alerts : records;
  return (
    <details className="space-y-3">
      <summary>
        Auditoria cruzada · {alerts.length} de {records.length} pagamentos a revisar
      </summary>
      {total.invalid > 0 && (
        <p className="text-amber-400">{total.invalid} valores inválidos fora dos totais.</p>
      )}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[
          ['Recebimentos brutos', total.gross],
          ['Taxas registradas', total.fees],
          ['Estornos confirmados', total.refunds],
          ['Em disputa', total.disputes],
          ['Líquido informado ou estimado', total.net],
          ['Saídas pagas', total.spent],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs opacity-80">{label}</dt>
            <dd className="font-semibold tabular-nums">{real(Number(value))}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs opacity-80">
        Valores dos pagamentos da competência com os ajustes conhecidos hoje. Contestações ficam separadas dos
        estornos. Compare datas de liquidação, repasse e devolução antes de alterar o livro.
      </p>
      <ul className="divide-y divide-current/10">
        {differences.map(({ label, paid: amount, book: ledger }) => (
          <li key={label} className="py-2">
            <strong>{label}</strong>
            <p>
              Financeiro {real(amount)} · Livro {real(ledger)} · Diferença{' '}
              <span className={amount !== ledger ? 'text-amber-400' : 'font-semibold'}>
                {real(amount - ledger)}
              </span>
            </p>
          </li>
        ))}
      </ul>
      <p>
        As diferenças orientam a conferência. Transferências, impostos, descontos e mudanças de competência
        também podem explicar divergências.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          className={btn}
          type="button"
          onClick={() => {
            toggle(!onlyAlerts);
            show(30);
          }}
        >
          {onlyAlerts ? 'Todos os pagamentos' : 'Somente pendências'}
        </button>
        <button className={btn} type="button" onClick={() => navigate(1)}>
          Abrir lançamentos
        </button>
        <button className={btn} type="button" onClick={() => navigate(4)}>
          Conferir documentos
        </button>
      </div>
      <div className="max-h-80 overflow-auto overscroll-contain">
        {list.slice(0, count).map((x) => (
          <details key={x.id} className="border-b border-current/10 py-2">
            <summary>
              {dateBR(x.date)} · {x.label} · {x.valid ? real(x.amount) : 'Conferir valor'}
            </summary>
            <p>Referência · {x.id}</p>
            {x.valid && x.incoming && (
              <p>
                Original {real(x.gross)} · Taxa {real(x.fee)} · {x.disputed ? 'Em disputa' : 'Estorno'}{' '}
                {real(x.refund)} · Líquido {real(x.net)}
              </p>
            )}
            <p>Partida · {x.entry === undefined ? 'Sem vínculo' : real(x.entry)}</p>
            <p>Documentos · {x.documents.length ? x.documents.join(' · ') : 'Sem vínculo fiscal'}</p>
            {x.issues.map((issue) => (
              <p key={issue} className="text-amber-400">
                {issue}
              </p>
            ))}
          </details>
        ))}
        {list.length > count && (
          <button type="button" className={btn} onClick={() => show(count + 30)}>
            Mostrar mais
          </button>
        )}
      </div>
    </details>
  );
}
export function Match148({ rows }: { rows: ReturnType<typeof reconcile108> }) {
  const [onlyPending, toggle] = useState(false);
  const [count, show] = useState(50);
  if (!rows.length) return null;
  const unmatched = rows.filter((x) => !x.ids.length);
  const list = onlyPending ? unmatched : rows;
  return (
    <div className="space-y-2">
      <p>
        {rows.length} linhas · {rows.length - unmatched.length} sugestões · {unmatched.length} sem sugestão
        única
      </p>
      <button
        type="button"
        className={btn}
        onClick={() => {
          toggle(!onlyPending);
          show(50);
        }}
      >
        {onlyPending ? 'Todas as linhas' : 'Sem sugestão única'}
      </button>
      <div className="max-h-64 overflow-auto overscroll-contain">
        {list.slice(0, count).map((x, i) => (
          <div key={i} className="border-b border-current/10 py-2">
            <strong>
              {dateBR(x.date)} · {real(x.cents)}
            </strong>{' '}
            · {x.memo}
            <p>{x.state}</p>
            {x.basis && (
              <details>
                <summary>
                  {x.basis} · {x.ids.length} referências · Taxas {real(x.fees)}
                </summary>
                <p>{x.ids.join(' · ')}</p>
              </details>
            )}
          </div>
        ))}
        {list.length > count && (
          <button type="button" className={btn} onClick={() => show(count + 50)}>
            Mostrar mais linhas
          </button>
        )}
      </div>
    </div>
  );
}
