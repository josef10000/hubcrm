import { useState, useEffect } from 'react';
import { and, collection, onSnapshot, or, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useFinancePreferences, FinanceUnlock } from '../personal/FinancePreferences';
import { useFinancePrivacy } from '../personal/useFinancePrivacy';
import { getMonthlySummary, getEntryMonth, type LedgerEntry } from '../personal/ledger';
import { real } from '@/shared/fiscal78';

import type { Transaction } from '@/types';
import { Personal148 } from './Personal148';

function PrivateMonth({ uid, month, paid }: { uid: string; month: string; paid?: Transaction[] }) {
  const device = useFinancePreferences(uid);
  const hidden = useFinancePrivacy(device.discreet);
  const [result, set] = useState<{ entries: LedgerEntry[]; cached: boolean } | null>();
  useEffect(() => {
    if (hidden || device.locked || !uid) return;
    const ref = collection(db, 'personalFinance', uid, 'entries');
    const scope = query(
      ref,
      or(
        and(where('date', '>=', month + '-01'), where('date', '<=', month + '-31')),
        where('invoiceMonth', '==', month),
      ),
    );
    return onSnapshot(
      scope,
      { includeMetadataChanges: true },
      (snap) =>
        set({
          cached: snap.metadata.fromCache || snap.metadata.hasPendingWrites,
          entries: snap.docs
            .map((d) => ({ ...d.data(), id: d.id }) as LedgerEntry)
            .filter((e) => !e.deletedAt && getEntryMonth(e) === month),
        }),
      () => set(null),
    );
  }, [uid, month, hidden, device.locked]);
  if (hidden) return <p>Valores ocultos. Confira o modo privado no Financeiro Pessoal.</p>;
  if (device.locked) return <FinanceUnlock unlock={device.unlock} />;
  if (!result)
    return (
      <p role="status">
        {result === null
          ? 'Não foi possível consultar o Financeiro Pessoal. Feche e abra esta seção para tentar novamente.'
          : 'Consultando mês…'}
      </p>
    );
  const s = getMonthlySummary(month, result.entries);
  const marked = result.entries.filter(
    (e) => e.taxDeductionCategory && ['purchase', 'expense'].includes(e.kind) && e.status !== 'pending',
  );
  return (
    <div className="space-y-2">
      <Personal148 uid={uid} month={month} entries={result.entries} paid={result.cached ? undefined : paid} />
      {result.cached && (
        <p role="status">Aguardando confirmação do servidor. Os dados locais podem estar incompletos.</p>
      )}
      <p>Entradas recebidas · {real(s.incomeCents - s.pendingIncomeCents)}</p>
      <p>
        Despesas do período · {real(s.expenseCents)} · pendentes {real(s.pendingExpenseCents)}
      </p>
      <p>
        {marked.length} despesas marcadas para revisão fiscal ·{' '}
        {real(marked.reduce((n, e) => n + e.amountCents, 0))}
      </p>
      <p>
        Cartão pelo mês da fatura. Transferências e pagamentos de fatura ficam fora dos totais. A marcação não
        comprova dedutibilidade no IRPF.
      </p>
    </div>
  );
}
export default function MonthlySources78({
  uid,
  month,
  paid,
  received,
  spent,
  pending,
  open,
}: {
  uid: string;
  month: string;
  paid?: Transaction[];
  received: number;
  spent: number;
  pending: number;
  open: () => void;
}) {
  const [show, toggle] = useState(false);
  const hidden = useFinancePrivacy();
  if (hidden) return <p>Fontes financeiras ocultas pelo modo privado.</p>;
  return (
    <section className="space-y-2 rounded-xl border border-current/15 p-3">
      <h3 className="font-semibold">Fontes do mês · {month}</h3>
      <p>
        Empresa · entradas recebidas {real(received)} · saídas pagas {real(spent)}
      </p>
      <p className="text-sm">
        Pagamentos da Hub Central por data de liquidação. Confira a origem e as taxas antes de classificar.
        Entradas de caixa podem diferir da receita bruta.
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="text-primary-400" onClick={open}>
          Conferir lançamentos · {pending} sem vínculo
        </button>
        <button type="button" className="text-primary-400" aria-expanded={show} onClick={() => toggle(!show)}>
          {show ? 'Ocultar' : 'Ver'} Financeiro Pessoal · privado
        </button>
      </div>
      {show && <PrivateMonth key={uid + month} uid={uid} month={month} paid={paid} />}
    </section>
  );
}
