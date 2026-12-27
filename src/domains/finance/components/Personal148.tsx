import { useState } from 'react';
import { collection, getDocsFromServer, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { real } from '@/shared/fiscal78';
import type { Transaction } from '@/types';
import type { LedgerEntry } from '../personal/ledger';
import type { Asset } from '../personal/analysis/analysisData';
import type { DebtPlan } from '../personal/planning/planningModel';
import { links148, organize148, gain148 } from './personal148Data';

type Annual = ReturnType<typeof organize148>;
const action = 'text-primary-400 font-semibold py-2';
const panel = 'border-t border-current/15 py-2 space-y-2 break-words';
const summary = 'cursor-pointer font-medium';
function Documents({ data, year }: { data: Annual; year: string }) {
  const [values, set] = useState(['', '', '0']);
  const gain = gain148(values);
  const groups = [
    ['Entradas por categoria', data.incomes],
    ['Despesas marcadas para revisão', data.expenses],
  ] as const;
  const assets = [
    ['Bens e direitos', data.assets],
    ['Investimentos', data.investments],
  ] as const;
  return (
    <article className="space-y-2">
      <h4 className="font-semibold">
        IRPF · ano-calendário {year} · exercício {Number(year) + 1}
      </h4>
      <p>Entradas pessoais registradas · {real(data.income)}</p>
      <p>
        Por data do lançamento. {data.pending} pendências fora dos totais. Confira os informes, os resgates e
        as retiradas da empresa antes de separar rendimentos tributáveis, isentos e de tributação exclusiva.
      </p>
      {groups.map(([title, rows]) => (
        <details className={panel} key={title}>
          <summary className={summary}>
            {title} · {rows.length} grupos
          </summary>
          {title.startsWith('Despesas') && (
            <p>
              {data.reimbursements} lançamentos com reembolso indicado. Os valores são brutos. Confira
              titular, dependentes, faturas e valores reembolsados antes de considerar deduções.
            </p>
          )}
          {rows.map(([group, entries]) => (
            <details key={group}>
              <summary className={summary}>
                {group} · {real(entries.reduce((sum, e) => sum + e.amountCents, 0))}
              </summary>
              <div className="max-h-56 overflow-y-auto overscroll-contain">
                {entries.map((e) => (
                  <p key={e.id} className="py-1">
                    {e.date} · {e.description} · {real(e.amountCents)}{' '}
                    {e.reimbursement && '· Revisar reembolso'} {e.kind === 'purchase' && '· Conferir fatura'}
                  </p>
                ))}
              </div>
            </details>
          ))}
        </details>
      ))}
      {assets.map(([title, rows]) => (
        <details key={title} className={panel}>
          <summary className={summary}>
            {title} · {rows.length}
          </summary>
          <p>
            Cadastros atuais adquiridos até o fim do ano. Confira baixas, alienações e posições de 31/12 com
            os informes. Não usamos a cotação atual como valor fiscal.
          </p>
          {rows.map((a, i) => (
            <p key={i}>
              {a.name} · {a.ticker || a.category} · {a.acquiredOn} · custo{' '}
              {a.costBasisEstimated ? 'estimado' : 'registrado'} {real(a.purchaseCents)}
            </p>
          ))}
        </details>
      ))}
      <details className={panel}>
        <summary className={summary}>Dívidas e ônus · {data.debts.length}</summary>
        <p>
          Planejamento atual com primeira parcela até o fim do ano. Confira saldos de 31/12 e pagamentos com
          os credores.
        </p>
        {data.debts.map((d, i) => (
          <p key={i}>
            {d.name} · {d.paidInstallments}/{d.installments} parcelas · saldo atual previsto{' '}
            {real(d.remaining)}
          </p>
        ))}
      </details>
      <details className={panel}>
        <summary className={summary}>Conferir resultado de uma venda</summary>
        <div className="grid gap-2 sm:grid-cols-3">
          {['Venda', 'Custo de aquisição', 'Despesas da venda'].map((label, i) => (
            <label key={label}>
              {label} (R$)
              <input
                className="w-full bg-transparent border border-current/20 rounded-lg p-2"
                value={values[i]}
                inputMode="decimal"
                onChange={(e) => set(values.map((v, k) => (i === k ? e.target.value : v)))}
              />
            </label>
          ))}
        </div>
        <p>
          {gain === null
            ? 'Preencha os três valores sem separador de milhar.'
            : 'Resultado econômico · ' + real(gain)}{' '}
          Confira o custo fiscal ajustado, isenções e o programa de apuração aplicável. Simulação sem cálculo
          de imposto.
        </p>
      </details>
      <details className={panel}>
        <summary className={summary}>Conferência dos comprovantes</summary>
        <p>Marcas temporárias nesta prévia. Ao fechar ou atualizar, são descartadas.</p>
        {[
          'Informes de empregadores, empresa e INSS',
          'Bancos, corretoras, rendimentos e imposto retido',
          'Dependentes, pensão e recibos de despesas',
          'Contratos, compras, vendas e dívidas',
          'Declaração anterior, DARFs e comprovantes de pagamento',
        ].map((t) => (
          <label key={t} className="block">
            <input type="checkbox" /> {t}
          </label>
        ))}
      </details>
    </article>
  );
}
export function Personal148({
  uid,
  month,
  entries,
  paid,
}: {
  uid: string;
  month: string;
  entries: LedgerEntry[];
  paid?: Transaction[];
}) {
  const year = month.slice(0, 4);
  const [data, show] = useState<Annual>();
  const [message, tell] = useState('');
  const [consent, allow] = useState(false);
  async function prepare() {
    show(undefined);
    tell('Conferindo documentos…');
    const ref = (name: string) => collection(db, 'personalFinance', uid, name);
    try {
      const [ledger, assets, planning] = await Promise.all([
        getDocsFromServer(
          query(ref('entries'), where('date', '>=', year + '-01-01'), where('date', '<=', year + '-12-31')),
        ),
        getDocsFromServer(query(ref('assets'), where('acquiredOn', '<=', year + '-12-31'))),
        getDocsFromServer(query(ref('planning'), where('kind', '==', 'debt'))),
      ]);
      if ([ledger, assets, planning].some((r) => r.metadata.hasPendingWrites)) throw Error();
      show(
        organize148(
          year,
          ledger.docs.map((d) => ({ ...d.data(), id: d.id }) as LedgerEntry),
          assets.docs.map((d) => d.data() as Asset),
          planning.docs.map((d) => d.data() as DebtPlan),
        ),
      );
      tell('');
    } catch {
      tell('Consulta anual indisponível ou com alterações pendentes. Tente novamente.');
    }
  }
  const rows = consent && paid ? links148(month, entries, paid) : [];
  return (
    <div className="space-y-2">
      {paid && (
        <div className={panel}>
          <button type="button" aria-expanded={consent} className={action} onClick={() => allow(!consent)}>
            {consent ? 'Ocultar comparação' : 'Comparar transferências PF e PJ neste mês'}
          </button>
          {consent && (
            <>
              <p>
                {rows.length} grupos com valor e data coincidentes em sentidos opostos. Confira a titularidade
                e os comprovantes. Não há alteração de receita, vínculo automático ou envio ao livro
                empresarial.
              </p>
              <div className="max-h-56 overflow-auto overscroll-contain break-words">
                {rows.map((r, i) => (
                  <article key={i} className="py-2">
                    <strong>
                      {r.personal[0].date} · {real(r.personal[0].amountCents)} ·{' '}
                      {r.personal[0].kind === 'income' ? 'PJ → PF' : 'PF → PJ'} ·{' '}
                      {r.ambiguous ? 'Múltiplas possibilidades' : 'A confirmar'}
                    </strong>
                    <p>PF · {r.personal.map((p) => p.description).join(' / ')}</p>
                    <p>PJ · {r.business.map((t) => t.description).join(' / ')}</p>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>
      )}
      <button type="button" className={action} disabled={message.startsWith('Conferindo')} onClick={prepare}>
        Organizar documentos para IRPF · {year}
      </button>
      <p role="status">{message}</p>
      {data && (
        <>
          <Documents data={data} year={year} />
          <button type="button" className={action} onClick={() => show(undefined)}>
            Limpar prévia anual
          </button>
        </>
      )}
    </div>
  );
}
