import '@/shared/experience/experience.css';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, where, query, limit, getDocs, type QueryConstraint } from 'firebase/firestore';
import { useQuery } from '@tanstack/react-query';
import { db } from '@/lib/firebase';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { useProductContext } from '@/shared/context26';
import { Drawer } from '@/shared/experience/Drawer';
import { brDay } from '@/shared/intelligence';
import { growthRequest } from '@/shared/growth/growthApi';
import type { GrowthOverview } from '@/shared/growth/contracts';
import type { Client, Transaction } from '@/types';
import type { ApprovalRequest } from '../operations/operationModel';
import { levels, inventorySignals, growthSignals, type Stock, type Physical, type Signal } from './model';

async function priorities(org: string, from: string, to: string, signal: AbortSignal) {
  const partial: string[] = [];
  async function read<T>(name: string, label: string, size: number, ...filters: QueryConstraint[]) {
    try {
      const result = await getDocs(
        query(collection(db, 'organizations', org, name), ...filters, limit(size + 1)),
      );
      if (result.size > size) partial.push(label + ' (limite de ' + size + ')');
      return result.docs.slice(0, size).map((d) => ({ ...d.data(), id: d.id }) as T);
    } catch {
      partial.push(label);
      return [];
    }
  }
  const [products, inventory, ledger, pending, overdue, sites, growth] = await Promise.all([
    read<Physical>('ecommerce_products', 'Catálogo', 100, where('status', '==', 'active')),
    read<Stock>('ecommerce_inventory', 'Estoque', 100),
    read<Transaction>(
      'transactions',
      'Custos',
      250,
      where('paymentDate', '>=', Date.parse(from + 'T00:00:00-03:00')),
      where('paymentDate', '<', Date.parse(to + 'T00:00:00-03:00') + 86400000),
    ),
    read<ApprovalRequest>('operation_approvals', 'Aprovações', 50, where('status', '==', 'pending')),
    read<Transaction>('transactions', 'Vencimentos', 50, where('status', '==', 'OVERDUE')),
    read<Client>('clients', 'Sites', 50, where('monitoring.status', '==', 'down')),
    growthRequest<GrowthOverview>(org, 'overview', undefined, { from, to }, signal).catch(() => null),
  ]);
  if (!growth?.to || growth.partial) partial.push('Crescimento');
  const items: Signal[] = inventorySignals(products, inventory, Date.now());
  for (const c of sites)
    if (c.isMonitored)
      items.push({
        rank: 0,
        title: c.name,
        evidence: 'Última verificação marcou o site como indisponível.',
        href: '/monitoring',
        client: c.id,
        offer: c.offerId,
      });
  for (const t of overdue)
    items.push({
      rank: 1,
      title: t.description,
      evidence: t.type === 'EXPENSE' ? 'Despesa vencida' : 'Recebimento vencido',
      href: '/finance',
      offer: t.offerId,
    });
  for (const p of pending)
    items.push({
      rank: 3,
      title: p.title,
      evidence: 'Aguardando sua decisão',
      href: '/operation-desk',
      offer: p.productId,
    });
  return {
    partial,
    items,
    growth: growth?.to ? growth : null,
    ledger: partial.some((p) => p.startsWith('Custos'))
      ? []
      : ledger.map(({ offerId, status, paymentDate, type, netAmount, amount }) => ({
          offerId,
          status,
          paymentDate,
          type,
          netAmount,
          amount,
        })),
  };
}

