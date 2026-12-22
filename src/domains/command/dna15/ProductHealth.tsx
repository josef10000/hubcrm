import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useOffers } from '@/hooks/queries/useCRMQueries';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { HubSelect } from '@/shared/components/HubSelect';
import { growthRequest } from '@/shared/growth/growthApi';
import type { GrowthOverview } from '@/shared/growth/contracts';
import type { Audit, Physical, Ledger } from '@/shared/products/productAudit';
import { ProductRelations } from '@/shared/products/ProductRelations';
import { productPerformance } from '@/shared/products/productContextModel';
import { productKindLabels } from '@/shared/products/productConfiguration';
import { dependenciesFor, type DependencyAsset, type DependencySite } from '../dependencyModel';
import type { Offer } from '@/types';
import { MetricTile, action, field } from '../LabRecords';
import { brl, percentage } from '../laboratory';
import { brDay } from '@/shared/intelligence';
import { quality, type Finding } from './quality';

type Props = { orgId: string; uid: string; mode: 'dna' | 'qualidade' };
const link = 'text-primary-400 hover:underline';
const grid = 'hub-metric-grid grid gap-3 sm:grid-cols-2 lg:grid-cols-4';
const cash = (n: number) => brl(n / 100);
const date = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
export default function ProductHealth(props: Props) {
  const privateMode = useHubPrivacy();
  return privateMode ? <p>**** · Análise oculta no modo privacidade</p> : <Report {...props} />;
}
function Report({ orgId, uid, mode }: Props) {
  const [params, change] = useSearchParams();
  const { data: offers, isError, isPending } = useOffers();
  const now = Date.now(),
    from = brDay(now - 29 * 86400000),
    to = brDay(now);
  const audit = useQuery({
    queryKey: ['product-audit', orgId, uid, to],
    queryFn: async ({ signal }) => {
      const response = await growthRequest<Audit>(orgId, 'product-audit', undefined, {}, signal);
      if (![response.physical, response.ledger, response.duplicates].every(Array.isArray))
        throw new Error('Auditoria indisponível.');
      return response;
    },
    staleTime: 300000,
    retry: false,
  });
  const commerce = audit.data?.physical ?? [];
  const physicalId = params.get('physicalId');
  const offerId = params.get('offerId');
  const item = physicalId
    ? commerce.find((p) => p.id === physicalId)
    : !offerId && !offers.length && !isPending
      ? commerce[0]
      : undefined;
  const offer = physicalId ? undefined : offerId ? offers.find((o) => o.id === offerId) : offers[0];
  const report = useQuery({
    queryKey: ['product-context', orgId, uid, true, from, to],
    queryFn: async ({ signal }) => {
      const response = await growthRequest<GrowthOverview>(orgId, 'overview', undefined, { from, to }, signal);
      if (
        ![response.daily, response.orders, response.queue, response.connections, response.sites].every(
          Array.isArray,
        )
      )
        throw new Error('Relatório indisponível.');
      return response;
    },
    enabled: mode === 'qualidade' || !!offer,
    staleTime: 120000,
    retry: false,
  });
  const scores = mode === 'qualidade' && !isError && !isPending ? quality(offers, audit.data, report.data) : [];
  return (
    <section className="space-y-5 text-sm">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">{mode === 'dna' ? 'DNA do produto' : 'Qualidade dos dados'}</h2>
          <p className="mt-1 text-text-muted">
            Últimos 30 dias em Brasília · {from} a {to} · cadastros atuais
          </p>
        </div>
        <Link className={action} to={'/business?tab=' + (mode === 'dna' ? 'qualidade' : 'dna')}>
          {mode === 'dna' ? 'Revisar qualidade' : 'Ver produtos'} →
        </Link>
      </header>
      {(isPending || report.isFetching || audit.isFetching) && <p role="status">Verificando fontes…</p>}
      {(isError || report.isError || audit.isError) && (
        <p role="alert">
          Fontes indisponíveis. {isError && 'Catálogo.'} {report.isError && 'Crescimento.'}{' '}
          {audit.isError && 'Clientes, caixa e loja.'}{' '}
          <button
            className={link}
            onClick={() => {
              if (isError) {
                window.location.reload();
                return;
              }
              if (report.isError) void report.refetch();
              if (audit.isError) void audit.refetch();
            }}
          >
            Tentar novamente
          </button>
        </p>
      )}
      {(audit.data?.partial || report.data?.partial) && (
        <p role="status" className="text-amber-400">
          Amostra parcial. A auditoria consulta até 500 registros por fonte. Confira os totais no módulo de
          origem.
        </p>
      )}
      {mode === 'qualidade' ? (
        <>
          <p>
            Percentual de verificações sem alerta em cada amostra. Coincidências de telefone e e-mail são
            indícios. Confira os cadastros antes de mesclar. A conciliação considera apenas ofertas presentes
            nos dois relatórios.
          </p>
          {!!audit.data?.missingLines && (
            <Link className={link} to="/ecommerce">
              {audit.data.missingLines} itens de pedidos físicos sem dados válidos ou produto na amostra →
            </Link>
          )}
          <div className={grid}>
            {scores.map((s) => (
              <MetricTile
                key={s.name}
                label={s.name}
                value={s.score === null ? '—' : s.score + '%'}
                note={s.issues.length + ' alertas · ' + s.checks + ' verificações'}
              />
            ))}
          </div>
          {scores.map((s) => (s.issues.length ? <Issues key={s.name} name={s.name} rows={s.issues} /> : null))}
          {audit.data &&
            report.data &&
            !isError &&
            !isPending &&
            !audit.data.missingLines &&
            scores.every((s) => !s.issues.length) && <p>Sem alertas na amostra disponível.</p>}
        </>
      ) : (
        <>
          <label className="block">
            Produto
            <HubSelect
              className={field}
              value={item ? 'p' + item.id : offer ? 'o' + offer.id : ''}
              onChange={(e) => {
                const value = e.target.value;
                if (value)
                  change({ tab: 'dna', [value[0] === 'p' ? 'physicalId' : 'offerId']: value.slice(1) });
              }}
            >
              <option value="">Escolha um produto</option>
              {offers.map((o) => (
                <option key={'o' + o.id} value={'o' + o.id}>
                  Catálogo · {o.name}
                </option>
              ))}
              {commerce.map((p) => (
                <option key={'p' + p.id} value={'p' + p.id}>
                  Loja · {p.name}
                </option>
              ))}
            </HubSelect>
          </label>
          {item ? (
            <Commerce item={item} />
          ) : offer ? (
            <Digital
              key={offer.id}
              offer={offer}
              orgId={orgId}
              data={report.data}
              ledger={audit.data?.ledger.find((l) => l.id === offer.id)}
            />
          ) : (
            !isPending &&
            !audit.isPending && (
              <p>
                Produto indisponível na amostra. Escolha outro ou abra o{' '}
                <Link className={link} to="/products">
                  catálogo
                </Link>
                .
              </p>
            )
          )}
        </>
      )}
    </section>
  );
}
function Issues({ name, rows }: { name: string; rows: Finding[] }) {
  const [limit, more] = useState(8);
  return (
    <details className="hub-panel p-4">
      <summary className="cursor-pointer font-semibold">
        {name} · {rows.length} alertas
      </summary>
      {rows.slice(0, limit).map((r, i) => (
        <Link
          key={i}
          to={r.to}
          className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-current/10 pt-3"
        >
          <span className="min-w-0 flex-1 break-words">
            {r.title}
            <small className="block text-text-muted">{r.detail}</small>
          </span>
          <span className={link}>Revisar →</span>
        </Link>
      ))}
      {limit < rows.length && (
        <button className={action} onClick={() => more((l) => l + 20)}>
          Mais alertas
        </button>
      )}
    </details>
  );
}
function Commerce({ item: p }: { item: Physical }) {
  return (
    <>
      <div className="hub-panel space-y-3 p-5">
        <h3 className="text-xl font-semibold">{p.name}</h3>
        <p>
          {p.category || 'Sem categoria'} ·{' '}
          {p.status === 'active' ? 'Ativo' : p.status === 'archived' ? 'Arquivado' : 'Rascunho'} · {p.variants}{' '}
          variações · {p.supplier ? 'Fornecedor vinculado' : 'Sem fornecedor'}
        </p>
        {!!p.updated && <p>Atualizado em {date(p.updated)}</p>}
        <p>Canais dos pedidos · {p.channels.join(', ') || 'Sem vendas observadas'}</p>
        <p>
          {p.missingCosts} custos ausentes ou zero · {p.conflicts} divergências com canais
        </p>
        <Link className={link} to={'/ecommerce?productId=' + encodeURIComponent(p.id)}>
          Revisar ficha e estoque →
        </Link>
      </div>
      <div className={grid}>
        <MetricTile label="Unidades" value={String(p.units)} />
        <MetricTile label="Bruto dos itens" value={cash(p.gross)} />
        <MetricTile label="Custo dos itens" value={p.unknownCost ? '—' : cash(p.cost)} />
        <MetricTile
          label="Margem bruta"
          value={p.gross && !p.unknownCost ? percentage(1 - p.cost / p.gross) : '—'}
        />
      </div>
      <p>
        Itens de pedidos com data de pagamento, exceto cancelamentos e devoluções. Valores antes de descontos,
        frete, embalagem e taxas. A margem exige custos de venda registrados.
      </p>
    </>
  );
}
function Digital({
  orgId,
  offer: o,
  data,
  ledger,
}: {
  orgId: string;
  offer: Offer;
  data?: GrowthOverview;
  ledger?: Ledger;
}) {
  const assets = useQuery({
    queryKey: ['dependency-assets', orgId],
    queryFn: ({ signal }) =>
      growthRequest<{ assets: DependencyAsset[]; partial: boolean }>(
        orgId,
        'assets-list',
        undefined,
        {},
        signal,
      ),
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
    staleTime: 60000,
  });
  const links = dependenciesFor(o, dist.data?.sites || [], assets.data?.assets || []);
  const stats = data && productPerformance(o.id, data);
  const id = encodeURIComponent(o.id);
  const sources = new Map<string, number>();
  for (const d of data?.daily || [])
    if (d.productId === o.id)
      sources.set(d.source, (sources.get(d.source) || 0) + (d.steps.session_started || 0));
  return (
    <>
      <header className="hub-panel space-y-3 p-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary-400">
          {o.productConfig?.businessNiche || 'Sem nicho'} · {o.active ? 'Ativo' : 'Inativo'}
        </p>
        <h3 className="text-2xl font-semibold">{o.name}</h3>
        <p>
          {o.productConfig?.kind ? productKindLabels[o.productConfig.kind] : 'Produto'} · {brl(o.price)} ·{' '}
          {o.type === 'SUBSCRIPTION' ? 'Recorrente' : 'Pagamento único'}{' '}
          {o.createdAt ? '· Desde ' + date(o.createdAt) : ''}
        </p>
        <nav className="flex flex-wrap gap-4 text-primary-400">
          <Link to={'/products?offerId=' + id}>Editar ficha →</Link>
          <Link to={'/growth?product=' + id}>Jornada e conversões →</Link>
          <Link to={'/products?context=' + id}>Entrega e oportunidades →</Link>
          <Link to="/finance">Conferir caixa →</Link>
        </nav>
      </header>
      {stats && (
        <>
          <div className={grid}>
            <MetricTile
              label="Sessões"
              value={String(stats.visits)}
              note={stats.checkouts + ' checkouts iniciados'}
            />
            <MetricTile
              label="Pedidos pagos"
              value={String(stats.sales.length)}
              note={
                stats.visits
                  ? percentage(stats.sales.length / stats.visits) + ' por sessão'
                  : 'Sem base de sessões'
              }
            />
            <MetricTile label="Receita e comissões" value={brl(stats.revenue)} />
            <MetricTile
              label="Mídia registrada"
              value={stats.spend === null ? '—' : brl(stats.spend)}
              note={
                stats.spend === null ? 'Sem verba informada' : 'Após mídia ' + brl(stats.revenue - stats.spend)
              }
            />
          </div>
          {stats.insights.map((t) => (
            <p key={t} className="text-amber-400">
              {t}
            </p>
          ))}
          <section className="hub-panel space-y-2 p-5">
            <h3 className="font-semibold">Aquisição e campanhas</h3>
            <p>
              {[...sources]
                .sort((a, b) => b[1] - a[1])
                .slice(0, 6)
                .map(([key, n]) => (key || 'Sem origem') + ' · ' + n)
                .join(' / ') || 'Sem tráfego atribuído'}
            </p>
            {data?.sites
              .filter((s) => s.productIds.includes(o.id))
              .map((s) => (
                <p key={s.id}>
                  {s.name} · {s.enabled ? 'Rastreamento habilitado' : 'Desativado'}
                </p>
              ))}
            <p>
              {stats.campaigns.length} publicações na fila consultada ·{' '}
              {stats.campaigns.filter((c) => c.status === 'failed').length} falhas
            </p>
            {stats.campaigns.slice(0, 5).map((c) => (
              <p key={c.id}>
                {date(c.scheduledAt)} · {c.title}
              </p>
            ))}
          </section>
        </>
      )}
      <section className="hub-panel space-y-2 p-5">
        <h3 className="font-semibold">Caixa vinculado à oferta</h3>
        {ledger ? (
          <>
            <p>
              Entradas {cash(ledger.income)} · Saídas {cash(ledger.expenses)} · Saldo{' '}
              {cash(ledger.income - ledger.expenses)}
            </p>
            <p className="text-text-muted">
              {ledger.entries} lançamentos pagos pela data financeira. Não some o saldo às vendas. O caixa pode
              incluir recebimentos de outros períodos.
            </p>
          </>
        ) : (
          <p>Sem lançamentos vinculados na amostra disponível.</p>
        )}
      </section>
      <section className="hub-panel space-y-2 p-5">
        <h3 className="font-semibold">Infraestrutura e entrega</h3>
        {(!assets.data || !dist.data || assets.data.partial || dist.data.partial) && (
          <p>Consulta de vínculos incompleta.</p>
        )}
        {links.map((d) => (
          <p key={d.id}>
            {d.label} · {d.relationship} {d.attention}
          </p>
        ))}
        <Link className={link} to="/business?tab=dependencias">
          Gerenciar dependências →
        </Link>
      </section>
      <ProductRelations offer={o} withStages />
    </>
  );
}
