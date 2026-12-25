import { useState } from 'react';
import { money, number, pct, previousRange } from './growthModel';
import { economics, emptyInputs, readSearchDays, searchTotals, type EconomicsInputs } from './economics';
import type { GrowthOverview } from '@/shared/growth/contracts';

const labels = {
  cost: 'Investimento em aquisição (R$)',
  newClients: 'Novos clientes confirmados',
  opening: 'Ativos no início do mês',
  lost: 'Cancelamentos dessa base no mês',
  arpu: 'Receita mensal por cliente (R$)',
  margin: 'Margem de contribuição (%)',
};
export function UnitEconomics({ media }: { media?: number }) {
  const [values, set] = useState(emptyInputs);
  const { cac, churn, ltv, ratio } = economics(values);
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-semibold">CAC, churn e LTV · cenário manual</summary>
      <p className="mt-3 text-text-muted">
        Preencha a mesma operação e um mês de referência. Inclua todos os custos de aquisição e apenas clientes
        realmente novos. Recompras não entram no denominador.
      </p>
      {media !== undefined && (
        <p className="my-2">
          Mídia paga observada no período · {money(media)}. Confira o intervalo e acrescente os outros custos
          antes de informar o investimento.
        </p>
      )}
      <div className="my-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {(Object.keys(labels) as (keyof EconomicsInputs)[]).map((k) => (
          <label key={k} className="grid gap-1">
            {labels[k]}
            <input
              className="min-w-0 rounded-xl border border-current/10 bg-transparent p-2"
              type="text"
              inputMode={['cost', 'arpu', 'margin'].includes(k) ? 'decimal' : 'numeric'}
              maxLength={14}
              value={values[k]}
              onChange={(e) => set({ ...values, [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-4 text-sm font-semibold tabular-nums" aria-live="polite">
        <span>CAC informado · {cac === null ? '—' : money(cac)}</span>
        <span>Churn mensal · {churn === null ? '—' : pct(churn, 1)}</span>
        <span>LTV estimado · {ltv === null ? '—' : money(ltv)}</span>
        <span>LTV/CAC · {ratio === null ? '—' : number(ratio) + '×'}</span>
      </div>
      <p className="my-3 text-xs text-text-muted">
        CAC = investimento ÷ novos clientes. Churn = cancelamentos da base inicial ÷ base inicial. Para
        assinaturas, LTV = receita mensal por cliente × margem ÷ churn. Pressupõe margem e churn constantes, sem
        expansão ou desconto financeiro. Churn zero não gera estimativa de LTV. Dados ausentes, inválidos ou sem
        denominador aparecem como —.
      </p>
      <button type="button" className="text-primary-400" onClick={() => set(emptyInputs)}>
        Limpar cenário
      </button>
    </details>
  );
}
export function GrowthEconomics({
  data,
  filtered,
  media,
}: {
  data: GrowthOverview;
  filtered: boolean;
  media?: number;
}) {
  const co = !filtered && !data.partial ? data.cohorts : undefined;
  const buyers = co?.months.reduce((a, m) => a + m.people, 0) || 0;
  const repeat = co?.months.reduce((a, m) => a + m.repeat, 0) || 0;
  const amount = co?.months.reduce((a, m) => a + m.cents, 0) || 0;
  return (
    <div className="space-y-3">
      <h3 className="font-semibold">Recompra e aquisição</h3>
      {co && buyers ? (
        <>
          <p>
            {number(buyers)} compradores · {pct(repeat, buyers)} recompraram · {money(amount / 100 / buyers)}{' '}
            por comprador identificado.
          </p>
          <p className="text-xs text-text-muted">
            {number(co.identified)} de {number(co.orders)} pagamentos próprios de valor positivo identificados
            na janela. A primeira compra observada pode pertencer a um cliente antigo.
          </p>
        </>
      ) : (
        <p className="text-xs text-text-muted">
          {filtered
            ? 'Limpe os filtros para ver a recompra consolidada do checkout.'
            : data.partial
              ? 'O período está incompleto. Reduza o intervalo para consultar a recompra.'
              : 'Sem pagamentos identificados suficientes para medir recompra.'}
        </p>
      )}
      <UnitEconomics media={media} />
    </div>
  );
}
export function SearchCoverage({ from, to }: { from: string; to: string }) {
  const [days, load] = useState<ReturnType<typeof readSearchDays>>([]);
  const [reading, setReading] = useState(false);
  const [error, warn] = useState('');
  const current = searchTotals(days, from, to);
  const prev = previousRange(from, to);
  const prior = searchTotals(days, prev.from, prev.to);
  const span = 1 + (Date.parse(to) - Date.parse(from)) / 86400000;
  return (
    <details className="mt-4 border-t border-current/10 pt-4 text-sm">
      <summary className="cursor-pointer font-semibold">SEO · Google Search Console</summary>
      <p className="my-3 text-text-muted">
        Escolha o CSV diário do relatório de desempenho de uma propriedade. Somente as datas do painel filtram o
        arquivo. Os dados ficam nesta tela, sem envio ao servidor nem soma com as visitas do Hub.
      </p>
      <label>
        Arquivo diário (Data, Cliques, Impressões)
        <input
          className="my-2 block w-full min-w-0 text-sm"
          type="file"
          disabled={reading}
          accept=".csv,text/csv"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            e.target.value = '';
            setReading(true);
            load([]);
            warn('');
            try {
              if (file.size > 500000) throw Error('Máximo de 500 KB.');
              load(readSearchDays(await file.text()));
            } catch (err) {
              warn(err instanceof Error ? err.message : 'Não foi possível ler o arquivo.');
            } finally {
              setReading(false);
            }
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      {days.length > 0 && (
        <div className="space-y-2" role="status">
          {current ? (
            <p>
              {number(current.impressions)} impressões · {number(current.clicks)} cliques · CTR{' '}
              {pct(current.clicks, current.impressions)} · {current.days} de {span} dias medidos
            </p>
          ) : (
            <p>Sem medições no intervalo selecionado.</p>
          )}
          {prior && current && prior.days === span && current.days === span ? (
            <p>
              Período anterior · {number(prior.clicks)} cliques · CTR {pct(prior.clicks, prior.impressions)}
            </p>
          ) : (
            <p>Para comparar, inclua no arquivo todos os dias dos dois períodos.</p>
          )}
          <button className="text-primary-400" onClick={() => load([])}>
            Descartar leitura
          </button>
        </div>
      )}
    </details>
  );
}
