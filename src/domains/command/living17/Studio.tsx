import { useMemo, useState } from 'react';
import { cash37 } from '../twin37';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { growthRequest } from '@/shared/growth/growthApi';
import type { Offer } from '../../../../shared/types';
import type { Sale } from '../BusinessView';
import type { DependencyAsset, DependencySite } from '../dependencyModel';
import { brl, percentage, quantity } from '../laboratory';
import { assumptions, forecast, graph, lossSignals, exposure, type Scenario } from './model';
import { Workshop } from './Workshop';
import './studio.css';
const pages = {
  twin: 'Gêmeo digital',
  dna: 'DNA empresarial',
  radar: 'Radar de perdas',
  blueprint: 'Hub Blueprint',
  market: 'Pesquisa de mercado',
  vault: 'Hub Vault',
  spaces: 'Espaços',
};
const labels = {
  orders: 'Pedidos',
  price: 'Ticket médio (R$)',
  variable: 'Custo por pedido (R$)',
  fixed: 'Fixos (R$)',
  ads: 'Anúncios (R$)',
  volume: 'Variação da demanda (%)',
  priceChange: 'Reajuste de preço (%)',
  adChange: 'Variação da mídia (%)',
  lost: 'Perda de tráfego (%)',
  launches: 'Novos produtos',
  perLaunch: 'Pedidos por lançamento',
  spread: 'Incerteza da demanda (±%)',
};
const date = (ago: number) => new Date(Date.now() - 10800000 - ago * 86400000).toISOString().slice(0, 10);
function Twin({ rows, scope }: { rows: Sale[]; scope: string }) {
  const [cash, setCash] = useState(0),
    [draw, setDraw] = useState(0);
  const [s, set] = useState(assumptions);
  const [saved, save] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(scope) || 'null') as Scenario | null;
    } catch {
      return null;
    }
  });
  const [note, tell] = useState('Exemplo editável. Ajuste os custos antes de projetar.');
  const { base, projection, low, high, risk, distribution } = forecast(s);
  return (
    <>
      <div className="li-row">
        <h3>Próximos 30 dias</h3>
        <button
          disabled={!rows.length || rows.some((r) => r.cents < 0)}
          onClick={() => {
            set({
              ...s,
              orders: rows.length,
              price: rows.reduce((a, b) => a + b.cents, 0) / 100 / rows.length,
            });
            tell('Volume e ticket dos registros do período. Custos e variações continuam manuais.');
          }}
        >
          Usar vendas do período
        </button>
        <button
          onClick={() => {
            try {
              localStorage.setItem(scope, JSON.stringify(s));
              save(s);
              tell('Cenário salvo neste navegador.');
            } catch {
              tell('Armazenamento indisponível.');
            }
          }}
        >
          Salvar cenário
        </button>
        {saved && <button onClick={() => set(saved)}>Restaurar cenário</button>}
      </div>
      <p>{note}</p>
      <div className="li-split">
        <div className="li-fields">
          {(Object.keys(labels) as (keyof Scenario)[]).map((k) => {
            const min = ['volume', 'priceChange', 'adChange'].includes(k) ? -100 : 0,
              max = ['spread', 'lost'].includes(k)
                ? 100
                : k === 'launches'
                  ? 1000
                  : labels[k].includes('%')
                    ? 1000
                    : 1e8;
            return (
              <label key={k}>
                {labels[k]}
                <input
                  value={s[k]}
                  type="number"
                  min={min}
                  max={max}
                  step="any"
                  onChange={(e) => set({ ...s, [k]: Math.min(max, Math.max(min, Number(e.target.value))) })}
                />
              </label>
            );
          })}
        </div>
        <div>
          <h3>Resultado previsto</h3>
          <strong className="li-number">{brl(projection.net)}</strong>
          <p>
            Faixa central de 80% · {brl(low)} a {brl(high)}
          </p>
          <div
            role="img"
            aria-label="Distribuição dos resultados, do menor ao maior"
            className="flex h-24 items-end gap-1 border-b border-current/20"
          >
            {distribution.map((d, i) => (
              <span
                key={i}
                className={'flex-1 rounded-t-sm ' + (d.value < 0 ? 'bg-rose-400/70' : 'bg-primary-400/70')}
                style={{ height: (100 * d.count) / Math.max(...distribution.map((b) => b.count)) + '%' }}
                title={brl(d.value) + ' · ' + d.count + ' cenários'}
              />
            ))}
          </div>
          <p>Prejuízo em {percentage(risk)} dos cenários</p>
          <table>
            <thead>
              <tr>
                <th>Indicador</th>
                <th>Base</th>
                <th>Projeção</th>
              </tr>
            </thead>
            <tbody>
              {(['orders', 'revenue', 'cost', 'net'] as const).map((k, i) => (
                <tr key={k}>
                  <td>{['Pedidos', 'Receita', 'Custos', 'Resultado'][i]}</td>
                  <td>{(i ? brl : quantity)(base[k])}</td>
                  <td>{(i ? brl : quantity)(projection[k])}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Mil simulações com distribuição triangular de demanda. A mídia afeta o custo. Ajuste a demanda
            separadamente para estimar a resposta do público.
          </p>
          <details className="my-3">
            <summary>Retiradas e fôlego de caixa</summary>
            <label>
              Caixa disponível (R$)
              <input
                type="number"
                value={cash}
                min="0"
                step="any"
                onChange={(e) => setCash(Math.max(0, Number(e.target.value)))}
              />
            </label>
            <label>
              Retirada a cada 30 dias (R$)
              <input
                type="number"
                value={draw}
                min="0"
                step="any"
                onChange={(e) => setDraw(Math.max(0, Number(e.target.value)))}
              />
            </label>
            {[low, projection.net, high].map((n, i) => {
              const r = cash37(n, draw, cash);
              return (
                <p key={i}>
                  {['Pessimista (P10)', 'Central', 'Otimista (P90)'][i]} · {brl(r.net)} após retirada ·{' '}
                  {r.months === null ? 'sem consumo de caixa' : r.months + ' períodos completos de reserva'}
                </p>
              );
            })}
            <p>Teste temporário com resultado constante. Não inclui atrasos de recebimento.</p>
          </details>
          <Link to="/business?tab=simulador">Simular caixa e reinvestimento →</Link>
        </div>
      </div>
    </>
  );
}
type Asset = DependencyAsset & { renewalAt?: number };
export default function Studio({ orgId, uid, offers }: { orgId: string; uid: string; offers: Offer[] }) {
  const [p, go] = useSearchParams();
  const raw = p.get('tool') || 'twin';
  const page = Object.hasOwn(pages, raw) ? (raw as keyof typeof pages) : 'twin';
  const scope = 'hub17:' + JSON.stringify([orgId, uid]) + ':';
  const [node, choose] = useState('');
  const [focus, pick] = useState('');
  const [search, find] = useState('');
  const [cost, spend] = useState(0),
    [rate, reduce] = useState(10);
  const from = date(60),
    to = date(1),
    cut = Date.parse(date(30) + 'T00:00:00-03:00');
  const needs = ['twin', 'dna', 'radar'].includes(page);
  const report = useQuery({
    queryKey: ['strategy', orgId, uid, from, to],
    queryFn: ({ signal }) =>
      growthRequest<{ sales: Sale[]; partial: boolean; invalid: number }>(
        orgId,
        'business',
        undefined,
        { from, to },
        signal,
      ),
    enabled: needs,
    staleTime: 120000,
    retry: 1,
  });
  const assets = useQuery({
    queryKey: ['dependency-assets', orgId],
    queryFn: ({ signal }) =>
      growthRequest<{ assets: Asset[]; partial: boolean }>(orgId, 'assets-list', undefined, {}, signal),
    enabled: ['dna', 'vault', 'radar'].includes(page),
    staleTime: 90000,
    retry: 1,
  });
  const sites = useQuery({
    queryKey: ['dependency-sites', orgId],
    queryFn: ({ signal }) =>
      growthRequest<{ sites: DependencySite[]; partial: boolean }>(
        orgId,
        'distribution-list',
        undefined,
        {},
        signal,
      ),
    enabled: page === 'dna',
    staleTime: 90000,
    retry: 1,
  });
  const rows = useMemo(() => (report.data?.sales || []).filter((r) => r.at >= cut), [report.data, cut]);
  const nodes = useMemo(
    () => graph(offers, sites.data?.sites || [], assets.data?.assets || [], rows),
    [offers, sites.data, assets.data, rows],
  );
  const selected = nodes.find((n) => n.name === node) || nodes[0];
  const product =
    offers.find((o) => o.id === focus && selected?.ids.includes(o.id)) ||
    offers.find((o) => selected?.ids.includes(o.id));
  const amounts = new Map<string, [number, number]>();
  for (const r of report.data?.sales || []) {
    const label = r.origin + ' · ' + r.channel;
    const a = amounts.get(label) || [0, 0];
    a[r.at >= cut ? 1 : 0] += r.cents / 100;
    amounts.set(label, a);
  }
  return (
    <div className="li17">
      <nav className="li-row" aria-label="Ferramentas estratégicas">
        {Object.entries(pages).map(([key, label]) => (
          <button key={key} aria-pressed={page === key} onClick={() => go({ tab: 'studio', tool: key })}>
            {label}
          </button>
        ))}
      </nav>
      <section className="hub-panel p-5">
        <h2>{pages[page]}</h2>
        {needs && (
          <p>
            30 dias completos até {to} ·{' '}
            {report.isPending
              ? 'Consultando…'
              : report.isError || !report.data?.sales
                ? 'Vendas indisponíveis'
                : report.data.partial || report.data.invalid
                  ? 'Leitura parcial'
                  : rows.length + ' registros'}
          </p>
        )}
        {['dna', 'vault', 'radar'].includes(page) &&
          (assets.isError ||
            assets.data?.partial ||
            (page === 'dna' && (sites.isError || sites.data?.partial))) && (
            <p>Alguns vínculos podem estar ausentes.</p>
          )}
        {page === 'twin' ? (
          <Twin
            rows={rows.filter((r) => !['returned', 'refunded', 'chargeback'].includes(r.status))}
            scope={scope + 'twin'}
          />
        ) : page === 'dna' ? (
          <>
            <p>
              Selecione uma dependência para ver a receita digital associada. Vínculos não são somáveis. O
              domínio é inferido dos endereços cadastrados.
            </p>
            <div className="li-split">
              <div>
                <input
                  aria-label="Filtrar vínculos"
                  placeholder="Domínio, canal, nicho ou ativo"
                  value={search}
                  onChange={(e) => find(e.target.value)}
                />
                <div className="li-scroll">
                  {nodes
                    .filter((n) => n.name.toLowerCase().includes(search.toLowerCase()))
                    .map((n) => (
                      <button
                        key={n.name}
                        aria-pressed={selected === n}
                        onClick={() => {
                          choose(n.name);
                          pick('');
                        }}
                      >
                        {n.name} · {n.ids.length}
                      </button>
                    ))}
                </div>
              </div>
              <div>
                {selected ? (
                  <>
                    <h3>{selected.name}</h3>
                    <strong className="li-number">{report.data?.sales ? brl(selected.value) : '—'}</strong>
                    <div className="li-tree">
                      {offers
                        .filter((o) => selected.ids.includes(o.id))
                        .map((o) => (
                          <button key={o.id} aria-pressed={product === o} onClick={() => pick(o.id)}>
                            {o.name}
                          </button>
                        ))}
                    </div>
                    {product && (
                      <>
                        <h3>{product.name}</h3>
                        <div className="li-row">
                          <Link to={'/growth?view=journeys&product=' + encodeURIComponent(product.id)}>
                            Jornada e canais
                          </Link>
                          {product.productConfig?.linkedFunnelId && (
                            <Link to={'/funnels/' + encodeURIComponent(product.productConfig.linkedFunnelId)}>
                              Funil
                            </Link>
                          )}
                          <Link to="/business?tab=studio&tool=blueprint" state={{ source: product.id }}>
                            Reutilizar estrutura
                          </Link>
                        </div>
                        {nodes
                          .filter((n) => n.ids.includes(product.id) && n !== selected)
                          .map((n) => (
                            <button key={n.name} onClick={() => choose(n.name)}>
                              {n.name}
                            </button>
                          ))}
                      </>
                    )}
                  </>
                ) : (
                  <Link to="/business?tab=dependencias">Conferir os vínculos de produto →</Link>
                )}
              </div>
            </div>
          </>
        ) : page === 'radar' ? (
          <>
            <h3>Queda de receita por canal</h3>
            <p>Últimos 30 dias contra os 30 anteriores. A queda observada não garante recuperação.</p>
            {Array.from(amounts, ([name, [before, now]]) => ({
              name,
              before,
              now,
              drop: exposure(before, now, 0, 0).drop,
            }))
              .sort((a, b) => b.drop - a.drop)
              .map((r) => (
                <div className="li-row" key={r.name}>
                  <strong>{r.name}</strong>
                  {brl(r.before)} → {brl(r.now)}{' '}
                  {r.drop > 0 && <span className="text-amber-400">queda de {brl(r.drop)}</span>}
                </div>
              ))}
            <h3>Devoluções e margem</h3>
            <p>
              A comparação considera apenas registros com contribuição calculada nos dois períodos. Não some
              estornos e contribuição negativa.
            </p>
            {lossSignals(report.data?.sales || [], cut).map((r) => (
              <div className="li-row" key={r.name}>
                <strong>{r.name}</strong>
                <span>{r.refunds} devoluções ou estornos</span>
                {r.negative > 0 && <span>Contribuição negativa acumulada · {brl(r.negative)}</span>}
                {r.delta !== null && <span>Variação · {quantity(r.delta * 100)} p.p.</span>}
              </div>
            ))}
            <h3>Revisão de custos</h3>
            <div className="li-row">
              <label>
                Despesa mensal (R$)
                <input
                  type="number"
                  min="0"
                  value={cost}
                  onChange={(e) => spend(Math.max(0, +e.target.value))}
                />
              </label>
              <label>
                Redução possível (%)
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={rate}
                  onChange={(e) => reduce(Math.min(100, Math.max(0, +e.target.value)))}
                />
              </label>
              Economia anual estimada · {brl(12 * exposure(0, 0, cost, rate).recoverable)}
            </div>
            {(assets.data?.assets || [])
              .filter((a) => !a.archived && (!a.productIds?.length || a.active === false))
              .map((a) => (
                <p key={a.id}>
                  {a.name} · {a.active === false ? 'desativado' : 'sem produto vinculado'} · conferir
                  cobranças
                </p>
              ))}
            <Link to="/business?tab=riscos">Conferir riscos e concentração →</Link>
          </>
        ) : (
          <Workshop key={page} {...{ page, scope, offers, orgId, uid }} assets={assets.data?.assets || []} />
        )}
      </section>
    </div>
  );
}
