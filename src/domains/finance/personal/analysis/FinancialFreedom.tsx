import { useMemo, useState } from 'react';
import { money, parseMoney, type LedgerEntry } from '../ledger';
import { percent, reportControl, reportHeading } from './analysisUtils';
import { costHistory, freedom } from './freedomModel';
import type { ReportSettings } from './analysisData';
interface Props {
  month: string;
  entries: LedgerEntry[];
  settings: ReportSettings;
  liquid: number;
  invested: number;
}
const duration = (n: number | null) =>
  n === null
    ? 'Mais de 100 anos'
    : n === 0
      ? 'Meta alcançada'
      : Math.floor(n / 12) + ' anos e ' + (n % 12) + ' meses';
export function FinancialFreedom({ month, entries, settings, liquid, invested }: Props) {
  const [purchase, setPurchase] = useState('');
  const history = useMemo(
    () => costHistory(entries, month, settings.annualIpcaPercent),
    [entries, month, settings.annualIpcaPercent],
  );
  const spent = history.filter((row) => row.realCost > 0);
  const average = spent.length
    ? Math.round(spent.reduce((total, row) => total + row.realCost, 0) / spent.length)
    : 0;
  const cost = settings.essentialExpenseCents || average;
  const amount = purchase ? parseMoney(purchase) : 0;
  const scenario = freedom(settings, liquid, invested, cost, amount ?? 0);
  return (
    <section className="mt-6 space-y-4 border-t border-text-muted/15 pt-5 text-sm">
      <h3 className={reportHeading}>Mapa de liberdade financeira</h3>
      <p className="text-text-muted">
        Em {month.slice(5)}/{month.slice(0, 4)} ·{' '}
        {settings.essentialExpenseCents ? 'Gasto desejado' : 'Custo médio corrigido'} de {money(cost)} por mês.
        Ajuste a meta, a retirada e os aportes em Independência financeira.
      </p>
      {cost > 0 && scenario.runway !== null ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              Sem trabalhar, só com saldo após pendências
              <strong className="block text-xl">
                {scenario.runway.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} meses
              </strong>
            </div>
            <div>
              Meta de aposentadoria<strong className="block text-xl">{money(scenario.target)}</strong>
            </div>
          </div>
          <label className="block max-w-sm">
            Simular compra à vista (R$)
            <input
              inputMode="decimal"
              value={purchase}
              onChange={(e) => setPurchase(e.target.value)}
              className={reportControl}
              placeholder="0,00"
            />
          </label>
          {amount === null || amount < 0 ? (
            <p role="alert">Informe um valor positivo.</p>
          ) : scenario.remaining < 0 ? (
            <p role="alert">Faltam {money(-scenario.remaining)} para comprar sem financiamento.</p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[25, 50, 75, 100].map((p) => (
                  <div
                    key={p}
                    className={
                      'border-t-2 pt-2 ' +
                      (scenario.remaining >= (scenario.target * p) / 100
                        ? 'border-primary-400 text-primary-400'
                        : 'border-text-muted/20 text-text-muted')
                    }
                  >
                    {p}%
                    <span className="block tabular-nums">{money(Math.ceil((scenario.target * p) / 100))}</span>
                  </div>
                ))}
              </div>
              <p>
                Tempo até a aposentadoria · {duration(scenario.before)}
                {amount > 0 && (
                  <strong className="block">
                    Após a compra · {duration(scenario.after)} · Restam {money(scenario.remaining)}
                  </strong>
                )}
              </p>
            </>
          )}
          <p className="text-xs text-text-muted">
            Cenário em valores reais com saldo livre e investimentos disponíveis para resgate, sem custos de
            venda. Não altera sua carteira.
          </p>
        </>
      ) : (
        <p>Cadastre gastos ou informe o gasto desejado para calcular sua autonomia.</p>
      )}
      <details>
        <summary className="cursor-pointer text-primary-400">
          Custo de vida e poder de compra · últimos 12 meses
        </summary>
        <p className="my-3 text-xs text-text-muted">
          Meses com movimentação sem pendências. Correção até o mês selecionado pela inflação anual simulada de{' '}
          {percent(settings.annualIpcaPercent)}. Média de gastos dos meses com despesa positiva ·{' '}
          {money(average)}.
        </p>
        {history.length ? (
          <div className="overflow-auto">
            <table className="w-full whitespace-nowrap text-right tabular-nums">
              <thead>
                <tr>
                  {['Mês', 'Gastos', 'Gastos corrigidos', 'Renda', 'Poder de compra da renda'].map((t) => (
                    <th key={t} className="p-2">
                      {t}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {history.map((row) => (
                  <tr key={row.period} className="border-t border-text-muted/15">
                    <th className="p-2">{row.period}</th>
                    {[row.expenseCents, row.realCost, row.incomeCents, row.realIncome].map((v, i) => (
                      <td key={i} className="p-2">
                        {money(v)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>Sem histórico nesse período.</p>
        )}
      </details>
    </section>
  );
}
