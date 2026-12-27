import { Regimes78 } from './Regimes78';
import { useState } from 'react';
import { HubSelect } from '@/shared/components/HubSelect';
import { type Book, statements } from '@/shared/books58';
import {
  areas,
  sections,
  type Field78,
  validateItem,
  insight,
  estimate,
  real,
  audit78,
  type Item78,
  type Area78,
} from '@/shared/fiscal78';
import sources from '@/shared/sources60';
import checks from '@/shared/sourceChecks60.json';
import { useCRM } from '@crm';
const field = 'block mt-1 rounded-lg w-full min-w-0 border border-current/20 bg-transparent p-2';
const btn = 'rounded-xl bg-primary-500/15 text-primary-400 font-semibold px-4 py-2 disabled:opacity-40';
const labels: Record<Area78, string> = {
  profile:
    'Dados deste estabelecimento. Confira o regime em Fechamento. A sugestão do simulador vale para a organização inteira.',
  product:
    'Selecione uma oferta existente ou informe o SKU. Códigos precisam de revisão por operação e destino.',
  rule: 'O registro documenta a análise humana. Nenhuma regra executável é ativada por este formulário.',
  scenario:
    'Simples = receita × (alíquota nominal − dedução anual ÷ RBT12) + fixos. Demais regimes usam carga efetiva informada × receita + fixos, com dedução zero. Para MEI com valor fixo, use percentual zero. Compare a mesma base. Não verifica elegibilidade.',
  transition:
    'Em 2026, as alíquotas de transição não se aplicam às operações de optantes pelo Simples (LC 214, art. 348). Calcula IBS e CBS separadamente sobre a base informada. Não aplica créditos, reduções ou períodos de teste automaticamente.',
  credit: 'Somente oportunidades documentadas. Não abate tributos ou efetua compensações.',
  asset: 'Cálculo linear desde o mês de disponibilidade, limitado à vida útil. Sem lançamento automático.',
  partner:
    'Use apenas um identificador interno. Projeção líquida = pró-labore + distribuição − retenções. Não representa autorização para distribuir lucros ou transferir valores.',
  task: 'Para declarações e obrigações acessórias. Registre pagamentos e guias em Tributos.',
  codes:
    'Classifique o produto primeiro. Os formatos são conferidos. Valide a tributação da operação com o contador.',
  certificate:
    'Somente a referência do cofre. Nunca cole senha, chave ou arquivo de certificado. A validade é informativa.',
  movement:
    'Vincule a referência e o valor exato de uma partida existente. A classificação não cria outra receita ou despesa.',
  risk: 'Projeção linear dentro do período informado. Confira mudanças de faixa, segregações e limites proporcionais.',
};
type Props = {
  initial?: string;
  book: Book;
  month: string;
  api: (body: object) => Promise<unknown>;
  run: (fn: () => Promise<void>) => Promise<void>;
  save: (op: string, body: object) => Promise<void>;
};
export default function Fiscal78({ initial, book, month, api, run, save }: Props) {
  const { offers = [] } = useCRM();
  const [view, select] = useState(initial || 'audit'),
    [values, change] = useState<string[]>([]),
    [editing, edit] = useState(false);
  const [archive, store] = useState<{ versions: number[]; suggestion: string }>(),
    [snapshot, preview] = useState<Book>();
  const [prior, carry] = useState<Item78[]>();
  const report = audit78(book, month);
  const area = areas.find((a) => a === view);
  const items = (book.fiscal || []).filter((i) => i.area === area);
  const fields: Field78[] = area ? sections[area].fields : [];
  const set = (i: number, x: string) => {
    const v = [...values];
    v[i] = x;
    change(v);
  };
  const reset = () => {
    change([]);
    edit(false);
  };
  const choices = [
    ['audit', 'Diagnóstico'],
    ['engine', 'Simulador tributário'],
    ...areas.map((a) => [a, sections[a].name]),
    ['sources', 'Radar e fontes oficiais'],
    ['archive', 'Histórico de fechamentos'],
    ['connections', 'Serviços externos'],
  ];
  return (
    <section className="space-y-4 min-w-0">
      <HubSelect
        className={field}
        aria-label="Área fiscal"
        value={view}
        onChange={(e) => {
          const x = e.target.value;
          select(x);
          reset();
          carry(undefined);
          preview(undefined);
          store(undefined);
          if (['archive', 'profile'].includes(x))
            void run(async () =>
              store((await api({ op: 'archive78' })) as { versions: number[]; suggestion: string }),
            );
        }}
      >
        {choices.map(([id, name]) => (
          <option value={id} key={id}>
            {name}
          </option>
        ))}
      </HubSelect>
      {view === 'engine' && <Regimes78 month={month} />}
      {view === 'audit' && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <section>
              <p>Movimento em caixa menos reserva fiscal em aberto</p>
              <strong className="text-2xl">{real(report.afterReserve)}</strong>
              <p className="text-xs">Não representa saldo disponível para distribuição.</p>
            </section>
            <section>
              <p>Pontos de conferência</p>
              <strong className="text-2xl">{report.notices.length}</strong>
            </section>
          </div>
          {report.notices.map((notice, i) => (
            <p key={i} className="border-b border-current/10 pb-2">
              {notice}
            </p>
          ))}
          <p>As verificações cobrem os dados deste livro. Ausência de alertas não certifica conformidade.</p>
        </>
      )}
      {area && (
        <>
          <p>{labels[area]}</p>
          {['profile', 'asset', 'product'].includes(area) &&
            !book.closed &&
            !editing &&
            (area !== 'profile' || !items.length) && (
              <>
                <button
                  className={btn}
                  onClick={() =>
                    run(async () => {
                      const data = (await api({ op: 'prior78' })) as Item78[];
                      carry(
                        data.filter(
                          (i) => i.area === area && !items.some((j) => j.values[0] === i.values[0]),
                        ),
                      );
                    })
                  }
                >
                  Consultar mês anterior encerrado
                </button>
                {prior && !prior.length && <p>Nenhum registro disponível para reaproveitar.</p>}
                {prior?.map((i) => (
                  <button
                    key={i.version}
                    className={btn}
                    onClick={() => {
                      change(i.values);
                      carry(undefined);
                    }}
                  >
                    Preencher com {i.values[0]}
                  </button>
                ))}
              </>
            )}
          {area === 'profile' && !book.closed && (
            <div className="flex flex-wrap gap-2 items-center">
              <button
                className={btn}
                onClick={() =>
                  run(async () => {
                    const data = (await api({ op: 'lookup108' })) as string[];
                    if (!Array.isArray(data) || data.length !== 8) throw Error('Consulta indisponível.');
                    const old = items[0]?.values;
                    if (old) {
                      for (const k of [4, 5, 7]) data[k] = old[k];
                    }
                    edit(true);
                    change(data);
                  })
                }
              >
                Consultar CNPJ na BrasilAPI
              </button>
              <small>
                Envia apenas o CNPJ. Confira os campos preenchidos antes de salvar. Inscrições e regime exigem
                revisão.
              </small>
            </div>
          )}
          {area === 'profile' && !editing && !items.length && !book.closed && (
            <button
              className={btn}
              onClick={() => {
                const copy = Array.from({ length: fields.length }, (_, i) => values[i] || '');
                copy[1] = 'SP';
                copy[3] = '8219999';
                change(copy);
              }}
            >
              Sugerir SP e CNAE de digitador · conferir no CCMEI
            </button>
          )}
          {area === 'profile' && archive?.suggestion && <p>Regime no simulador · {archive.suggestion}</p>}
          {items.map((item) => (
            <article key={item.version} className="border-b border-current/10 py-2 break-words">
              <strong>{item.values[0]}</strong>
              <p>{insight(item, month)}</p>
              <details>
                <summary>Conferir dados · versão {item.version}</summary>
                {fields.map((f, i) => (
                  <p key={i}>
                    {f.label} · {item.values[i]}
                  </p>
                ))}
              </details>
              {!book.closed && (
                <button
                  className={btn}
                  onClick={() => {
                    change(item.values);
                    edit(true);
                  }}
                >
                  Revisar
                </button>
              )}
            </article>
          ))}
          {area === 'scenario' && items.length > 1 && (
            <p>
              {items.every((i) => [2, 3].every((k) => Number(i.values[k]) === Number(items[0].values[k])))
                ? 'Diferença anualizada entre cenários · ' +
                  real(
                    12 *
                      (Math.max(...items.map((i) => estimate(i.values).tax)) -
                        Math.min(...items.map((i) => estimate(i.values).tax))),
                  )
                : 'Há bases ou custos diferentes. Ajuste antes de comparar.'}
            </p>
          )}
          {!book.closed && (!items.length || area !== 'profile' || editing) && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void run(async () => {
                  let item: Item78;
                  try {
                    item = validateItem({ area, values }, book.version + 1);
                  } catch (e) {
                    throw Error(
                      e instanceof Error && e.message.startsWith('Confira')
                        ? e.message
                        : 'Revise os valores e datas.',
                    );
                  }
                  if (
                    !editing &&
                    items.some((x) => x.values[0].toLowerCase() === item.values[0].toLowerCase())
                  )
                    throw Error('Identificador existente. Use Revisar.');
                  await save('fiscal78', { item });
                  reset();
                });
              }}
              className="space-y-4"
            >
              <h3 className="font-semibold">{editing ? 'Revisão' : 'Novo registro'}</h3>
              {area === 'product' && !editing && (
                <HubSelect
                  aria-label="Vincular oferta"
                  className={field}
                  value={offers.some((x) => x.id === values[0]) ? values[0] : ''}
                  onChange={(e) => set(0, e.target.value)}
                >
                  <option value="">Informar ID ou SKU</option>
                  {offers.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </HubSelect>
              )}
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {fields.map((f, i) => (
                  <label className="min-w-0" key={f.label}>
                    {f.label}
                    {f.options ? (
                      <HubSelect
                        className={field}
                        aria-label={f.label}
                        value={values[i] || ''}
                        onChange={(e) => set(i, e.target.value)}
                      >
                        <option value="">Escolha</option>
                        {f.options.map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </HubSelect>
                    ) : (
                      <input
                        className={field}
                        type={f.kind === 'date' ? 'date' : 'text'}
                        required
                        maxLength={180}
                        readOnly={editing && !i && area !== 'profile'}
                        inputMode={['money', 'rate', 'integer'].includes(f.kind || '') ? 'decimal' : 'text'}
                        pattern={f.pattern}
                        value={values[i] || ''}
                        onChange={(e) => set(i, e.target.value)}
                      />
                    )}
                  </label>
                ))}
              </div>
              <button className={btn} disabled={fields.some((_, i) => !values[i]?.trim())}>
                Salvar na competência
              </button>
              {editing && (
                <button type="button" className="ml-3" onClick={reset}>
                  Cancelar
                </button>
              )}
            </form>
          )}
        </>
      )}
      {view === 'sources' && (
        <>
          <p>
            Última consulta do catálogo. O hash detecta mudança de conteúdo, inclusive de formatação. Acesso à
            página não confirma vigência.
          </p>
          {Object.entries(sources).map(([name, url]) => {
            const check = checks[name as keyof typeof checks];
            return (
              <div
                key={name}
                className="flex flex-wrap justify-between gap-2 border-b border-current/10 pb-2"
              >
                <a className="text-primary-400" href={url} target="_blank" rel="noreferrer">
                  {name} ↗
                </a>
                <span>
                  {check?.status} · {check?.checked}
                </span>
              </div>
            );
          })}
        </>
      )}
      {view === 'archive' && archive && (
        <>
          <p>
            Versões preservadas ao encerrar este livro desde a atualização. Consulta somente para leitura.
          </p>
          {!archive.versions.length && <p>Ainda não há versões encerradas.</p>}
          {archive.versions.map((key) => (
            <button
              key={key}
              className={btn}
              onClick={() => run(async () => preview((await api({ op: 'snapshot78', key })) as Book))}
            >
              Versão {key}
            </button>
          ))}
          {snapshot && (
            <>
              <p>
                Versão {snapshot.version} · {snapshot.regime} · {snapshot.entries.length} partidas · resultado{' '}
                {real(statements(snapshot.entries).profit)}
              </p>
              <p>
                Variação até agora ·{' '}
                {real(statements(book.entries).profit - statements(snapshot.entries).profit)}
              </p>
              {snapshot.fiscal?.map((i) => (
                <p key={i.version}>
                  {i.values[0]} · {insight(i, month)}
                </p>
              ))}
              <button
                className={btn}
                onClick={() =>
                  run(async () => {
                    const { export58 } = await import('../services/booksExport');
                    await export58(
                      snapshot,
                      month + '-v' + snapshot.version,
                      async (id) => ((await api({ op: 'file', id })) as { data: string }).data,
                    );
                  })
                }
              >
                Exportar versão
              </button>
            </>
          )}
        </>
      )}
      {view === 'connections' && (
        <>
          {[
            'Open Finance',
            'Integra Contador',
            'NF-e e NFC-e',
            'NFS-e',
            'SPED',
            'eSocial',
            'EFD-Reinf',
            'DCTFWeb',
            'IA e memória',
          ].map((n) => (
            <p key={n}>{n} · desativado</p>
          ))}
          <p>
            Exige configuração de servidor, autorização e testes com cada serviço. Nenhum dado é transmitido.
          </p>
        </>
      )}
    </section>
  );
}
