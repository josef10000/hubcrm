import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { growthRequest } from '@/shared/growth/growthApi';
import type { Offer } from '../../../../shared/types';
import { brl, percentage } from '../laboratory';
import { dependenciesFor, type DependencySite, type DependencyAsset } from '../dependencyModel';
import { portfolio, type Deal } from './portfolio';

const day = 86400000;
const date = (t: number) => new Date(t - 10800000).toISOString().slice(0, 10);
const cash = (v: number) => brl(v / 100);
type Report = {
  sales: Deal[];
  partial: boolean;
  invalid: number;
  cohorts?: {
    orders: number;
    identified: number;
    months: { month: string; people: number; repeat: number; cents: number }[];
  };
};
export default function Strategy({
  orgId,
  uid,
  mode,
  offers,
}: {
  orgId: string;
  uid: string;
  mode: string;
  offers: Offer[];
}) {
  const [days, period] = useState(30);
  const [search, find] = useState('');
  const [limit, show] = useState(40);
  const [channelLimit, moreChannels] = useState(8);
  const [cost, invest] = useState('');
  const [clients, count] = useState('');
  const now = Date.now(),
    from = date(now - 2 * days * day),
    to = date(now - day),
    start = date(now - days * day),
    cut = Date.parse(start + 'T00:00:00-03:00');
  const report = useQuery({
    queryKey: ['strategy', orgId, uid, from, to],
    queryFn: ({ signal }) => growthRequest<Report>(orgId, 'business', undefined, { from, to }, signal),
    staleTime: 90000,
    retry: 1,
  });
  const assets = useQuery({
    queryKey: ['dependency-assets', orgId],
    queryFn: ({ signal }) =>
      growthRequest<{ assets: (DependencyAsset & { renewalAt?: number })[]; partial: boolean }>(
        orgId,
        'assets-list',
        undefined,
        {},
        signal,
      ),
    enabled: mode !== 'portfolio',
    staleTime: 60000,
  });
  const dist = useQuery({
    queryKey: ['dependency-sites', orgId],
    queryFn: ({ signal }) =>
      growthRequest<{ sites: DependencySite[]; partial: boolean }>(
        orgId,
        'distribution-list',
        undefined,
        {},
        signal,
      ),
    enabled: mode !== 'portfolio',
    staleTime: 60000,
  });
  const rows = useMemo(() => portfolio(offers, report.data?.sales || [], cut), [offers, report.data, cut]);
  const sites = dist.data?.sites || [],
    items = assets.data?.assets || [];
  const current = report.data?.sales.filter((s) => s.at >= cut) || [];
  const channels = new Map<string, number>();
  let total = 0;
  for (const s of current) {
    channels.set(s.channel, (channels.get(s.channel) || 0) + s.cents);
    total += s.cents;
  }
  const physical = current.filter((s) => s.origin === 'Físico');
  const costed = physical.filter((s) => Number.isSafeInteger(s.contribution));
  const margin = costed.reduce((sum, s) => sum + (s.contribution ?? 0), 0);
  const ranking = [...channels].sort((a, b) => b[1] - a[1]);
  const risks: { level: number; title: string; tab: string }[] = [];
  function risk(level: number, title: string, tab: string) {
    risks.push({ level, title, tab });
  }
  if (costed.length && margin < 0)
    risk(1, 'Contribuição negativa nos pedidos físicos com custos · ' + cash(margin), 'vendas');
  if (physical.length > costed.length)
    risk(2, physical.length - costed.length + ' pedidos físicos sem margem apurada', 'saude');
  for (const a of items)
    if (!a.archived && a.active !== false && a.renewalAt && a.renewalAt <= now + 30 * day)
      risk(a.renewalAt < now ? 1 : 2, a.name + ' · renovação em ' + date(a.renewalAt), 'ativos');
  for (const site of sites)
    if (!site.archived && site.trackingEnabled === false)
      risk(2, site.name + ' · rastreamento desligado', 'distribuicao');
  if (total && ranking[0][1] / total >= 0.65)
    risk(2, ranking[0][0] + ' concentra ' + percentage(ranking[0][1] / total) + ' da receita', 'vendas');
  if (channels.get('Sem origem')) risk(1, cash(channels.get('Sem origem')!) + ' sem atribuição', 'saude');
  const refunds = current.filter((s) => ['refunded', 'chargeback', 'returned'].includes(s.status));
  if (refunds.length) risk(2, refunds.length + ' pedidos com estorno ou devolução', 'saude');
  for (const r of rows)
    if (r.prior && r.current <= r.prior * 0.8)
      risk(
        1,
        r.name + ' · queda de ' + percentage(1 - r.current / r.prior) + ' sobre ' + cash(r.prior),
        'portfolio',
      );
  const co = report.data?.cohorts;
  const matches = rows.filter((r) => (r.name + ' ' + r.niche).toLowerCase().includes(search.toLowerCase()));
  const groups = new Map<string, typeof rows>();
  for (const row of matches) {
    const key = mode === 'arvore' ? row.niche : row.quadrant;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(row);
  }
  return (
    <section className="space-y-5 text-sm">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">
          {mode === 'arvore' ? 'Árvore de negócios' : mode === 'riscos' ? 'Central de riscos' : 'Portfólio'}
        </h2>
        <div className="flex gap-2">
          {[7, 15, 30, 45].map((n) => (
            <button
              key={n}
              className="rounded-lg px-3 py-2 aria-pressed:bg-primary-500/15 aria-pressed:text-primary-400"
              aria-pressed={days === n}
              onClick={() => period(n)}
            >
              {n} dias
            </button>
          ))}
        </div>
      </header>
      <p className="text-text-muted">
        {start} a {to} · Brasília · comparação com os {days} dias anteriores. Pedidos físicos agrupados por
        canal para preservar o valor da cesta. Afiliados entram pela comissão.
      </p>
      {report.isPending ? (
        <p role="status">Lendo vendas…</p>
      ) : report.isError ? (
        <button onClick={() => void report.refetch()}>Vendas indisponíveis. Tentar novamente</button>
      ) : (
        <>
          {(report.data.partial || !!report.data.invalid) && (
            <p role="alert">
              Amostra incompleta ou com registros inválidos. As comparações podem estar distorcidas.
            </p>
          )}
          {mode !== 'portfolio' && (!assets.data || !dist.data || assets.data.partial || dist.data.partial) && (
            <p>Relações incompletas · confira ativos e canais.</p>
          )}
          <div className="hub-panel p-5">
            <p>Receita e comissões no período</p>
            <strong className="text-3xl">{cash(total)}</strong>
            {!!physical.length && (
              <p className="my-2">
                Contribuição física estimada · {costed.length ? cash(margin) : '—'} · {costed.length} de{' '}
                {physical.length} pedidos com custos
              </p>
            )}
            {ranking.slice(0, channelLimit).map(([channel, v]) => (
              <div key={channel} className="mt-3 grid grid-cols-[1fr_2fr_auto] items-center gap-4">
                <span className="break-all">{channel}</span>
                <div
                  className="h-1 rounded bg-primary-400"
                  style={{ width: (total ? (v / total) * 100 : 0) + '%' }}
                />
                {cash(v)}
              </div>
            ))}
            {ranking.length > channelLimit && (
              <button className="mt-3 text-primary-400" onClick={() => moreChannels((v) => v + 20)}>
                Mais canais →
              </button>
            )}
          </div>
          {mode === 'riscos' ? (
            <div className="divide-y divide-current/10">
              {!risks.length && <p>Sem alertas nos dados disponíveis.</p>}
              {risks
                .sort((a, b) => a.level - b.level)
                .map((r, i) => (
                  <Link to={'/business?tab=' + r.tab} className="flex gap-4 py-4" key={i}>
                    <span className={r.level === 1 ? 'text-rose-400' : 'text-amber-400'}>
                      {r.level === 1 ? 'Prioridade' : 'Atenção'}
                    </span>
                    {r.title} →
                  </Link>
                ))}
            </div>
          ) : (
            <>
              <input
                aria-label="Pesquisar produto ou nicho"
                placeholder="Produto ou nicho"
                className="w-full rounded-xl p-3"
                value={search}
                onChange={(e) => find(e.target.value)}
              />
              {mode === 'portfolio' && (
                <p>
                  BCG adaptada · participação forte a partir de metade da receita do líder do nicho. Crescimento
                  medido dentro da empresa. Movimentos opostos podem indicar substituição entre produtos, sem
                  provar causalidade.
                </p>
              )}
              {!groups.size && <p>Nenhum produto encontrado.</p>}
              {[...groups].map(([name, list]) => (
                <details open key={name} className="hub-panel p-4">
                  <summary className="cursor-pointer font-semibold">
                    {name} · {list.length} · {cash(list.reduce((a, b) => a + b.current, 0))}
                  </summary>
                  {list.slice(0, limit).map((r) => (
                    <details key={r.key} className="ml-3 mt-3 border-l border-current/15 pl-4">
                      <summary className="cursor-pointer">
                        {r.name} · {cash(r.current)}{' '}
                        <span className="text-primary-400">
                          {r.prior ? percentage(r.current / r.prior - 1) : '—'}
                        </span>
                      </summary>
                      <p className="my-2">
                        {r.niche} · {r.orders} vendas positivas · anterior {cash(r.prior)} · ritmo para 30 dias{' '}
                        {cash((r.current * 30) / days)}
                      </p>
                      {r.overlap && (
                        <p className="text-amber-400">
                          Outro produto do nicho cresceu enquanto este caiu. Compare os canais.
                        </p>
                      )}
                      {[...r.channels].map(([c, v]) => (
                        <p key={c}>
                          {c} · {cash(v)}
                        </p>
                      ))}
                      {r.offer ? (
                        <>
                          {dependenciesFor(r.offer, sites, items).map((d) => (
                            <p key={d.id}>
                              {d.label} · {d.relationship} {d.attention}
                            </p>
                          ))}
                          <Link
                            className="text-primary-400"
                            to={'/products?offerId=' + encodeURIComponent(r.offer.id)}
                          >
                            Abrir produto →
                          </Link>
                        </>
                      ) : (
                        <Link to="/business?tab=vendas">Consultar pedidos →</Link>
                      )}
                    </details>
                  ))}
                  {list.length > limit && (
                    <button className="mt-4 text-primary-400" onClick={() => show((v) => v + 40)}>
                      Mostrar mais produtos →
                    </button>
                  )}
                </details>
              ))}
              {mode === 'portfolio' && (
                <section className="hub-panel space-y-3 p-5">
                  <h3 className="font-semibold">Recompra por coorte</h3>
                  <p>
                    Primeira compra observada de {from} a {to}, por origem e cliente identificado. A janela de
                    observação é menor para as coortes recentes.
                  </p>
                  {co && (
                    <p>
                      {co.identified} de {co.orders} pagamentos identificados
                    </p>
                  )}
                  {co?.months.length ? (
                    co.months.map((m) => (
                      <p key={m.month}>
                        {m.month} · {m.people} clientes · {percentage(m.repeat / m.people)} recompraram ·{' '}
                        {cash(m.cents / m.people)} por cliente na janela
                      </p>
                    ))
                  ) : (
                    <p>Sem histórico identificado suficiente.</p>
                  )}
                  <div className="flex flex-wrap gap-4">
                    <label>
                      Investimento em aquisição (R$)
                      <input
                        className="block p-2"
                        type="number"
                        min="0"
                        value={cost}
                        onChange={(e) => invest(e.target.value)}
                      />
                    </label>
                    <label>
                      Novos clientes confirmados
                      <input
                        className="block p-2"
                        type="number"
                        min="1"
                        value={clients}
                        onChange={(e) => count(e.target.value)}
                      />
                    </label>
                  </div>
                  <p>
                    CAC informado ·{' '}
                    {cost && +cost >= 0 && +clients > 0 && Number.isInteger(+clients)
                      ? brl(+cost / +clients)
                      : '—'}{' '}
                    · receita na janela não representa LTV vitalício.
                  </p>
                </section>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
