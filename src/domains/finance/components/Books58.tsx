import { useEffect } from 'react';

import Desk108 from './Desk108';
import MonthlySources78 from './MonthlySources78';
import Mei78 from './Mei78';
import { version148 } from '@/shared/tax148';
import { factor78 } from '@/shared/mei78';
import Accounting188 from './Accounting188';
import Scenario188 from './Scenario188';
import Year188 from './Year188';
import Fiscal78 from './Fiscal78';
import { useState } from 'react';
import { authFetch } from '@/lib/authFetch';
import { HubSelect } from '@/shared/components/HubSelect';
import type { Transaction } from '@/types';
import {
  accounts,
  checks,
  emptyBook,
  folders,
  lines,
  canBeIdle148,
  review,
  statements,
  taxes,
  taxAmount,
  type Book,
  type Posting,
} from '@/shared/books58';
const day = (time: number) => new Date(time).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
const brl = (v: number) => (v / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const field = 'w-full rounded-lg border border-current/20 bg-transparent p-2 min-w-0';
const grid = 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3';
const button = 'rounded-xl bg-primary-500/15 text-primary-400 font-semibold px-4 py-2 disabled:opacity-40';
const tabs = [
  'Fechamento',
  'Lançamentos',
  'Livros e resultados',
  'Tributos',
  'Documentos',
  'Agente financeiro',
  'Inteligência fiscal',
  'MEI',
  'Prontidão e declarações',
  'Cenários',
  'Histórico anual',
];
const codes = Object.keys(accounts);
function Choice({
  names = accounts,
  label,
  value,
  options,
  set,
}: {
  label: string;
  value: string;
  names?: Record<string, string>;
  options: string[];
  set: (s: string) => void;
}) {
  return (
    <label className="block min-w-0">
      {label}
      <HubSelect aria-label={label} className={field} value={value} onChange={(e) => set(e.target.value)}>
        {options.map((o) => (
          <option key={o} value={o}>
            {names[o] ? o + ' · ' + names[o] : o || 'Escolha'}
          </option>
        ))}
      </HubSelect>
    </label>
  );
}
function cents(value: string) {
  if (!/^\d{1,9}([,.]\d{1,2})?$/.test(value)) throw Error('Informe valores sem separador de milhar.');
  return Math.round(100 * Number(value.replace(',', '.')));
}
const blank: Posting = {
  date: '',
  memo: '',
  source: '',
  brand: '',
  center: '',
  product: '',
  amount: 0,
  line: lines[0],
  debit: codes[0],
  credit: '4.1.01',
  flow: 'Operacional',
};
export default function Books58({
  transactions,
  uid,
  configure,
}: {
  transactions: Transaction[];
  uid: string;
  configure: () => void;
}) {
  const [company, setCompany] = useState(''),
    [month, setMonth] = useState(
      () =>
        new URLSearchParams(window.location.search).get('month')?.match(/^20\d\d-(0[1-9]|1[012])$/)?.[0] ||
        day(Date.now()).slice(0, 7),
    ),
    [loaded, load] = useState(false),
    [b, set] = useState<Book>(emptyBook),
    [tab, choose] = useState(tabs[0]),
    [busy, wait] = useState(false),
    [msg, tell] = useState(''),
    [reason, why] = useState(''),
    [r, edit] = useState(blank),
    [amount, price] = useState(''),
    [account, select] = useState(codes[0]),
    [tax, levy] = useState(taxes[0]),
    [folder, sort] = useState(folders[0]),
    [source, link] = useState(''),
    [file, pick] = useState<File>(),
    [filter, filterBy] = useState(''),
    [rbt, total] = useState(''),
    [payroll, salary] = useState('');
  const [draft, settings] = useState({ regime: '', checks: [] as string[] });
  const [agents, list] = useState<{ id: string; name: string }[]>([]),
    [agentId, assign] = useState('');
  const [initial, jump] = useState('audit');
  const [displayCompany, display] = useState('Hub Central');
  const [financeRevision, revision] = useState(0),
    [idle, idleText] = useState('');
  useEffect(() => {
    if (month && /^\d{4}-\d{2}$/.test(month)) void run(() => save('read'));
  }, [month]);
  const s = statements(b.entries),
    report = review(b);
  const paid = loaded
    ? transactions.filter((t) => t.status === 'PAID' && day(t.paymentDate || t.date).startsWith(month))
    : [];
  const linked = new Set(b.entries.map((e) => e.source));
  const pending = paid.filter((t) => !linked.has(t.id));
  const paidTotal = (kind: string) =>
    paid.reduce((n, t) => (t.type === kind ? n + Math.round(t.amount * 100) : n), 0);
  const names = {
    ...accounts,
    ...Object.fromEntries((b.fiscal || []).filter((i) => i.area === 'accountName').map((i) => i.values)),
  };
  const centers = new Map<string, number>();
  for (const e of b.entries) {
    const result = (Number(/^[45]/.test(e.credit)) - Number(/^[45]/.test(e.debit))) * e.amount;
    const center = e.center || 'Sem centro';
    centers.set(center, (centers.get(center) || 0) + result);
  }
  const sorted = [...b.entries].sort((a, c) => a.date.localeCompare(c.date));
  const [archiveMei, allowArchive] = useState(false);
  const dirty = b.regime !== draft.regime || JSON.stringify(b.checks) !== JSON.stringify(draft.checks);
  async function api(body: object) {
    const res = await authFetch('/api/system_handler?action=books58', {
      method: 'POST',
      body: JSON.stringify({ month, version: b.version, financeRevision, ...body }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json) throw Error(json?.error || 'Acesso indisponível. Confira a sessão.');
    return json;
  }
  async function run(fn: () => Promise<void>) {
    wait(true);
    tell('');
    try {
      await fn();
    } catch (e) {
      tell(e instanceof Error ? e.message : 'Falha ao consultar a competência.');
    } finally {
      wait(false);
    }
  }
  async function save(op: string, body: object = {}) {
    if (dirty && !['settings', 'read'].includes(op)) throw Error('Salve as conferências antes de continuar.');
    const next = await api({ op, ...body });
    if (op === 'read') {
      setCompany(next.companyKey || 'hub');
      display(next.companyNumber || 'Hub Central');
      revision(next.financeRevision);
    }
    if (next.policyConflict) choose(tabs[0]);
    allowArchive(false);
    if (op === 'read' && !next.policyConflict) {
      const dest = new URLSearchParams(window.location.search).get('fiscal') || '';
      const idx = [
        'fechamento',
        'lancamentos',
        'livros',
        'tributos',
        'documentos',
        'agente',
        'auditoria',
        'mei',
        'declaracoes',
        'cenarios',
        'ano',
      ].indexOf(dest);
      if (
        [
          'scenario',
          'product',
          'produto',
          'asset',
          'credit',
          'codes',
          'rule',
          'risk',
          'connections',
          'certificate',
          'partner',
          'transition',
          'task',
          'movement',
          'sources',
          'archive',
          'engine',
        ].includes(dest)
      ) {
        jump(dest === 'produto' ? 'product' : dest);
        choose(tabs[6]);
      } else if (idx >= 0) {
        choose(tabs[idx]);
        if (idx === 5) list(await api({ op: 'agents' }));
      } else if (next.regime === 'MEI') choose(tabs[7]);
    }
    assign(next.agentId);
    set(next);
    settings({ regime: next.targetRegime || next.regime, checks: next.checks });
    load(true);
    why('');
    tell(op === 'read' ? 'Competência carregada.' : 'Registro salvo.');
  }
  function reset() {
    idleText('');
    settings({ regime: '', checks: [] });
    jump('audit');
    list([]);
    assign('');
    allowArchive(false);
    load(false);
    set(emptyBook());
    choose(tabs[0]);
    edit(blank);
    price('');
    pick(undefined);
    link('');
    tell('');
    why('');
    filterBy('');
    total('');
    salary('');
  }
  return (
    <fieldset disabled={busy} className="space-y-5 min-w-0 text-sm">
      <header>
        <h2 className="text-xl font-bold">Hub Fiscal</h2>
        <p>Hub Central · livros por competência · valores em reais</p>
      </header>
      <div className={grid}>
        <button className={button} onClick={configure}>
          Empresa e tributação
        </button>
        <label>
          Competência
          <input
            type="month"
            className={field}
            value={month}
            onChange={(e) => {
              reset();
              setMonth(e.target.value);
            }}
          />
        </label>
        <button className={button} disabled={!month} onClick={() => run(() => save('read'))}>
          {loaded ? 'Recarregar competência' : 'Abrir competência'}
        </button>
      </div>
      <p role="status" className="break-words">
        {busy ? 'Processando…' : msg}
      </p>
      {loaded && (
        <>
          <div className="flex gap-3 items-center flex-wrap">
            <strong>{b.fiscal?.find((i) => i.area === 'profile')?.values[0] || company}</strong>
            <span>
              {b.regime} · {b.closed ? 'Fechamento preservado' : 'Regime definido pelo Financeiro'}
            </span>
          </div>
          <MonthlySources78
            paid={paid}
            key={uid + month + company}
            uid={uid}
            month={month}
            received={paidTotal('INCOME')}
            spent={paidTotal('EXPENSE')}
            pending={pending.length}
            open={() => choose(tabs[1])}
          />
          <div className={grid}>
            {[
              ['Resultado do mês', s.profit],
              ['Movimento em caixa', s.cash],
              ['Tributos estimados em aberto', report.reserve],
            ].map(([label, v]) => (
              <div key={label}>
                <p>{label}</p>
                <strong className="text-xl">{brl(Number(v))}</strong>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {tabs.map((t) => (
              <button
                key={t}
                aria-pressed={tab === t}
                className={tab === t ? button : 'p-2'}
                onClick={() => {
                  jump('audit');
                  choose(t);
                  tell('');
                  pick(undefined);
                  if (t === tabs[5]) void run(async () => list(await api({ op: 'agents' })));
                }}
              >
                {t}
              </button>
            ))}
          </div>
          <p>
            {b.closed ? 'Encerrada · livros bloqueados' : 'Em revisão'} · versão {b.version} ·{' '}
            {b.entries.length} partidas
          </p>
          {tab === tabs[9] && (
            <Scenario188
              book={b}
              month={month}
              paid={paid}
              product={new URLSearchParams(window.location.search).get('product') || undefined}
            />
          )}
          {tab === tabs[10] && <Year188 key={month} month={month} api={api} run={run} />}
          {tab === tabs[7] && (
            <Mei78
              key={company + month + b.version}
              b={b}
              company={displayCompany}
              month={month}
              run={run}
              save={save}
              api={api}
              go={(i) => (i === 6 || i === 0 ? configure() : choose(tabs[i]))}
            />
          )}
          {tab === tabs[8] && (
            <Desk108
              book={b}
              company={displayCompany}
              month={month}
              api={api}
              run={run}
              paid={paid}
              navigate={(i, area) => {
                jump(area || 'audit');
                choose(tabs[i]);
                if (i === 5) void run(async () => list(await api({ op: 'agents' })));
              }}
            />
          )}
          {tab === tabs[6] && (
            <Fiscal78 initial={initial} book={b} month={month} api={api} run={run} save={save} />
          )}
          {tab === tabs[0] && (
            <>
              <fieldset disabled={b.closed} className="space-y-3">
                {canBeIdle148(b) && !b.policyConflict && (
                  <details className="space-y-2">
                    <summary>Competência sem movimento</summary>
                    <p>
                      Confirme que não houve operações, folha ou vendas. Confira as obrigações e o DAS mesmo
                      com receita zero. O relatório mensal do MEI continua obrigatório.
                    </p>
                    {b.idleReason && <p>Justificativa registrada · {b.idleReason}</p>}
                    <input
                      aria-label="Justificativa do mês sem movimento"
                      placeholder="Justifique com pelo menos 12 caracteres"
                      className={field}
                      value={idle}
                      onChange={(e) => idleText(e.target.value)}
                      maxLength={180}
                    />
                    <button
                      className={button}
                      disabled={idle.trim().length < 12}
                      onClick={() => run(() => save('idle148', { reason: idle }))}
                    >
                      Confirmar ausência de movimento
                    </button>
                  </details>
                )}
                <progress
                  className="w-full accent-primary-500"
                  value={draft.checks.length}
                  max={checks.length}
                />
                <p>
                  {draft.checks.length} de {checks.length} conferências manuais. Novas gravações reiniciam as
                  conferências.
                </p>
                <div className={grid}>
                  {checks.map((c) => (
                    <label key={c}>
                      <input
                        type="checkbox"
                        checked={draft.checks.includes(c)}
                        onChange={(e) =>
                          settings({
                            ...draft,
                            checks: e.target.checked
                              ? [...draft.checks, c]
                              : draft.checks.filter((x) => x !== c),
                          })
                        }
                      />{' '}
                      {c}
                    </label>
                  ))}
                </div>
                {b.mei && draft.regime !== 'MEI' && (
                  <label className="block">
                    <input
                      type="checkbox"
                      checked={archiveMei}
                      onChange={(e) => allowArchive(e.target.checked)}
                    />{' '}
                    Arquivar relatório MEI desta competência e excluir seus valores do acumulado ao mudar o
                    regime.
                  </label>
                )}
                <button
                  className={button}
                  onClick={() => run(() => save('settings', { ...draft, archiveMei }))}
                >
                  Salvar conferências
                </button>
                <p>{report.blockers.join(' · ')}</p>
                <p>
                  {report.unlinked} receitas sem nota vinculada · {report.open} obrigações abertas. Verifique
                  eventuais dispensas antes de aprovar.
                </p>
                {!b.closed && (
                  <button
                    disabled={dirty || !!report.blockers.length}
                    className={button}
                    onClick={() => run(() => save('close'))}
                  >
                    Aprovar e encerrar os livros deste mês
                  </button>
                )}
              </fieldset>
              {b.closed && (
                <>
                  <input
                    className={field}
                    placeholder="Justificativa da reabertura"
                    value={reason}
                    onChange={(e) => why(e.target.value)}
                  />
                  <button
                    className={button}
                    disabled={reason.trim().length < 8}
                    onClick={() => run(() => save('reopen', { reason }))}
                  >
                    Reabrir competência
                  </button>
                </>
              )}
              <button
                className={button}
                onClick={() =>
                  run(async () => {
                    const { export58 } = await import('../services/booksExport');
                    await export58(
                      b,
                      displayCompany + '-' + month + '-v' + b.version,
                      async (id) => (await api({ op: 'file', id })).data,
                    );
                    tell('Pacote gerado. Guarde o ZIP em local seguro.');
                  })
                }
              >
                Baixar pacote contábil ZIP
              </button>
              <details>
                <summary>Histórico de alterações</summary>
                {b.history
                  .slice()
                  .reverse()
                  .map((x, i) => (
                    <p key={i}>
                      {new Date(x.at).toLocaleString('pt-BR')} ·{' '}
                      {
                        (
                          {
                            access: 'Permissão do agente',
                            das78: 'Guia DAS do MEI',
                            mei78: 'Relatório mensal do MEI',
                            fiscal78: 'Revisão fiscal',
                            post: 'Lançamento',
                            settings: 'Conferência',
                            idle148: 'Sem movimento',
                            close: 'Encerramento',
                            reopen: 'Reabertura',
                            attach: 'Anexo',
                            duty: 'Tributo',
                            settle: 'Pagamento de guia',
                          } as Record<string, string>
                        )[x.action]
                      }{' '}
                      {x.reason}
                    </p>
                  ))}
              </details>
            </>
          )}
          {tab === tabs[1] && (
            <fieldset disabled={b.closed} className="space-y-3">
              <details>
                <summary>Trazer movimentação do Financeiro · {pending.length} disponíveis</summary>
                <p>
                  Pagamentos da Hub Central. Confira a competência e a natureza antes de registrar. As
                  sugestões usam o valor do lançamento financeiro.
                </p>
                <div className="max-h-56 overflow-auto">
                  {pending.map((t) => (
                    <button
                      key={t.id}
                      className="block p-2"
                      onClick={() => {
                        edit({
                          ...blank,
                          memo: t.description,
                          source: t.id,
                          date: day(t.paymentDate || t.date),
                          product: t.offerId || '',
                          ...(t.type === 'EXPENSE' ? { debit: '5.1.09', credit: '1.1.01' } : {}),
                        });
                        price(t.amount.toFixed(2));
                      }}
                    >
                      {t.description} · {brl(t.amount * 100)}
                    </button>
                  ))}
                </div>
              </details>
              <div className={grid}>
                {(
                  [
                    ['date', 'Data'],
                    ['memo', 'Histórico'],
                    ['source', 'Referência única'],
                    ['center', 'Centro de custo'],
                    ['brand', 'Marca'],
                    ['product', 'Produto'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key}>
                    {label}
                    <input
                      className={field}
                      type={key === 'date' ? 'date' : 'text'}
                      value={r[key]}
                      onChange={(e) => edit({ ...r, [key]: e.target.value })}
                    />
                  </label>
                ))}
                <label>
                  Valor (R$)
                  <input
                    className={field}
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => price(e.target.value)}
                  />
                </label>
                {(
                  [
                    ['debit', 'Débito', codes],
                    ['credit', 'Crédito', codes],
                    ['line', 'Atividade', lines],
                    ['flow', 'Fluxo', ['Operacional', 'Investimento', 'Financiamento', 'Abertura']],
                  ] as const
                ).map(([key, label, options]) => (
                  <Choice
                    key={key}
                    label={label}
                    value={r[key]}
                    names={names}
                    options={[...options]}
                    set={(v) => edit({ ...r, [key]: v })}
                  />
                ))}
              </div>
              <button
                className={button}
                onClick={() =>
                  run(async () => {
                    await save('post', { rows: [{ ...r, amount: cents(amount) }] });
                    edit(blank);
                    price('');
                  })
                }
              >
                Registrar partida
              </button>
              <p>Para corrigir, registre uma partida inversa com referência própria.</p>
            </fieldset>
          )}
          {tab === tabs[2] && (
            <>
              <Accounting188 book={b} month={month} paid={paid} />
              <p>Movimento do mês. Inclua os saldos de abertura para interpretar o balanço.</p>
              <div className={grid}>
                {Object.entries({
                  Ativo: s.assets,
                  Passivo: s.liabilities,
                  'Patrimônio antes do resultado': s.equity,
                  'Receita líquida': s.revenue,
                  Despesas: s.expense,
                  ...s.flows,
                }).map(([k, v]) => (
                  <p key={k}>
                    {k} · {brl(v)}
                  </p>
                ))}
              </div>
              <details>
                <summary>Resultado por centro de custo</summary>
                {Array.from(centers, ([center, n]) => (
                  <p key={center}>
                    {center} · {brl(n)}
                  </p>
                ))}
              </details>
              <details>
                <summary>Balancete · débitos, créditos e saldo</summary>
                {s.trial.map((a) => (
                  <p key={a.code}>
                    {a.code} · {names[a.code] || a.name} · {brl(a.debit)} / {brl(a.credit)} / {brl(a.balance)}
                  </p>
                ))}
              </details>
              <Choice names={names} label="Razão por conta" value={account} options={codes} set={select} />
              {sorted
                .filter((x) => [x.debit, x.credit].includes(account))
                .map((x) => (
                  <p key={x.source}>
                    {x.date} · {x.memo} · {x.debit === account ? 'D' : 'C'} {brl(x.amount)}
                  </p>
                ))}
              <h3>Livro Diário</h3>
              <input
                className={field}
                placeholder="Filtrar por marca, produto ou centro"
                value={filter}
                onChange={(e) => filterBy(e.target.value)}
              />
              {sorted
                .filter((x) =>
                  [x.brand, x.product, x.center].join(' ').toLowerCase().includes(filter.toLowerCase()),
                )
                .map((x) => (
                  <p key={x.source}>
                    {x.date} · {x.memo} · {x.source} · D {x.debit} / C {x.credit} · {brl(x.amount)}
                  </p>
                ))}
            </>
          )}
          {tab === tabs[3] && (
            <>
              <p>Estimativas manuais. Confira a legislação vigente antes de emitir ou recolher.</p>
              <div className={grid}>
                <label>
                  Receita dos últimos 12 meses
                  <input className={field} value={rbt} onChange={(e) => total(e.target.value)} />
                </label>
                <label>
                  Folha elegível dos 12 meses
                  <input className={field} value={payroll} onChange={(e) => salary(e.target.value)} />
                </label>
                {version148(month) &&
                  /^\d{1,9}([,.]\d{1,2})?$/.test(rbt) &&
                  /^\d{1,9}([,.]\d{1,2})?$/.test(payroll) && (
                    <p>
                      Fator R indicativo · {factor78(cents(rbt), cents(payroll))}% · anexo{' '}
                      {factor78(cents(rbt), cents(payroll)) >= 28 ? 'III' : 'V'} somente para atividades
                      sujeitas ao fator. Use folha elegível e receita interna e externa dos 12 meses
                      anteriores. Em início de atividade, confira o item 8.2.1 do manual PGDAS-D.
                    </p>
                  )}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const fd = new FormData(form);
                  void run(async () => {
                    await save('duty', {
                      duty: {
                        name: tax,
                        ref: fd.get('ref'),
                        date: fd.get('date'),
                        base: cents(String(fd.get('base'))),
                        rate: cents(String(fd.get('rate'))),
                        paid: false,
                      },
                    });
                    form.reset();
                  });
                }}
              >
                <fieldset className={grid} disabled={b.closed}>
                  <Choice label="Tributo" value={tax} options={taxes} set={levy} />
                  {[
                    ['ref', 'Referência'],
                    ['date', 'Vencimento'],
                    ['base', 'Base (R$)'],
                    ['rate', 'Alíquota (%)'],
                  ].map(([name, label]) => (
                    <label key={name}>
                      {label}
                      <input
                        required
                        className={field}
                        type={name === 'date' ? 'date' : 'text'}
                        name={name}
                      />
                    </label>
                  ))}
                  <button className={button}>Registrar obrigação</button>
                </fieldset>
              </form>
              {b.duties
                .slice()
                .sort((a, c) => a.date.localeCompare(c.date))
                .map((d) => (
                  <p key={d.ref}>
                    {d.date} · {d.name} · {d.ref} · {brl(taxAmount(d))} ·{' '}
                    {d.paid ? 'Pago' : d.date < day(Date.now()) ? 'Em atraso' : 'Aberto'}{' '}
                    <button
                      className={button}
                      disabled={b.closed}
                      onClick={() => run(() => save('settle', { ref: d.ref }))}
                    >
                      {d.paid ? 'Desfazer baixa' : 'Marcar como pago'}
                    </button>
                  </p>
                ))}
            </>
          )}
          {tab === tabs[4] && (
            <>
              <fieldset className={grid} disabled={b.closed}>
                <Choice label="Pasta" value={folder} options={folders} set={sort} />
                <label>
                  Referência da partida ou guia
                  <input className={field} value={source} onChange={(e) => link(e.target.value)} />
                </label>
                <label>
                  Arquivo até 600 KB
                  <input
                    key={b.files.length}
                    type="file"
                    accept=".pdf,.xml,.png,.jpg,.jpeg,.ofx,.csv"
                    className={field}
                    onChange={(e) => pick(e.target.files?.[0])}
                  />
                </label>
                <button
                  className={button}
                  disabled={!file || !source}
                  onClick={() =>
                    run(async () => {
                      if (!file || file.size > 600000) throw Error('Selecione um arquivo de até 600 KB.');
                      const data = await new Promise<string>((ok, fail) => {
                        const reader = new FileReader();
                        reader.onload = () => ok(String(reader.result).split(',')[1]);
                        reader.onerror = fail;
                        reader.readAsDataURL(file);
                      });
                      await save('attach', { data, name: file.name, folder, ref: source });
                      pick(undefined);
                      link('');
                    })
                  }
                >
                  Anexar documento
                </button>
              </fieldset>
              {b.files.map((f) => (
                <p key={f.id}>
                  {f.folder} · {f.name} · {f.ref}
                  {f.invoice && (
                    <span className="block break-all">
                      {f.invoice.outgoing ? 'Saída' : 'Entrada'} · {f.invoice.issued} · {brl(f.invoice.cents)}{' '}
                      · {f.invoice.key} · assinatura e autorização não verificadas
                      <button
                        className={button}
                        onClick={() =>
                          run(async () => {
                            const result = await api({ op: 'xsd148', id: f.id });
                            tell(
                              f.name +
                                ' · ' +
                                result.version +
                                ' · ' +
                                (result.valid
                                  ? 'Estrutura do elemento NFe válida'
                                  : result.count +
                                    ' inconsistências. Linhas do elemento NFe · ' +
                                    result.lines.join(', ')),
                            );
                          })
                        }
                      >
                        Validar estrutura XML · NF-e 4.00
                      </button>
                    </span>
                  )}
                </p>
              ))}
            </>
          )}
          {tab === tabs[5] && (
            <>
              <p>
                A conferência local usa regras, sem IA. O agente externo ainda está desconectado. O resumo
                autorizado não contém documentos, nomes ou dados bancários.
              </p>
              <p>
                Em Integrações e agentes, habilite a ferramenta “Consultar resumo contábil autorizado” para o
                agente desejado. Chave da competência · {company}_{month}
              </p>
              <HubSelect
                className={field}
                aria-label="Agente autorizado"
                value={agentId}
                onChange={(e) => assign(e.target.value)}
              >
                <option value="">Sem acesso</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} · {a.id}
                  </option>
                ))}
              </HubSelect>
              <button
                className={button}
                disabled={agentId === b.agentId}
                onClick={() => run(() => save('access', { agentId }))}
              >
                Salvar permissão
              </button>
              {b.agentId && (
                <button className={button} onClick={() => run(() => save('access', { agentId: '' }))}>
                  Revogar acesso de {b.agentId}
                </button>
              )}
              <p>
                {report.unlinked} receitas sem nota vinculada · {report.open} obrigações abertas ·{' '}
                {brl(report.reserve)} de reserva estimada.
              </p>
              {report.blockers.map((x) => (
                <p key={x}>• {x}</p>
              ))}
            </>
          )}
        </>
      )}
    </fieldset>
  );
}
