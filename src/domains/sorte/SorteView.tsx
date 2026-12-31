import { useEffect, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Clover, Layers, RefreshCw, SearchCheck } from 'lucide-react';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { cents, money, parseReport, portal, type Report } from './model';

const control =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--hub-control-bg)] px-4 text-sm font-semibold hover:underline';
const field =
  'block min-h-11 w-full rounded-xl border border-[var(--hub-panel-line)] bg-[var(--hub-control-bg)] px-3 text-base';
const external = { target: '_blank', rel: 'noopener noreferrer', referrerPolicy: 'no-referrer' } as const;

export default function SorteView() {
  const { isOwner, uid, orgId } = useOrgQueryScope();
  if (!isOwner || !uid || !orgId) return <Navigate to="/" replace />;
  return <Dashboard key={uid + orgId} account={orgId + ':' + uid} />;
}

function Dashboard({ account }: { account: string }) {
  const privateMode = useHubPrivacy();
  const [attempt, retry] = useState(0);
  const [report, setReport] = useState<Report>();
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading');
  const [month, setMonth] = useState(() =>
    new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date()).slice(0, 7),
  );
  useEffect(() => {
    const abort = new AbortController();
    let active = true;
    const timeout = setTimeout(() => abort.abort(), 12000);
    setStatus('loading');
    fetch(portal + '/api/resumo', {
      signal: abort.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
    })
      .then(async (r) => {
        if (!r.ok) throw Error();
        return parseReport(await r.json());
      })
      .then((data) => {
        if (active) {
          setReport(data);
          setStatus('ready');
        }
      })
      .catch(() => {
        if (active) setStatus('error');
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      abort.abort();
    };
  }, [attempt]);
  const total = report?.games.reduce((n, g) => n + g.total, 0);
  const gaps = report?.games.reduce((n, g) => n + g.gaps, 0);
  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 p-4 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-text-muted">
            Hub Central · Portais
          </p>
          <h1 className="text-3xl font-bold tracking-tight">Hub Sorte</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={control} disabled={status === 'loading'} onClick={() => retry((x) => x + 1)}>
            <RefreshCw size={16} className={status === 'loading' ? 'motion-safe:animate-spin' : ''} />
            Atualizar
          </button>
          <a className={control} href={portal} {...external}>
            Abrir portal <ArrowUpRight size={16} />
          </a>
        </div>
      </div>
      {status === 'error' && (
        <p role="alert">
          Não foi possível consultar o portal.{' '}
          {report ? 'Mantivemos o último resumo recebido.' : 'Tente atualizar em instantes.'}
        </p>
      )}
      {!report && status === 'loading' && <p role="status">Consultando concursos…</p>}
      {report && (
        <>
          <div className="hub-metric-grid grid sm:grid-cols-3">
            {(
              [
                [Clover, 'Modalidades', report.games.length, 'No resumo público'],
                [Layers, 'Concursos', total, 'Registros no acervo'],
                [SearchCheck, 'Lacunas', gaps, 'Concursos ausentes na sequência'],
              ] as const
            ).map(([Icon, text, value, note]) => (
              <article
                className="hub-metric-tile"
                key={text}
                data-hub-metric-tone={Icon === SearchCheck && gaps ? 'warning' : 'default'}
              >
                <Icon size={18} data-hub-metric-icon />
                <span data-hub-metric-label>{text}</span>
                <strong data-hub-metric-value className="tabular-nums">
                  {value?.toLocaleString('pt-BR')}
                </strong>
                <small data-hub-metric-note>{note}</small>
              </article>
            ))}
          </div>
          <section className="hub-panel p-5">
            <h2 className="text-xl font-bold">Acervo por modalidade</h2>
            <p className="mb-4 text-sm text-text-muted">
              {report.source} ·{' '}
              {new Date(report.updatedAt).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}{' '}
              (Brasília)
            </p>
            {!report.games.length && <p>Nenhuma modalidade disponível.</p>}
            {report.games.map((g) => (
              <div
                key={g.id}
                className="grid items-center gap-3 border-t border-[var(--hub-panel-line)] py-4 text-sm sm:grid-cols-2 lg:grid-cols-4"
              >
                <div>
                  <a href={portal + '/' + g.id} {...external} className="font-bold hover:underline">
                    {g.label} ↗
                  </a>
                  <p>
                    {g.number} · {g.date.split('-').reverse().join('/')}
                  </p>
                </div>
                <div>
                  <b>{g.total.toLocaleString('pt-BR')} concursos</b>
                  <p className={g.gaps ? 'text-amber-500' : 'text-text-muted'}>
                    {g.gaps ? g.gaps + ' ausentes' : 'Sem lacunas'}
                  </p>
                </div>
                <div>
                  <p className="text-text-muted">Estimativa do próximo prêmio</p>
                  <b className="tabular-nums">{money(g.estimate)}</b>
                </div>
                <div className="flex gap-4 lg:justify-end">
                  <a href={portal + '/' + g.id + '/historico'} {...external} className="hover:underline">
                    Histórico ↗
                  </a>
                  <a href={portal + '/widget/' + g.id} {...external} className="hover:underline">
                    Widget ↗
                  </a>
                </div>
              </div>
            ))}
          </section>
        </>
      )}
      <section className="hub-panel space-y-4 p-5">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <CalendarDays size={18} />
          Finanças do portal
        </h2>
        {privateMode ? (
          <p>Valores ocultos pelo modo de privacidade.</p>
        ) : (
          <>
            <p className="text-sm text-text-muted">
              Informe apenas receitas e despesas próprias. Os totais mensais ficam neste navegador, sem
              sincronização ou criptografia. Use em aparelho pessoal.
            </p>
            <label className="block max-w-52 text-sm">
              Mês
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className={field}
              />
            </label>
            {/^[0-9]{4}-(0[1-9]|1[0-2])$/.test(month) && (
              <Balance key={month} storageKey={'hub-sorte:v1:' + account + ':' + month} />
            )}
          </>
        )}
      </section>
    </div>
  );
}

