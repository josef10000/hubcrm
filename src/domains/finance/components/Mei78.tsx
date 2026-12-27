import Activities78 from './Activities78';
import { useState } from 'react';
import { HubSelect } from '@/shared/components/HubSelect';
import { salesPlan78, bands78, das78, year78, sum78, type MeiReport, type Month78 } from '@/shared/mei78';
import { csv58, type Book, taxAmount, statements } from '@/shared/books58';
import { real } from '@/shared/fiscal78';
import links from '@/shared/sources60';
const field = 'block w-full bg-transparent rounded-lg p-2 border border-current/20 mt-1';
const btn = 'rounded-xl px-4 py-2 bg-primary-500/15 text-primary-400 font-semibold';
export default function Mei78({
  company,
  month,
  b,
  api,
  save,
  run,
  go,
}: {
  company: string;
  month: string;
  b: Book;
  api: (p: object) => Promise<unknown>;
  save: (op: string, p: object) => Promise<void>;
  run: (fn: () => Promise<void>) => Promise<void>;
  go: (n: number) => void;
}) {
  const profile = b.fiscal?.find((i) => i.area === 'profile')?.values;
  const [amounts, set] = useState(b.mei?.amounts.map((n) => (n / 100).toFixed(2)) || bands78.map(() => ''));
  const [plans, changePlans] = useState<string[]>(b.mei?.plans || []);
  const [activity, describe] = useState(b.mei?.activity || '');
  const [incidence, mode] = useState<MeiReport['incidence']>(b.mei?.incidence || 'A confirmar');
  const [employees, hire] = useState(b.mei?.employees || false);
  const [reports, load] = useState<Month78[]>();
  const das = das78(month, incidence);
  const existing = b.duties.find((d) => d.name === 'DAS');
  const [due, schedule] = useState(''),
    [guide, enter] = useState('');
  const valid = amounts.every((x) => /^\d{1,9}([,.]\d{1,2})?$/.test(x));
  const report = {
    amounts: amounts.map((x) => Math.round(Number(x.replace(',', '.')) * 100)),
    employees,
    incidence,
    activity,
    plans,
  };
  const [preview, reviewReport] = useState('');
  const fingerprint = JSON.stringify([company, month, b.version, report]);
  const annual = reports && profile ? year78(reports, profile[6], month) : null;
  const dirty =
    !b.mei ||
    !valid ||
    sum78(b.mei) !== sum78(report) ||
    JSON.stringify(plans) !== JSON.stringify(b.mei.plans || []) ||
    activity !== b.mei.activity ||
    employees !== b.mei.employees ||
    incidence !== b.mei.incidence ||
    report.amounts.some((x, i) => x !== b.mei?.amounts[i]);
  function download() {
    if (!reports || !annual) return;
    const csv = csv58([
      [
        'CNPJ',
        'Mês',
        'Versão',
        'Encerrado',
        ...bands78.map((n) => n + ' (centavos)'),
        'Total (centavos)',
        'Empregado',
      ],
      ...reports.map((r) => [
        company,
        r.month,
        r.version,
        r.closed ? 'Sim' : 'Não',
        ...r.report.amounts,
        sum78(r.report),
        r.report.employees ? 'Sim' : 'Não',
      ]),
    ]);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.download = company + '-MEI-' + month + '.csv';
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold">MEI geral · relatório mensal</h3>
      <Goal78 />
      {b.regime !== 'MEI' ? (
        <button className={btn} onClick={() => go(0)}>
          Escolher MEI em Fechamento e salvar
        </button>
      ) : !profile ? (
        <button className={btn} onClick={() => go(6)}>
          Completar cadastro em Inteligência fiscal → Empresa
        </button>
      ) : (
        <>
          <p>
            {profile[0]} · {profile[2]} / {profile[1]} · CNAE {profile[3]} · abertura {profile[6]}
          </p>
          <button className={btn} onClick={() => go(6)}>
            Revisar atividade e cadastro
          </button>
          <p>
            Use receita bruta, antes das taxas de checkout. A classificação entre receitas com e sem nota
            exige conferência. Preencha zero onde não houve movimento.
          </p>
          <p>
            Receita líquida no livro para comparação · {real(statements(b.entries).revenue)}. Salvar o
            relatório não cria nova venda.
          </p>
          <fieldset disabled={b.closed} className="space-y-3">
            <Activities78 ids={plans} change={changePlans} />
            <div className="grid sm:grid-cols-2 gap-3">
              <label>
                Ocupações e atividades adicionais
                <input
                  className={field}
                  maxLength={120}
                  value={activity}
                  onChange={(e) => describe(e.target.value)}
                />
              </label>
              <label>
                Incidência confirmada no cadastro
                <HubSelect
                  className={field}
                  aria-label="Incidência"
                  value={incidence}
                  onChange={(e) => mode(e.target.value as MeiReport['incidence'])}
                >
                  {['A confirmar', 'ISS', 'ICMS', 'ISS e ICMS'].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </HubSelect>
              </label>
              {bands78.map((label, i) => (
                <label key={label}>
                  {label} (R$)
                  <input
                    className={field}
                    inputMode="decimal"
                    value={amounts[i]}
                    onChange={(e) => {
                      const next = [...amounts];
                      next[i] = e.target.value;
                      set(next);
                    }}
                  />
                </label>
              ))}
            </div>
            <label className="block">
              <input type="checkbox" checked={employees} onChange={(e) => hire(e.target.checked)} /> Houve
              empregado neste mês
            </label>
            {valid && <strong className="block text-lg">Receita bruta · {real(sum78(report))}</strong>}
            {das !== null ? (
              <p>
                DAS mensal estimado · {real(das)}. Inclui R$ 81,05 de INSS em 2026, mais R$ 5 de ISS e/ou R$ 1
                de ICMS conforme cadastro. Sem multa, juros ou situações especiais. Pode ser devido mesmo sem
                vendas.
              </p>
            ) : (
              <p>
                Para estimar o DAS, confirme a incidência e use uma competência com tabela disponível (2026).
              </p>
            )}
            {dirty && valid && preview === fingerprint ? (
              <section
                className="space-y-2 rounded-xl border border-current/20 p-3"
                aria-label="Conferência mensal"
              >
                <strong>Confira o relatório de {month}</strong>
                <p>
                  {company} · {activity} · {incidence} · {employees ? 'Com empregado' : 'Sem empregado'}
                </p>
                {bands78.map((band, i) => (
                  <p key={band}>
                    {band} · {real(report.amounts[i])}
                  </p>
                ))}
                <p>Total do mês · {real(sum78(report))}</p>
                <p>
                  {plans.length} atividades em planejamento. Esta aprovação grava o relatório interno e
                  reinicia as conferências do fechamento. Não gera guia nem transmite declaração.
                </p>
                <button type="button" className={btn} onClick={() => reviewReport('')}>
                  Voltar e editar
                </button>
                <button
                  type="button"
                  className={btn}
                  onClick={() =>
                    run(async () => {
                      await save('mei78', { report });
                      reviewReport('');
                      load(undefined);
                    })
                  }
                >
                  Confirmar e salvar relatório
                </button>
              </section>
            ) : (
              <button
                type="button"
                className={btn}
                disabled={!dirty || !valid || !activity.trim()}
                onClick={() => reviewReport(fingerprint)}
              >
                Revisar antes de salvar
              </button>
            )}
          </fieldset>
          {existing ? (
            <p>
              DAS registrado em Tributos · {real(taxAmount(existing))} · {existing.date} ·{' '}
              {existing.paid ? 'Pago' : 'Em aberto'}
            </p>
          ) : (
            !b.closed && (
              <details>
                <summary>Registrar guia do PGMEI em Tributos</summary>
                <p>Transcreva a guia oficial. Não há cobrança ou pagamento automático.</p>
                <label>
                  Vencimento da guia
                  <input
                    className={field}
                    type="date"
                    value={due}
                    onChange={(e) => schedule(e.target.value)}
                  />
                </label>
                <label>
                  Valor da guia (R$)
                  <input
                    className={field}
                    inputMode="decimal"
                    value={guide}
                    onChange={(e) => enter(e.target.value)}
                  />
                </label>
                <button
                  className={btn}
                  disabled={!due || !/^\d{1,9}([,.]\d{1,2})?$/.test(guide)}
                  onClick={() =>
                    run(() =>
                      save('das78', { date: due, amount: Math.round(Number(guide.replace(',', '.')) * 100) }),
                    )
                  }
                >
                  Registrar valor da guia
                </button>
              </details>
            )
          )}
          <button
            className={btn}
            onClick={() =>
              run(async () => {
                load((await api({ op: 'year78' })) as Month78[]);
              })
            }
          >
            Conferir ano até esta competência
          </button>
          {annual && (
            <section className="space-y-2">
              <p>
                Somente meses salvos como MEI. {dirty ? 'Há alterações fora do cálculo.' : ''}{' '}
                {month.startsWith('2026') ? '' : 'Referência histórica de 2026.'}
              </p>
              <strong>
                {annual.partial ? 'Cobertura parcial' : 'Receita acumulada'} · {real(annual.gross)} de{' '}
                {real(annual.limit)}
              </strong>
              <progress
                className="block w-full"
                value={Math.min(annual.gross, annual.limit)}
                max={annual.limit}
              />
              {!!annual.missing.length && <p>Sem relatório · {annual.missing.join(', ')}</p>}
              {!!annual.conflicts.length && (
                <p>Datas de abertura divergentes · {annual.conflicts.join(', ')}</p>
              )}
              {!annual.partial && annual.excess === 'none' && <p>Até o limite · {real(annual.room)}</p>}
              {annual.first && (
                <p>
                  Excesso identificado até {annual.first}. Confira o primeiro mês de excesso e o prazo de
                  comunicação até o último dia útil do mês seguinte.{' '}
                  {annual.excess === 'above'
                    ? 'Acima de 20%. Verifique efeitos retroativos a janeiro ou à abertura.'
                    : 'Até 20% nos valores informados. Verifique efeitos a partir de janeiro seguinte.'}
                </p>
              )}
              <p>
                Para conferência da DASN-Simei · comércio e indústria{' '}
                {real(annual.amounts.slice(2).reduce((a, x) => a + x, 0))} · serviços{' '}
                {real(annual.amounts[0] + annual.amounts[1])} · empregado nos registros{' '}
                {annual.employees ? 'sim' : 'não'}
              </p>
              <button className={btn} onClick={download}>
                Baixar conferência em CSV
              </button>
            </section>
          )}
        </>
      )}
      <p>
        Digitador independente · 8219-9/99 · ISS. Não presuma que redação autoral, licenciamento de software
        ou vendas de outros produtos estejam cobertos. Confira o CCMEI e a atividade efetiva.
      </p>
      {(
        [
          'Receita · Anexo XI',
          'IBGE · 8219-9/99',
          'Receita · MEI e Simei',
          'INSS · contribuições',
          'PGMEI · emitir DAS',
        ] as const
      ).map((n) => (
        <a key={n} className="block text-primary-400" target="_blank" rel="noreferrer" href={links[n]}>
          {n} ↗
        </a>
      ))}
    </div>
  );
}
function Goal78() {
  const [p, set] = useState(['20', '5', '20']);
  const plan = /^\d{1,8}([,.]\d{1,2})?$/.test(p[2])
    ? salesPlan78(Number(p[0]), Number(p[1]), Math.round(Number(p[2].replace(',', '.')) * 100))
    : null;
  return (
    <details>
      <summary className="cursor-pointer font-semibold">Simular meta de vendas e limite anual</summary>
      <p>
        Exemplo editável · MEI geral em 2026, partindo de zero em janeiro. Não altera os valores registrados.
      </p>
      <div className="grid sm:grid-cols-3 gap-3">
        {['Produtos', 'Vendas diárias por produto', 'Preço unitário (R$)'].map((label, i) => (
          <label key={label}>
            {label}
            <input
              className={field}
              inputMode="decimal"
              value={p[i]}
              onChange={(e) => {
                const v = [...p];
                v[i] = e.target.value;
                set(v);
              }}
            />
          </label>
        ))}
      </div>
      {plan ? (
        <>
          <p>
            {real(plan.daily)} por dia · {real(plan.month)} em 30 dias · {real(plan.year)} em 365 dias
          </p>
          <strong>
            {plan.over <= 365
              ? 'Nesse ritmo, o faturamento bruto ultrapassa R$ 81.000 no dia ' +
                plan.over +
                ' de vendas. Planeje a mudança antes disso.'
              : 'A projeção anual fica dentro do limite de receita. Confira a atividade permitida.'}
          </strong>
        </>
      ) : (
        <p>Informe quantidades inteiras positivas e o preço unitário.</p>
      )}
    </details>
  );
}
