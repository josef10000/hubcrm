import { useState, type ReactNode } from 'react';
import type { Book } from '@/shared/books58';
import { annexes, type Annex } from '@/shared/regimes78';
import { real } from '@/shared/fiscal78';
import { bases148, meiPlan148, segregated148, transition148, version148 } from '@/shared/tax148';
import sources from '@/shared/sources60';

const style = 'mt-1 block w-full rounded-lg border border-current/20 p-2 bg-transparent';
function decode(value: string, signed = false) {
  const pattern = signed ? /^-?\d{1,10}([.,]\d{1,2})?$/ : /^\d{1,10}([.,]\d{1,2})?$/;
  if (!pattern.test(value)) throw Error('Informe até duas casas decimais, sem separador de milhar.');
  return Math.round(Number(value.replace(',', '.')) * 100);
}
type Inputs = {
  title: string;
  help: string;
  labels: string[];
  suggestion?: string[];
  calculate: (values: string[]) => ReactNode;
};
function Form({ title, help, labels, suggestion, calculate }: Inputs) {
  const [values, set] = useState<string[]>(suggestion || []);
  function render() {
    if (labels.some((_, i) => !values[i])) return 'Complete os campos. Use zero para valores sem movimento.';
    try {
      return calculate(values);
    } catch (e) {
      return e instanceof Error ? e.message : 'Confira os valores.';
    }
  }
  return (
    <details className="space-y-3 rounded-xl border border-current/15 p-3">
      <summary className="cursor-pointer font-semibold">{title}</summary>
      <p className="text-sm">{help}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {labels.map((name, i) => (
          <label className="min-w-0" key={name}>
            {name}
            <input
              className={style}
              value={values[i] || ''}
              type={name === 'Abertura da empresa' ? 'month' : 'text'}
              inputMode={name === 'Abertura da empresa' ? undefined : 'decimal'}
              onChange={(e) => {
                const next = values.slice();
                next[i] = e.target.value;
                set(next);
              }}
            />
          </label>
        ))}
      </div>
      <div role="status" className="space-y-1 text-sm">
        {render()}
      </div>
    </details>
  );
}
export default function Tax148({ month, mode, book }: { month: string; mode: string; book?: Book }) {
  if (!version148(month)) return null;
  const entries = book?.entries || [];
  const gross = entries.reduce(
    (s, e) => s + e.amount * (Number(e.credit.startsWith('4.1.')) - Number(e.debit.startsWith('4.1.'))),
    0,
  );
  const opening = book?.fiscal?.find((x) => x.area === 'profile')?.values[6]?.slice(0, 7);
  const actual = mode === 'Lucro Real';
  const presumed = mode === 'Lucro Presumido';
  const simple = mode === 'Simples Nacional';
  const money = (v: string) => decode(v);
  const company = mode.startsWith('Lucro');
  if (!company && !simple && mode !== 'MEI geral') return null;
  return (
    <section className="space-y-3">
      {entries.length > 0 && (
        <p className="text-sm">
          Livro do mês · contas 4.1 · {real(gross)} antes de deduções. Confira a competência e a natureza das
          receitas antes de usar.
        </p>
      )}
      {mode === 'MEI geral' && (
        <Form
          title="Limites e possível desenquadramento"
          help="MEI comum em atividade até dezembro. Inclua o mês selecionado no acumulado. A projeção repete a receita estimada nos meses restantes do ano. A data sugerida considera somente excesso de receita."
          labels={[
            'Abertura da empresa',
            'Faturamento do ano até o mês (R$)',
            'Projeção mensal a seguir (R$)',
          ]}
          suggestion={[opening || '', '', '']}
          calculate={(v) => {
            const r = meiPlan148(month, v[0], money(v[1]), money(v[2]));
            return (
              <>
                <p>Projeção anual · {real(r.forecast)}</p>
                <p>
                  Limite de {real(r.limit)} · {r.crossing}
                </p>
                <p>
                  Limite acrescido de 20% · {real(r.threshold)} · {r.crossing20}
                </p>
                {r.effect && (
                  <p className="text-amber-400">
                    Mantida a hipótese, confira efeitos do desenquadramento desde {r.effect}. Se o excesso
                    ocorreu, revise a comunicação até o último dia útil do mês seguinte ao excesso e a
                    apuração com o contador.
                  </p>
                )}
              </>
            );
          }}
        />
      )}
      {simple && (
        <Form
          title="Segregar receitas e conferir o Fator R"
          help="Informe bases em reais. Use a última linha somente para serviços sujeitos ao Fator R e não os repita em III ou V. Receita e folha dos 12 meses anteriores já apuradas, sem situações de início de atividade. Use o anexo confirmado para cada atividade."
          labels={[
            'RBT12 da empresa',
            'Folha e encargos FS12',
            ...annexes.map((a) => 'Receita direta · Anexo ' + a),
            'Serviços sujeitos ao Fator R',
          ]}
          calculate={(v) => {
            const [annual, payroll, ...bases] = v.map(money);
            const r = segregated148(
              month,
              annual,
              payroll,
              Object.fromEntries(annexes.map((a, i) => [a, bases[i]])) as Record<Annex, number>,
              bases[5],
            );
            return (
              <>
                {bases[5] > 0 && (
                  <p>
                    Fator R truncado · {r.factor}% · Anexo {r.selected} · diferença até 28% da RBT12 ·{' '}
                    {real(r.missingPayroll)}
                  </p>
                )}
                {r.rows.map((row) => (
                  <p key={row.annex}>
                    Anexo {row.annex} · {real(row.amount)} × {row.estimate.effective.toFixed(4)}% ·{' '}
                    {real(row.estimate.amount)}
                  </p>
                ))}
                <strong>Estimativa bruta somada · {real(r.total)}</strong>
                <p>
                  Sem sublimites, reduções, substituição tributária e ajustes de partilha. Confira a CPP
                  externa em IV.
                </p>
                <a
                  className="text-primary-400"
                  href={sources['Receita · Manual PGDAS-D']}
                  target="_blank"
                  rel="noreferrer"
                >
                  Consultar manual PGDAS-D
                </a>
              </>
            );
          }}
        />
      )}
      {(actual || presumed) && (
        <Form
          title="Formação das bases trimestrais"
          help={
            presumed
              ? 'Uma atividade por simulação. Informe percentuais efetivos confirmados para a atividade e o período, já considerando acréscimos aplicáveis. Não some impostos de simulações isoladas de várias atividades, pois o adicional depende da base consolidada.'
              : 'Informe o resultado antes de IRPJ e CSLL, inclusive negativo. Revise as adições e exclusões separadamente. Não apura compensação de prejuízos, LALUR ou LACS.'
          }
          labels={
            presumed
              ? [
                  'Receita trimestral elegível (R$)',
                  'Presunção efetiva IRPJ (%)',
                  'Presunção efetiva CSLL (%)',
                  'Outros acréscimos à base do IRPJ (R$)',
                  'Outros acréscimos à base da CSLL (R$)',
                ]
              : [
                  'Resultado contábil do trimestre (R$)',
                  'Adições IRPJ (R$)',
                  'Adições CSLL (R$)',
                  'Exclusões IRPJ (R$)',
                  'Exclusões CSLL (R$)',
                ]
          }
          calculate={(v) => {
            const r = bases148(
              month,
              presumed ? 'presumed' : 'actual',
              decode(v[0], actual),
              money(v[1]),
              money(v[2]),
              money(v[3]),
              money(v[4]),
            );
            return (
              <>
                <p>
                  Base ajustada IRPJ · {real(r.irBase)} · CSLL · {real(r.csBase)}
                </p>
                <p>
                  IRPJ · {real(r.irpj)} · adicional · {real(r.additional)} · CSLL · {real(r.csll)}
                </p>
                <strong>Total parcial estimado · {real(r.total)}</strong>
              </>
            );
          }}
        />
      )}
      {company && (
        <Form
          title="Transição de IBS e CBS"
          help="Cenário com taxas e créditos elegíveis informados. Mantenha cada imposto separado. Revise obrigações acessórias, dispensas de recolhimento e compensações. Não calcula guia nem autoriza aproveitamento."
          labels={[
            'Base comum (R$)',
            'Taxa IBS (%)',
            'Taxa CBS (%)',
            'Crédito IBS revisado (R$)',
            'Crédito CBS revisado (R$)',
          ]}
          calculate={(v) => {
            const r = transition148(
              month,
              mode,
              money(v[0]),
              money(v[1]),
              money(v[2]),
              money(v[3]),
              money(v[4]),
            );
            return (
              <>
                {Object.entries(r).map(([key, value]) => (
                  <p key={key}>
                    {key.toUpperCase()} · débito teórico {real(value.debit)} · saldo devedor{' '}
                    {real(value.after)} · crédito sem uso {real(value.unused)}
                  </p>
                ))}
                <a
                  href={sources['LC 214/2025 · Câmara']}
                  className="text-primary-400"
                  target="_blank"
                  rel="noreferrer"
                >
                  Conferir LC 214, arts. 343, 346 e 348
                </a>
              </>
            );
          }}
        />
      )}
    </section>
  );
}