function Balance({ storageKey }: { storageKey: string }) {
  const [message, notify] = useState('');
  const [initial] = useState(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return ['', ''];
      const values: unknown = JSON.parse(raw);
      if (
        Array.isArray(values) &&
        values.length === 2 &&
        values.every((v) => Number.isSafeInteger(v) && v >= 0)
      )
        return values.map((v) => (v / 100).toFixed(2).replace('.', ','));
    } catch {
      /* Storage unavailable. */
    }
    return null;
  });
  const [income, setIncome] = useState(initial?.[0] ?? '');
  const [expense, setExpense] = useState(initial?.[1] ?? '');
  const a = cents(income),
    b = cents(expense);
  if (!initial) return <p role="alert">Não foi possível ler os dados locais deste mês.</p>;
  function save(e: FormEvent) {
    e.preventDefault();
    if (a === null || b === null)
      return notify(
        'Preencha os dois valores sem separador de milhar. Use zero quando não houver movimento.',
      );
    try {
      localStorage.setItem(storageKey, JSON.stringify([a, b]));
      notify('Totais salvos neste aparelho.');
    } catch {
      notify('Não foi possível salvar neste aparelho.');
    }
  }
  return (
    <form onSubmit={save} className="space-y-3">
      <div className="grid items-end gap-3 text-sm sm:grid-cols-3">
        <label>
          Receitas (R$)
          <input
            className={field}
            inputMode="decimal"
            value={income}
            onChange={(e) => {
              setIncome(e.target.value);
              notify('');
            }}
          />
        </label>
        <label>
          Despesas (R$)
          <input
            className={field}
            inputMode="decimal"
            value={expense}
            onChange={(e) => {
              setExpense(e.target.value);
              notify('');
            }}
          />
        </label>
        <button className={control}>Salvar totais do mês</button>
      </div>
      <div className="flex flex-wrap justify-between gap-3">
        <p>
          Saldo mensal · <b className="tabular-nums">{a === null || b === null ? '—' : money(a - b)}</b>
        </p>
        <p role="status">{message}</p>
      </div>
    </form>
  );
}
