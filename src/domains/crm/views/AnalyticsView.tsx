import { metricMotion } from '@shared/motion/hubMotion';
import {useProductContext} from '@/shared/context26';
import { useState, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Activity, Coins, Users, ChartSpline, Calendar, Maximize2, Info } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { usePermissions } from '@auth';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { useClients } from '@/hooks/queries/useClients';
import { useTransactions } from '@/hooks/queries/useFinance';
import { useOffers } from '@/hooks/queries/useCRMQueries';
import { timestampToMillis } from '@shared/timestamps';
import { ReportTable } from '@/shared/experience/ReportTable';
import { Drawer } from '@/shared/experience/Drawer';
import { HubSelect } from '@/shared/components/HubSelect';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { monthly, periodResult, receipts } from '@/shared/subscriptionResults';
import '@/shared/experience/experience.css';
import type { Client } from '@/types';

const tabs = [
  ['overview', 'Visão geral', Activity],
  ['income', 'Receita', Coins],
  ['clients', 'Clientes', Users],
  ['retention', 'Retenção', ChartSpline],
  ['forecast', 'Projeções', Calendar],
] as const;
const brl = (n: number | null) =>
  n === null ? '—' : n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const pct = (n: number | null) =>
  n === null ? '—' : n.toLocaleString('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
const day = 86400000;
const key = (c: Client) => c.offerId || c.plan || 'Sem produto';
function group(clients: Client[], label: (c: Client) => string) {
  const groups = new Map<string, Client[]>();
  for (const c of clients) {
    const name = label(c);
    const items = groups.get(name) || [];
    items.push(c);
    groups.set(name, items);
  }
  return [...groups].sort(([a], [b]) => b.localeCompare(a));
}
function revenue(clients: Client[]) {
  const active = clients.filter((c) => c.status === 'Ativo');
  return active.some((c) => monthly(c) === null) ? null : active.reduce((n, c) => n + (monthly(c) ?? 0), 0);
}
type Metric = [string, string | number, string, string];
function Chart({
  title,
  data,
  currency = false,
}: {
  title: string;
  data: { name: string; value: number | null }[];
  currency?: boolean;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  function graph(height: number | string) {
    return (
      <ResponsiveContainer width="100%" height={height as number} minWidth={0}>
        <BarChart data={data}>
          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
          <YAxis
            width={45}
            allowDecimals={currency}
            tickFormatter={(n) => Number(n).toLocaleString('pt-BR', { notation: 'compact' })}
          />
          <Tooltip
            cursor={{ fill: 'currentColor', opacity: 0.06 }}
            contentStyle={{ background: 'var(--bg-card)', backdropFilter: 'blur(24px)', borderRadius: 12 }}
            formatter={(v) => [currency ? brl(Number(v)) : String(v), title]}
          />
          <Bar dataKey="value" fill="currentColor" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    );
  }
  return (
    <section className="hub-panel p-4 text-primary-400">
      <header className="flex items-center justify-between gap-3 pb-4">
        <h2 className="font-semibold text-text-main">{title}</h2>
        <button aria-label="Ampliar gráfico" onClick={() => modal.current?.showModal()}>
          <Maximize2 size={18} />
        </button>
      </header>
      {graph(204)}
      <dialog
        className="m-auto h-dvh w-screen max-h-none max-w-none p-6 bg-transparent backdrop-blur-3xl text-primary-400"
        ref={modal}
      >
        <header className="flex justify-between gap-2 mb-3">
          <h2>{title}</h2>
          <button onClick={() => modal.current?.close()}>Fechar gráfico ×</button>
        </header>
        <div className="h-[78dvh]">{graph('100%')}</div>
      </dialog>
    </section>
  );
}
export default function AnalyticsView() {
  const [params, change] = useSearchParams();
  const tab = tabs.find((t) => t[0] === params.get('view'))?.[0] || 'overview';
  const { isOwner } = useOrgQueryScope();
  const { hasPermission } = usePermissions();
  const { data: people = [], isPending, error, dataUpdatedAt } = useClients();
  const { data: offers = [] } = useOffers();
  const { data: ledger } = useTransactions();
  const [days, setDays] = useState(30),
    [legacy, selectLegacy] = useState(''),
    [niche, select] = useState(''),
    [channel, set] = useState('');
  const [detail, explain] = useState<Metric>();
  const hidden = useHubPrivacy();
  const now = Date.now(),
    end = now + 1,
    start = end - days * day,
    prev = start - days * day;
  const {productId,setProductId,brandId,brandProductIds}=useProductContext();
  const product = productId||legacy;
  function choose(id:string){
    const known=offers.some(o=>o.id===id);
    setProductId(known?id:'');selectLegacy(known?'':id);
  }
  const clients = people.filter(
    (c) =>
      (!brandId||brandProductIds.includes(c.offerId||'')) && (!product || key(c) === product) &&
      (!niche || c.niche === niche) &&
      (!channel || c.leadSource === channel),
  );
  const single = new Set(offers.filter((o) => o.type === 'SINGLE').map((o) => o.id));
  const recurring = (c: Client) => !c.isCombo && !c.isCourtesy && !(c.offerId && single.has(c.offerId));
  const subscriptions = clients.filter(recurring);
  const active = subscriptions.filter((c) => c.status === 'Ativo'),
    late = clients.filter((c) => c.paymentStatus === 'OVERDUE');
  const mrr = revenue(active);
  const current = periodResult(subscriptions, start, end),
    before = periodResult(subscriptions, prev, start);
  const paid = ledger && receipts(clients, ledger, start, end),
    past = ledger && receipts(clients, ledger, prev, start),
    lifetime = ledger && receipts(clients, ledger, 1, end);
  const period = 'Últimos ' + days + ' dias';
  const origin = (c: Client) => c.leadSource || 'Sem origem';
  const recent = clients.filter(
    (c) => timestampToMillis(c.createdAt) >= start && timestampToMillis(c.createdAt) < end,
  );
  const brDate = Math.floor((now - 10800000) / day) * day;
  const forecast = [7, 15, 30].map((d) => {
    const due = active.filter((c) => {
      const date = Date.parse(c.nextDueDate || '');
      return date >= brDate && date < brDate + d * day;
    });
    return {
      name: d + ' dias',
      value: due.some((c) => monthly(c) === null)
        ? null
        : due.reduce((n, c) => n + (monthly(c) ?? 0) * (c.billingCycle === 'YEARLY' ? 12 : 1), 0),
      count: due.length,
    };
  });
  const prevLabel = (s: string | number) => 'Anterior · ' + s;
  const metrics: Metric[] = [
    [
      'MRR atual',
      brl(mrr),
      active.length + ' ativos',
      'Receita mensal recorrente dos ativos, sem cortesias, combos e ofertas identificadas como pagamento único. Anual equivale a nove mensalidades divididas por doze, sem implantação. Sem preço explícito o total fica indisponível.',
    ],
    [
      'Recebido',
      brl(paid?.total ?? null),
      prevLabel(brl(past?.total ?? null)),
      'Receitas brutas pagas vinculadas aos clientes filtrados. Usa a data de pagamento ou lançamento. Requer acesso ao financeiro.',
    ],
    [
      'Novos cadastros',
      recent.length,
      prevLabel(
        clients.filter((c) => timestampToMillis(c.createdAt) >= prev && timestampToMillis(c.createdAt) < start)
          .length,
      ),
      'Cadastros pela data de criação, incluindo clientes ainda em implantação.',
    ],
    [
      'Churn',
      pct(current.churn),
      prevLabel(pct(before.churn)),
      'Clientes ativos no início que cancelaram no período, divididos pela base ativa inicial. Sem base ou com histórico incompleto, o índice fica indisponível.',
    ],
  ];
  const pages: Record<typeof tab, Metric[]> = {
    overview: metrics,
    income: [
      metrics[0],
      [
        'ARR atual',
        brl(mrr === null ? null : mrr * 12),
        'Recorrência anual',
        'MRR multiplicado por 12. Não representa caixa recebido.',
      ],
      [
        'Variação de MRR',
        brl(current.delta),
        prevLabel(brl(before.delta)),
        'Diferença entre os valores mensais ativos antes e depois de cada mudança registrada, incluindo cancelamentos e alterações de preço.',
      ],
      metrics[1],
      [
        'Ticket pago',
        brl(paid?.count ? paid.total / paid.count : null),
        'Por lançamento',
        'Recebimentos brutos vinculados a clientes divididos pelo número de lançamentos pagos no período.',
      ],
    ],
    clients: [
      metrics[2],
      ['Clientes', clients.length, 'Base atual', 'Todos os cadastros no recorte, incluindo cancelados.'],
      [
        'Atrasados',
        late.length,
        'Posição atual',
        'Clientes com cobrança vencida confirmada pelo meio de pagamento.',
      ],
    ],
    retention: [
      metrics[3],
      [
        'Cancelamentos',
        current.incomplete ? '—' : current.cancellations,
        'No período',
        'Mudanças para Cancelado registradas no intervalo. Não inclui clientes já cancelados na abertura.',
      ],
      [
        'Recebimentos repetidos',
        paid?.repeated ?? '—',
        'Clientes no período',
        'Clientes com dois ou mais recebimentos. Parcelas e renovações também contam, sem inferir novas compras.',
      ],
      [
        'LTV observado',
        brl(lifetime?.buyers ? lifetime.total / lifetime.buyers : null),
        'Histórico pago',
        'Receita bruta por cliente pagante em todo o histórico disponível. Não estima a duração futura do contrato.',
      ],
    ],
    forecast: forecast.map((f) => [
      f.name,
      brl(f.value),
      f.count + ' vencimentos',
      'Soma das próximas cobranças de contratos ativos com data informada a partir de hoje. Valores acumulados sem implantação, não são recebimentos confirmados.',
    ]),
  };
  function filter(label: string, value: string, edit: (s: string) => void, options: (string | undefined)[]) {
    return (
      <label className="text-xs min-w-0">
        {label}
        <HubSelect
          className="w-full mt-1 rounded-xl p-2 border border-current/15"
          value={value}
          onChange={(e) => edit(e.target.value)}
        >
          <option value="">Todos</option>
          {[...new Set(options)].filter(Boolean).map((o) => (
            <option key={o} value={o}>
              {label === 'Produto' ? offers.find((a) => a.id === o)?.name || o : o}
            </option>
          ))}
        </HubSelect>
      </label>
    );
  }
  const chart = Array.from({ length: 6 }, (_, i) => {
    const a = Math.floor(start + (i * days * day) / 6),
      b = Math.floor(start + ((i + 1) * days * day) / 6);
    return {
      name: new Date(a).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      value:
        tab === 'income'
          ? ledger
            ? receipts(clients, ledger, a, b).total
            : null
          : recent.filter((c) => timestampToMillis(c.createdAt) >= a && timestampToMillis(c.createdAt) < b)
              .length,
    };
  });
  return (
    <div className="max-w-6xl mx-auto w-full min-w-0 p-3 sm:p-6 space-y-4">
      <header className="flex flex-wrap justify-between items-center gap-3">
        <div>
          {isOwner && (
            <Link to="/business" className="text-xs text-primary-400">
              ← Negócios
            </Link>
          )}
          <h1 className="text-2xl font-bold">Resultados</h1>
        </div>
        <p className="text-xs text-text-muted">
          {hasPermission('MANAGE_CLIENTS') ? 'Empresa' : 'Meus clientes'} ·{' '}
          {dataUpdatedAt ? 'Consulta às ' + new Date(dataUpdatedAt).toLocaleTimeString('pt-BR') : 'Consultando'}
        </p>
      </header>
      <nav aria-label="Resultados" className="flex flex-wrap gap-1">
        {tabs.map(([id, label, Icon]) => (
          <button
            key={id}
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => {
              const next = new URLSearchParams(params);
              next.set('view', id);
              change(next);
            }}
            className={
              'inline-flex gap-2 p-2 rounded-xl text-sm items-center ' +
              (id === tab ? 'bg-primary-500/15 text-primary-400' : 'text-text-muted')
            }
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </nav>
      <div className="flex gap-3 flex-wrap items-center">
        {tab !== 'forecast' && (
          <HubSelect
            aria-label="Período"
            value={days}
            className="p-2 border border-current/15 rounded-xl text-sm"
            onChange={(e) => setDays(+e.target.value)}
          >
            {[7, 30, 90, 365].map((d) => (
              <option key={d} value={d}>
                Últimos {d} dias
              </option>
            ))}
          </HubSelect>
        )}
        {!hidden && (
          <details className="grow text-sm">
            <summary className="cursor-pointer">
              Filtros · {[product, niche, channel].filter(Boolean).length}
            </summary>
            <div className="grid gap-3 mt-2 sm:grid-cols-3">
              {filter('Produto', product, choose, [...people.map(key),productId])}
              {filter(
                'Nicho',
                niche,
                select,
                people.map((c) => c.niche),
              )}
              {filter(
                'Origem',
                channel,
                set,
                people.map((c) => c.leadSource),
              )}
            </div>
          </details>
        )}
        {(product || niche || channel) && (
          <button
            className="text-xs text-primary-400"
            onClick={() => {
              set('');
              choose('');
              select('');
            }}
          >
            Limpar filtros
          </button>
        )}
      </div>
      {hidden ? (
        <p>Resultados ocultos pelo modo privacidade.</p>
      ) : error ? (
        <p role="alert">Não foi possível consultar clientes.</p>
      ) : isPending ? (
        <p role="status">Carregando clientes…</p>
      ) : !clients.length ? (
        <section className="hub-panel p-5">
          {people.length
            ? 'Sem correspondências. Limpe os filtros para ver toda a base.'
            : 'Acompanhe os resultados quando houver clientes cadastrados.'}
        </section>
      ) : (
        <>
          <div ref={metricMotion} className="hub-metric-grid grid grid-cols-2 lg:grid-cols-4">
            {pages[tab].map((m) => (
              <button key={m[0]} onClick={() => explain(m)} className="hub-metric-tile text-left min-w-0">
                <Info size={15} data-hub-metric-icon="true" />
                <span data-hub-metric-label="true">{m[0]}</span>
                <strong data-hub-metric-value="true" className="break-words">
                  {m[1]}
                </strong>
                <small data-hub-metric-note="true">{m[2]}</small>
              </button>
            ))}
          </div>
          {current.incomplete > 0 && tab !== 'forecast' && (
            <p className="text-xs text-text-muted">
              Histórico de assinatura incompleto em {current.incomplete} cadastro(s). Indicadores sem base
              suficiente aparecem como —.
            </p>
          )}
          {tab === 'forecast' ? (
            <>
              <p className="text-sm">
                Previsão contratual ·{' '}
                {active.filter((c) => !Number.isFinite(Date.parse(c.nextDueDate || ''))).length} ativos sem
                vencimento informado.
              </p>
              <Chart title="Próximos vencimentos acumulados" data={forecast} currency />
            </>
          ) : tab === 'retention' ? (
            <ReportTable
              name="Coortes por mês de cadastro"
              columns={['Entrada', 'Cadastros', 'Ativos hoje', '% ativos hoje', 'MRR atual']}
              rows={group(clients, (c) =>
                timestampToMillis(c.createdAt)
                  ? new Date(timestampToMillis(c.createdAt) - 10800000).toISOString().slice(0, 7)
                  : 'Sem data',
              ).map(([name, list]) => {
                const retained = list.filter((c) => c.status === 'Ativo').length;
                return [
                  name,
                  list.length,
                  retained,
                  pct(retained / list.length),
                  brl(revenue(list.filter(recurring))),
                ];
              })}
            />
          ) : tab === 'clients' ? (
            <>
              {[
                ['Origem', origin],
                ['Plano', (c: Client) => c.plan],
                ['Situação', (c: Client) => c.status],
                ['Pagamento', (c: Client) => c.billingType],
              ].map(([title, fn]) => (
                <ReportTable
                  key={String(title)}
                  name={String(title) + ' · ' + period}
                  columns={[String(title), 'Novos', 'Base atual', 'MRR atual']}
                  rows={group(clients, (c) => (fn as (c: Client) => string)(c) || 'Sem registro').map(
                    ([name, list]) => [
                      name,
                      list.filter(
                        (c) => timestampToMillis(c.createdAt) >= start && timestampToMillis(c.createdAt) < end,
                      ).length,
                      list.length,
                      brl(revenue(list.filter(recurring))),
                    ],
                  )}
                />
              ))}
            </>
          ) : tab === 'income' && !ledger ? (
            <p>Recebimentos exigem acesso e dados do financeiro.</p>
          ) : (
            <Chart
              title={(tab === 'income' ? 'Recebido' : 'Cadastros') + ' · ' + period + ' por intervalo'}
              data={chart}
              currency={tab === 'income'}
            />
          )}
          {detail && (
            <Drawer title={detail[0]} onClose={() => explain(undefined)}>
              <p>{detail[3]}</p>
            </Drawer>
          )}
        </>
      )}
    </div>
  );
}
