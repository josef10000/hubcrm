import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, Eye, ListChecks, X } from 'lucide-react';
import { dismissDialogBackdrop } from '@/shared/utils/dialogBackdrop';
import { Button } from '@shared/design-system';
import { useFinancePrivacy } from './useFinancePrivacy';
import { getEntryMonth, getMonthlySummary, money, shiftMonth, type LedgerEntry } from './ledger';
import { getTopSpending, isSpending } from './dashboard/dashboardModel';

export function EntryDetailsPanel({
  entry,
  source,
  close,
}: {
  entry: LedgerEntry;
  source: string;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const hidden = useFinancePrivacy();
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const rows = [
    ['Data', entry.date.split('-').reverse().join('/')],
    ['Origem', source],
    ['Categoria', entry.category],
    ['Situação', entry.status === 'pending' ? 'Pendente' : 'Registrado'],
    ['Fatura', entry.invoiceMonth?.split('-').reverse().join('/')],
    ['Parcela', entry.installmentCount ? entry.installment + ' de ' + entry.installmentCount : ''],
    ['Etiquetas', entry.tags?.join(' · ')],
    ['Garantia até', entry.warrantyUntil?.split('-').reverse().join('/')],
  ];
  return (
    <dialog
      ref={ref}
      aria-label="Detalhes do lançamento"
      onCancel={close}
      onClick={(e) => dismissDialogBackdrop(e, close)}
      className="hub-panel ml-auto mr-0 my-0 h-dvh max-h-dvh w-full max-w-sm overflow-y-auto overscroll-contain p-6 text-text-main backdrop:bg-black/45"
    >
      <div className="flex justify-between items-center gap-2 text-sm text-text-muted">
        Detalhes do lançamento
        <Button variant="ghost" aria-label="Fechar detalhes" onClick={close}>
          <X size={18} />
        </Button>
      </div>
      <h2 className="mt-8 break-words text-xl font-semibold">{entry.description}</h2>
      <p className="mt-2 text-3xl font-bold tabular-nums">{hidden ? '••••' : money(entry.amountCents)}</p>
      <dl className="mt-6 divide-y divide-text-muted/15 text-sm">
        {rows.map(
          ([label, value]) =>
            value && (
              <div key={label} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-3">
                <dt className="text-text-muted">{label}</dt>
                <dd className="text-right break-words">{value}</dd>
              </div>
            ),
        )}
      </dl>
    </dialog>
  );
}

const titles = ['Receitas', 'Despesas', 'Resultado', 'Recorrências', 'Oportunidades'];
interface Props {
  month: string;
  entries: LedgerEntry[];
  discreet: boolean;
  statement: (category: string | null) => void;
  investments: () => void;
  recurrences: () => void;
}
export function MonthlyReview({ month, entries, discreet, statement, investments, recurrences }: Props) {
  const [step, setStep] = useState(-1);
  const globalPrivacy = useFinancePrivacy();
  return (
    <section className="personal-finance-panel p-3 sm:px-5 finance-screen-only" aria-label="Revisão mensal">
      <div className="flex flex-wrap items-center gap-2">
        <ListChecks className="text-primary-500" size={18} />
        <h3 className="mr-auto text-sm font-semibold">Revisão mensal</h3>
        {step < 0 ? (
          <Button size="sm" variant="ghost" onClick={() => setStep(0)}>
            Revisar mês <ArrowRight size={14} />
          </Button>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setStep(-1)}>
            Recolher <X size={14} />
          </Button>
        )}
      </div>
      {step >= 0 && (
        <Steps
          key={String(step) + discreet + globalPrivacy}
          step={step}
          change={setStep}
          month={month}
          entries={entries}
          discreet={discreet}
          globalPrivacy={globalPrivacy}
          statement={statement}
          investments={investments}
          recurrences={recurrences}
        />
      )}
    </section>
  );
}

