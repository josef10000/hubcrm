import OwnerBridge from './OwnerBridge';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import type { Transaction } from '@/types';
import { useState } from 'react';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { money, parseMoney } from '../personal/ledger';
import { reportControl } from '../personal/analysis/analysisUtils';
import { businessPlan, groupWorth, previousMonthPayments, type Projection } from './businessModel';

interface Props {
  projections: Projection[];
  balance: number | null;
  transactions: Transaction[];
}
const fields = {
  cash: 'Caixa inicial (R$)',
  floor: 'Piso de despesas por mês (R$)',
  months: 'Meses de reserva',
  tax: 'Imposto adicional (%)',
  payout: 'Distribuição ao fim do ano (%)',
  hours: 'Horas no mês anterior',
  assets: 'Outros ativos (R$)',
  debts: 'Passivos atuais (R$)',
};
export function BusinessPlanning(props: Props) {
  const hidden = useHubPrivacy();
  return hidden ? <p>Planejamento empresarial · ****</p> : <Scenario {...props} />;
}
function Scenario({ projections, balance, transactions }: Props) {
  const { isOwner } = useOrgQueryScope();
  const [values, set] = useState({
    cash: '',
    floor: '',
    months: '3',
    tax: '0',
    payout: '50',
    hours: '',
    assets: '',
    debts: '',
  });
  const [companies, update] = useState<string[]>([]);
  const { count, previous, costs } = previousMonthPayments(transactions, new Date());
  const number = (v: string) => (v ? (parseMoney(v) ?? NaN) / 100 : 0);
  const cash = values.cash ? number(values.cash) : (balance ?? NaN);
  const floor = values.floor ? number(values.floor) : costs;
  const months = number(values.months),
    tax = number(values.tax),
    payout = number(values.payout),
    hours = number(values.hours);
  const valid =
    [cash, ...Object.values(values).map(number), ...companies.map(number)].every(Number.isFinite) &&
    Object.entries(values).every(([key, value]) => key === 'cash' || number(value) >= 0) &&
    tax <= 100 &&
    payout <= 100 &&
    months <= 120;
  const plan = businessPlan(projections, { cash, floor, months, tax, payout });
  const worth = groupWorth(
    Math.round(cash * 100),
    Math.round(number(values.assets) * 100),
    Math.round(number(values.debts) * 100),
    companies.map((v) => Math.round(number(v) * 100)),
  );
  return (
    <section className="hub-panel space-y-4 p-4 text-sm text-text-main sm:p-6">
      <h3 className="text-lg font-semibold">Planejamento empresarial · 12 meses</h3>
      <p className="text-text-muted">
        Simulação local, sem lançamentos. Contratos inadimplentes e atrasos entram no mês atual. Planos
        mensais sem vencimento informado começam neste mês. O piso sugerido é a despesa paga no mês anterior.
        Vale o maior valor entre piso e saídas previstas a cada mês.
      </p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {(Object.keys(fields) as (keyof typeof fields)[]).map((key) => (
          <label key={key}>
            {fields[key]}
            <input
              className={reportControl}
              inputMode="decimal"
              value={values[key]}
              placeholder={
                key === 'cash'
                  ? balance === null
                    ? 'Informe o saldo'
                    : money(Math.round(balance * 100))
                  : key === 'floor'
                    ? money(Math.round(costs * 100))
                    : '0'
              }
              onChange={(e) => set({ ...values, [key]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <details>
        <summary className="cursor-pointer text-primary-400">
          Consolidar outras empresas ({companies.length})
        </summary>
        <p className="my-2 text-text-muted">
          Informe o patrimônio líquido de cada empresa em reais, excluindo participações e saldos já
          contabilizados no grupo. Valores negativos são aceitos.
        </p>
        {companies.map((value, index) => (
          <label key={index} className="mb-2 flex items-center gap-3">
            Empresa {index + 2}
            <input
              className={reportControl}
              value={value}
              onChange={(e) => update(companies.map((v, i) => (i === index ? e.target.value : v)))}
            />
            <button type="button" onClick={() => update(companies.filter((_, i) => i !== index))}>
              Remover
            </button>
          </label>
        ))}
        <button type="button" className="text-primary-400" onClick={() => update([...companies, ''])}>
          + Adicionar empresa
        </button>
      </details>
      {!valid ? (
        <p role="alert">Confira o saldo, os valores, os percentuais até 100% e a reserva até 120 meses.</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries({
              'Reserva recomendada': money(plan.reserve),
              'Tributos simulados': money(plan.taxTotal),
              'Resultado projetado': money(plan.profit),
              'Distribuição estimada': money(plan.distribution),
              'Resultado pago por hora · mês anterior':
                hours && count ? money(Math.round(previous / hours)) : 'Informe horas e pagamentos',
              'Patrimônio consolidado atual': money(worth),
            }).map(([label, value]) => (
              <div key={label}>
                <p className="text-text-muted">{label}</p>
                <strong className="text-lg tabular-nums">{value}</strong>
              </div>
            ))}
          </div>
          {isOwner && <OwnerBridge plan={{ ...plan, months, payout, cash }} worth={worth} />}
          <p className={plan.danger ? 'text-amber-400' : 'text-text-muted'}>
            {plan.danger
              ? 'Risco de caixa negativo · ' + plan.danger
              : 'Sem saldo negativo no cenário informado.'}
          </p>
          <details>
            <summary className="cursor-pointer text-primary-400">Ver projeção após impostos</summary>
            <div className="overflow-auto">
              <table className="w-full text-right tabular-nums">
                <thead>
                  <tr>
                    {['Mês', 'Saídas', 'Tributos', 'Saldo'].map((t) => (
                      <th key={t} className="p-2">
                        {t}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {plan.series.map((row) => (
                    <tr key={row.label} className="border-t border-text-muted/15">
                      <th className="p-2">{row.label}</th>
                      <td>{money(row.cost)}</td>
                      <td>{money(row.levy)}</td>
                      <td className={row.balance < 0 ? 'text-amber-400' : ''}>{money(row.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
          <p className="text-xs text-text-muted">
            Use só a alíquota efetiva sobre receitas ainda fora das despesas. A reserva cobre a saída média
            com impostos. A distribuição considera apenas o resultado positivo que sobra acima da reserva ao
            final da projeção. Valide os tributos e o lucro distribuível com a contabilidade.
          </p>
        </>
      )}
    </section>
  );
}