export default function PriorityDrawer({
  onClose,
  selected,
  dailyKey,
}: {
  onClose: () => void;
  selected?: string;
  dailyKey?: string;
}) {
  const { orgId, uid, isOwner } = useOrgQueryScope();
  const { productId: globalId, inspect, brandId, brandProductIds, brands } = useProductContext();
  const productId = selected || globalId;
  const [auto, setAuto] = useState(() => {
    try {
      return !!dailyKey && localStorage.getItem(dailyKey) === 'yes';
    } catch {
      return false;
    }
  });
  const [saveError, notify] = useState(false);
  const portfolio = useMemo(
    () => (brandId ? new Set(brandProductIds) : undefined),
    [brandId, brandProductIds],
  );
  const brand = brands.find((b) => b.id === brandId);
  const [filter, choose] = useState<number>();
  const [max, show] = useState(10);
  const from = brDay(Date.now() - 28 * 86400000),
    to = brDay(Date.now() - 86400000);
  const feed = useQuery({
    queryKey: ['priorities26', orgId, uid, from, to],
    queryFn: ({ signal }) => priorities(orgId!, from, to, signal),
    enabled: !!orgId && !!uid && isOwner,
    staleTime: 120000,
    refetchOnWindowFocus: false,
  });
  const data = feed.data;
  const items = useMemo(
    () =>
      data
        ? [
            ...data.items.filter(
              (i) =>
                (!portfolio || portfolio.has(i.offer || '')) &&
                (!productId || i.offer === productId || i.physical === productId),
            ),
            ...(data.growth ? growthSignals(data.growth, productId, data.ledger, portfolio) : []),
          ].sort((a, b) => a.rank - b.rank)
        : [],
    [data, productId, portfolio],
  );
  const rows = items.filter((i) => filter === undefined || i.rank === filter);
  return (
    <Drawer title="Pendências e oportunidades" onClose={onClose}>
      <div className="space-y-4 text-sm">
        {dailyKey && (
          <label className="flex gap-2 items-center">
            <input
              type="checkbox"
              checked={auto}
              onChange={(e) => {
                const enabled = e.target.checked;
                try {
                  localStorage.setItem(dailyKey + ':seen', brDay(Date.now()));
                  localStorage.setItem(dailyKey, enabled ? 'yes' : 'no');
                  setAuto(enabled);
                  notify(false);
                } catch {
                  notify(true);
                }
              }}
            />
            Abrir ao entrar na Visão Geral uma vez por dia neste dispositivo
          </label>
        )}
        {saveError && <p role="alert">Não foi possível salvar a preferência.</p>}
        {data && !!items.length && (
          <section className="hub-panel p-4 space-y-2">
            <p className="text-xs text-text-muted">
              Resumo do dia · {items.filter((i) => i.rank < 2).length} urgentes ·{' '}
              {items.filter((i) => i.rank === 3).length} aprovações ·{' '}
              {items.filter((i) => i.rank === 4).length} oportunidades
            </p>
            <h3 className="text-lg font-semibold">Comece por {items[0].title}</h3>
            <p>{items[0].evidence}</p>
            <Link onClick={onClose} className="block text-primary-400" to={items[0].href}>
              Ir para a ação →
            </Link>
          </section>
        )}
        <nav className="flex flex-wrap gap-4 text-primary-400">
          <Link onClick={onClose} to="/business?tab=decisoes">
            Decisões
          </Link>
          <Link onClick={onClose} to="/business?tab=historico">
            Linha do tempo
          </Link>
          <Link onClick={onClose} to="/business?tab=simulador">
            Simular expansão
          </Link>
        </nav>
        <p className="text-text-muted">
          {productId
            ? 'Somente registros vinculados ao produto selecionado'
            : brandId
              ? 'Ofertas vinculadas · ' + (brand?.name || 'Aguardando marca')
              : 'Toda a empresa'}{' '}
          · pendências atuais e tendências dos últimos 28 dias completos em Brasília.
        </p>
        {feed.isFetching && <p role="status">Consultando fontes…</p>}
        {feed.isError && <p role="alert">Não foi possível atualizar o painel.</p>}
        {!!data?.partial.length && (
          <p role="status">
            Cobertura parcial em {data.partial.join(', ')}. Estimativas sem dados suficientes foram omitidas.
          </p>
        )}
        <button
          type="button"
          className="text-primary-400"
          disabled={feed.isFetching}
          onClick={() => void feed.refetch()}
        >
          Atualizar agora
        </button>
        {data && (
          <>
            <div className="flex flex-wrap gap-2">
              {['Tudo', ...levels].map((label, i) => {
                const rank = i ? i - 1 : undefined;
                return (
                  <button
                    type="button"
                    key={label}
                    className="rounded-xl px-3 py-2 aria-pressed:bg-primary-400/15 aria-pressed:text-primary-400"
                    aria-pressed={filter === rank}
                    onClick={() => {
                      choose(rank);
                      show(10);
                    }}
                  >
                    {label} · {i ? items.filter((s) => s.rank === rank).length : items.length}
                  </button>
                );
              })}
            </div>
            {!rows.length && <p>Nenhum sinal encontrado nos registros disponíveis para este filtro.</p>}
            <ol className="divide-y divide-current/10">
              {rows.slice(0, max).map((item, i) => (
                <li className="space-y-1 py-3 [overflow-wrap:anywhere]" key={i}>
                  <small className={item.rank === 0 ? 'text-rose-400' : 'text-primary-400'}>
                    {levels[item.rank]}
                  </small>
                  <h3 className="font-semibold">{item.title}</h3>
                  <p className="text-text-muted">{item.evidence}</p>
                  <div className="flex flex-wrap gap-4 text-primary-400">
                    <Link onClick={onClose} to={item.href}>
                      Abrir origem →
                    </Link>
                    {(item.offer || item.client) && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          inspect(item.client ? 'client' : 'product', item.client || item.offer);
                        }}
                      >
                        Ver {item.client ? 'cliente' : 'produto'}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ol>
            {rows.length > max && (
              <button type="button" className="hub-button" onClick={() => show(max + 10)}>
                Mais sinais
              </button>
            )}
          </>
        )}
      </div>
    </Drawer>
  );
}