function Steps({
  month,
  entries,
  step,
  change,
  discreet,
  globalPrivacy,
  statement,
  investments,
  recurrences,
}: Props & {
  step: number;
  change: (value: number) => void;
  globalPrivacy: boolean;
}) {
  const [shown, reveal] = useState(false);
  useEffect(() => {
    if (!shown) return;
    const hide = () => reveal(false);
    const timer = setTimeout(hide, 5000);
    window.addEventListener('blur', hide);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('blur', hide);
    };
  }, [shown]);
  const previous = month === '1900-01' ? '' : shiftMonth(month, -1);
  const rows = entries.filter((e) => !e.deletedAt && getEntryMonth(e) === month);
  const before = entries.filter((e) => !e.deletedAt && getEntryMonth(e) === previous);
  const top = getTopSpending(rows, month)[0];
  function series(data: LedgerEntry[], period: string) {
    const totals = getMonthlySummary(period, data);
    const recurring = data.filter((e) => e.recurrenceId && isSpending(e));
    return [
      totals.incomeCents,
      totals.expenseCents,
      totals.netCents,
      getMonthlySummary(period, recurring).expenseCents,
      getTopSpending(data, period).find(([name]) => name === top?.[0])?.[1] ?? 0,
    ];
  }
  const amount = series(rows, month)[step];
  const prior = series(before, previous)[step];
  const masked = globalPrivacy || discreet;
  const available = rows.length > 0 && (step !== 4 || Boolean(top));
  const hints = [
    'Receitas registradas, incluindo valores a receber.',
    'Gastos e compras menos créditos do cartão. Inclui contas pendentes.',
    'Receitas menos despesas do período. Confira o reflexo no seu patrimônio.',
    'Gastos recorrentes gerados no mês. Revise as assinaturas ativas.',
    top
      ? 'Maior gasto por categoria · ' + (top[0] || 'Sem categoria')
      : 'Nenhuma categoria com gastos positivos.',
  ];
  return (
    <div className="pt-2">
      <div className="flex gap-1 mb-4">
        {titles.map((title, i) => (
          <button
            type="button"
            key={title}
            aria-current={step === i ? 'step' : undefined}
            aria-label={title}
            onClick={() => change(i)}
            className="flex-1 py-2"
          >
            <span className={'block h-1 rounded-full ' + (i <= step ? 'bg-primary-500' : 'bg-text-muted/20')} />
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <p className="text-sm font-medium">
          {step + 1} de 5 · {titles[step]}
        </p>
        {available && (
          <div className="flex flex-wrap items-center gap-3 my-1">
            <strong className="text-2xl tracking-tight">{masked && !shown ? '••••' : money(amount)}</strong>
            {discreet && !globalPrivacy && (
              <Button variant="ghost" size="sm" onClick={() => reveal(!shown)}>
                <Eye size={14} />
                {shown ? 'Ocultar' : 'Ver por 5 s'}
              </Button>
            )}
            {!masked && step !== 4 && (
              <span className="text-xs text-text-muted">
                {before.length
                  ? (amount > prior ? '+' : '') + money(amount - prior) + ' em relação ao mês anterior'
                  : 'Sem base no mês anterior'}
              </span>
            )}
          </div>
        )}
        <p className="text-sm text-text-muted">
          {rows.length ? hints[step] : 'Nenhum lançamento no mês selecionado.'}
        </p>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="mr-auto"
          onClick={() =>
            step === 2
              ? investments()
              : step === 3
                ? recurrences()
                : statement(step === 4 ? (top?.[0] ?? null) : null)
          }
        >
          {step === 2 ? 'Ver patrimônio' : step === 3 ? 'Revisar assinaturas' : 'Ver extrato'} ↗
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={step === 0}
          onClick={() => change(step - 1)}
          aria-label="Etapa anterior"
        >
          <ChevronLeft size={16} />
        </Button>
        <Button size="sm" onClick={() => change(step === 4 ? -1 : step + 1)}>
          {step === 4 ? 'Concluir' : 'Avançar'}
        </Button>
      </div>
    </div>
  );
}
