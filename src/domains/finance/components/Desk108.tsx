import { Agenda148, Audit148, Match148 } from './Audit148';
import { useState, useMemo } from 'react';
import { HubSelect } from '@/shared/components/HubSelect';
import type { Transaction } from '@/types';
import { review, statements, type Book } from '@/shared/books58';
import { real } from '@/shared/fiscal78';
import { type segregate108, forecast108, type annual108 } from '@/shared/fiscal108';
import { reconcile108, statement108 } from '../services/reconcile108';
const btn = 'rounded-xl px-3 py-2 bg-primary-500/10 text-primary-400 disabled:opacity-50';
const field = 'w-full p-2 rounded-lg border border-current/20 bg-transparent';
type Annual = ReturnType<typeof annual108>;
type Event108 = {
  kind: string;
  period: string;
  reference: string;
  form: string;
  at: number;
  snapshot: Annual | null;
};
export default function Desk108({
  book,
  month,
  paid,
  api,
  run,
  navigate,
}: {
  book: Book;
  company?: string;
  month: string;
  paid: Transaction[];
  api: (v: object) => Promise<unknown>;
  run: (f: () => Promise<void>) => Promise<void>;
  navigate: (index: number, area?: string) => void;
}) {
  const [simple, compare] = useState<ReturnType<typeof segregate108>[]>();
  const [annual, show] = useState<Annual>(),
    [events, list] = useState<Event108[]>([]),
    [opened, open] = useState(false);
  const [form, select] = useState('DASN-SIMEI'),
    [kind, change] = useState('Original'),
    [reference, enter] = useState('');
  const [rows, setRows] = useState<ReturnType<typeof statement108>>([]);
  const matches = useMemo(
    () => (rows.length ? reconcile108(rows, paid, book, month) : []),
    [rows, paid, book, month],
  );
  const [growth, grow] = useState('0'),
    [rate, tax] = useState(''),
    [base, setBase] = useState(String(statements(book.entries).revenue / 100));
  const inputs = [base, growth, rate].map((s) => Number(s.replace(',', '.')));
  const valid =
    [base, growth, rate].every((s) => /^-?\d{1,9}([.,]\d{1,2})?$/.test(s)) &&
    inputs[0] >= 0 &&
    inputs[1] >= -100 &&
    inputs[1] <= 50 &&
    inputs[2] >= 0 &&
    inputs[2] <= 100;
  const forecast = valid ? forecast108(month, inputs[0] * 100, inputs[1], inputs[2]) : [];
  const { blockers, unlinked } = review(book);
  const items = book.fiscal || [];
  const rules = items.filter(
    (i) =>
      i.area === 'rule' &&
      (i.values[6] !== 'Parecer registrado' ||
        i.values[3].slice(0, 7) > month ||
        i.values[4].slice(0, 7) < month),
  );
  const year = month.slice(0, 4);

  const load = async () => {
    list((await api({ op: 'dossier108' })) as Event108[]);
    open(true);
  };
  const record = async (action: string) => {
    const result = (await api({
      op: 'record108',
      kind: action,
      form: action === 'Revisão' ? 'DASN-SIMEI' : form,
      reference,
      versions: annual?.versions,
    })) as Event108;
    list((prev) => [result, ...prev]);
    enter('');
  };
  const totalByLine = new Map<string, number>();
  for (const e of book.entries)
    if (e.credit.startsWith('4.1.')) totalByLine.set(e.line, (totalByLine.get(e.line) || 0) + e.amount);
  const moves = new Set(items.filter((x) => x.area === 'movement').map((x) => x.values[0]));
  const transfers = paid.filter(
    (t) =>
      !moves.has(t.id) &&
      /transfer[eê]ncia|mesma titularidade|pr[oó][ -]?labore|aporte|distribuiç[aã]o de lucro/i.test(
        t.description,
      ),
  );
  return (
    <section className="space-y-4 break-words">
      <header>
        <h3 className="font-semibold text-lg">Prontidão fiscal · {month}</h3>
        <p>
          {book.closed
            ? 'Fechamento interno concluído'
            : blockers.length
              ? blockers.length + ' pendências internas'
              : 'Conferências internas concluídas'}{' '}
          · Revisão profissional pendente · Transmissão bloqueada
        </p>
      </header>
      <div className="flex flex-wrap gap-2">
        {[
          ['Fechamento', 0, ''],
          ['Produtos', 6, 'product'],
          ['Simular regimes', 6, 'scenario'],
          ['IBS e CBS', 6, 'transition'],
          ['Radar legal', 6, 'sources'],
          ['Agente', 5, ''],
        ].map(([name, i, a]) => (
          <button key={name} className={btn} onClick={() => navigate(Number(i), String(a))}>
            {name}
          </button>
        ))}
      </div>
      <details className="space-y-2" open>
        <summary>Agenda e conferências</summary>
        <Agenda148 book={book} month={month} context={{ events, mei: annual, simple }} />
        {blockers.map((x) => (
          <p key={x}>○ {x}</p>
        ))}
        {rules.map((i) => (
          <p key={i.version}>Revisar vigência ou parecer · {i.values[0]}</p>
        ))}
        <button className={btn} onClick={() => navigate(6, 'task')}>
          Gerenciar obrigações
        </button>{' '}
        <button className={btn} onClick={() => navigate(6, 'rule')}>
          Conferir regras
        </button>
      </details>
      <Audit148 book={book} month={month} paid={paid} navigate={navigate} />
      <details className="space-y-3" open={new URLSearchParams(window.location.search).get('fiscal')==='declaracoes'}>
        <summary>Declarações e recibos · {year}</summary>
        <p>
          Consulte os relatórios salvos antes da revisão. Alterações ainda abertas no formulário ficam de
          fora.
        </p>
        <button
          className={btn}
          onClick={() =>
            run(async () => {
              show(undefined);
              await load();
              show((await api({ op: 'annual108' })) as Annual);
            })
          }
        >
          Preparar DASN-SIMEI
        </button>
        {annual && (
          <article className="space-y-2">
            <h4>Prévia do MEI comum · {year}</h4>
            <p>Comércio e indústria · {real(annual.declaration.declaracao.valorReceitaComercio * 100)}</p>
            <p>Serviços · {real(annual.declaration.declaracao.valorReceitaServico * 100)}</p>
            <p>
              Receita bruta · {real(annual.gross)} · Teve empregado ·{' '}
              {annual.declaration.declaracao.indicadorEmpregado ? 'Sim' : 'Não'}
            </p>
            {annual.excess && <p>Limite excedido. Revise o desenquadramento antes de declarar.</p>}
            {annual.blockers.length > 0 && (
              <p>Revisar meses ausentes, divergentes ou abertos · {annual.blockers.join(', ')}</p>
            )}
            <p>
              Confira o período efetivo de opção pelo SIMEI e situações especiais no portal. Esta prévia cobre
              o ano regular, sem baixa ou mudança de regime.
            </p>
            <button
              className={btn}
              disabled={!!annual.blockers.length || annual.excess || reference.trim().length < 3}
              onClick={() => run(() => record('Revisão'))}
            >
              Aprovar prévia interna usando a referência abaixo
            </button>
            <a
              className="block underline"
              target="_blank"
              rel="noreferrer"
              href="https://www8.receita.fazenda.gov.br/SimplesNacional/Aplicacoes/ATSPO/dasnsimei.app/Identificacao"
            >
              Abrir declaração oficial
            </a>
          </article>
        )}
        <p>
          PGDAS-D e DEFIS · créditos de receita do mês por linha, antes de estornos, segregação fiscal e
          ajustes anuais
        </p>
        {Array.from(totalByLine, ([line, value]) => (
          <p key={line}>
            {line} · {real(value)}
          </p>
        ))}
        <button
          className={btn}
          onClick={() =>
            run(async () => compare((await api({ op: 'simple108' })) as ReturnType<typeof segregate108>[]))
          }
        >
          Preparar conferência anual do Simples
        </button>
        {simple && (
          <article>
            <strong>{simple.length} meses cadastrados de 12</strong>
            <p>
              Movimento por linha, CNAE, destino e documento. Confira a data da opção, o regime de caixa ou
              competência, RBT12, atividades, estoque e informações de sócios antes de apurar.
            </p>
            {simple.map((r) => (
              <details key={r.month}>
                <summary>
                  {r.month} · {r.regime} · {r.closed ? 'Encerrado' : 'Aberto'} · {r.unclassified} a
                  classificar
                </summary>
                {Object.entries(r.revenue).map(([k, n]) => (
                  <p key={k}>
                    {k} · {real(n)}
                  </p>
                ))}
                <p>
                  {r.partners} registros de sócios · versão {r.version}
                </p>
              </details>
            ))}
          </article>
        )}
        <button className={btn} onClick={() => navigate(6, 'engine')}>
          Revisar bases e anexos
        </button>
        <button className={btn} onClick={() => run(load)}>
          Consultar histórico anual
        </button>
        {opened && (
          <>
            <label>
              Referência da revisão ou protocolo externo
              <input
                className={field}
                maxLength={120}
                value={reference}
                onChange={(e) => enter(e.target.value)}
              />
            </label>
            <div className="grid gap-2 sm:grid-cols-2">
              <HubSelect
                aria-label="Serviço fiscal"
                className={field}
                value={form}
                onChange={(e) => select(e.target.value)}
              >
                {['DASN-SIMEI', 'PGDAS-D', 'DEFIS', 'NF-e', 'NFC-e', 'NFS-e'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </HubSelect>
              <HubSelect
                aria-label="Evento externo"
                className={field}
                value={kind}
                onChange={(e) => change(e.target.value)}
              >
                {['Original', 'Retificadora', 'Cancelamento', 'Correção', 'Devolução'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </HubSelect>
            </div>
            <button
              disabled={reference.trim().length < 3}
              className={btn}
              onClick={() => run(() => record(kind))}
            >
              Registrar protocolo informado
            </button>
            <p>
              Histórico interno · até 100 eventos recentes. Registros manuais não confirmam aceitação pelo
              governo. Guarde comprovantes em Documentos.
            </p>
            {events.map((e) => (
              <p key={e.at + e.reference}>
                {e.period} · {e.form} · {e.kind} · {e.reference} {e.snapshot && real(e.snapshot.gross)}
                {e.snapshot && annual && (
                  <span className="block">
                    Diferença da prévia atual · {real(annual.gross - e.snapshot.gross)} · Serviços{' '}
                    {real(
                      Math.round(
                        (annual.declaration.declaracao.valorReceitaServico -
                          e.snapshot.declaration.declaracao.valorReceitaServico) *
                          100,
                      ),
                    )}{' '}
                    · Comércio{' '}
                    {real(
                      Math.round(
                        (annual.declaration.declaracao.valorReceitaComercio -
                          e.snapshot.declaration.declaracao.valorReceitaComercio) *
                          100,
                      ),
                    )}
                  </span>
                )}{' '}
                {e.snapshot &&
                  annual &&
                  JSON.stringify(e.snapshot.versions) !== JSON.stringify(annual.versions) &&
                  '· Revisar novamente'}
              </p>
            ))}
          </>
        )}
      </details>
      <details className="space-y-2">
        <summary>Conciliação e movimentos dos sócios</summary>
        <p>
          {unlinked} receitas sem documento vinculado. Compare o extrato da empresa com pagamentos da
          organização. Nenhum lançamento será criado.
        </p>
        <label>
          Extrato OFX ou CSV · data;valor;descricao · AAAA-MM-DD ou DD/MM/AAAA
          <input
            className={field}
            type="file"
            accept=".ofx,.csv"
            onChange={(e) => {
              const f = e.target.files?.[0];
              setRows([]);
              e.target.value = '';
              if (f)
                void run(async () => {
                  if (f.size > 2000000) throw Error('Limite de 2 MB.');
                  setRows(statement108(await f.text()));
                });
            }}
          />
        </label>
        {rows.length > 0 && (
          <button type="button" className={btn} onClick={() => setRows([])}>
            Limpar prévia do extrato
          </button>
        )}
        <Match148 rows={matches} />
        {transfers.map((t) => (
          <p key={t.id}>
            Conferir natureza · {t.description} · {real(t.amount * 100)} · {t.id}
          </p>
        ))}
        <button className={btn} onClick={() => navigate(6, 'movement')}>
          Classificar movimento
        </button>{' '}
        <button className={btn} onClick={() => navigate(6, 'partner')}>
          Revisar retiradas e lucros
        </button>
      </details>
      <details className="space-y-2">
        <summary>Projeção de impostos · próximos 12 meses</summary>
        <p>
          Simulação linear de carga efetiva com variação composta da receita. Revise mudanças de faixa no
          simulador.
        </p>
        <label>
          Receita inicial em R$
          <input className={field} value={base} onChange={(e) => setBase(e.target.value)} />
        </label>
        <label>
          Variação mensal de −100 a 50%
          <input className={field} value={growth} onChange={(e) => grow(e.target.value)} />
        </label>
        <label>
          Carga efetiva de 0 a 100%
          <input className={field} value={rate} onChange={(e) => tax(e.target.value)} />
        </label>
        {valid && <strong>Tributos estimados · {real(forecast.reduce((n, x) => n + x.tax, 0))}</strong>}
        {forecast.map((x) => (
          <p key={x.month}>
            {x.month} · Receita {real(x.revenue)} · Tributos {real(x.tax)}
          </p>
        ))}
      </details>
      <details className="space-y-2">
        <summary>Documentos e integrações</summary>
        <p>
          NF-e, NFC-e, NFS-e, PGMEI e declarações · aguardando credenciamento, testes e liberação por serviço.
        </p>
        {items
          .filter((x) => x.area === 'certificate')
          .map(({ values: v }) => (
            <p key={v[0]}>
              {v[1]} · {v[3]} · validade informada {v[2]}
            </p>
          ))}
        <button className={btn} onClick={() => navigate(6, 'codes')}>
          NCM, CFOP e ICMS
        </button>{' '}
        <button className={btn} onClick={() => navigate(4)}>
          Documentos
        </button>{' '}
        <button className={btn} onClick={() => navigate(6, 'certificate')}>
          Referências do cofre
        </button>{' '}
        <button className={btn} onClick={() => navigate(6, 'connections')}>
          Conexões
        </button>
      </details>
    </section>
  );
}
