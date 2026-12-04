import React, { useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { Package, ShoppingBag, CircleDollarSign, Radio, Tag } from 'lucide-react';
import ScreenLayout from '../layouts/ScreenLayout';
import { useCRM } from '@crm';
import { db } from '@/lib/firebase';

interface ProductOrder {
  id: string;
  offerId?: string;
  productName?: string;
  amount?: number;
  status?: string;
  createdAt?: number | { toMillis?: () => number; seconds?: number };
  attribution?: { utmSource?: string; utmCampaign?: string };
}

const orderTime = (value: ProductOrder['createdAt']) => {
  if (typeof value === 'number') return value;
  if (value && typeof value.toMillis === 'function') return value.toMillis();
  return value?.seconds ? value.seconds * 1000 : 0;
};
const money = (amount: number) => `R$ ${amount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const statusLabel = (status?: string) => {
  const normalized = String(status || 'unknown').toLowerCase();
  if (normalized === 'paid') return { label: 'Pago', style: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30' };
  if (normalized === 'pending') return { label: 'Pendente', style: 'text-amber-300 bg-amber-500/10 border-amber-500/30' };
  if (normalized === 'refunded') return { label: 'Reembolsado', style: 'text-rose-300 bg-rose-500/10 border-rose-500/30' };
  return { label: status || 'Sem status', style: 'text-gray-300 bg-white/5 border-white/10' };
};

export default function ClientsScreenView() {
  const { effectiveOrgId, offers = [] } = useCRM();
  const [orders, setOrders] = useState<ProductOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [clockMinute, setClockMinute] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setClockMinute(value => value + 1), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!effectiveOrgId) { setOrders([]); setLoading(false); return; }
    setLoading(true);
    return onSnapshot(
      query(collection(db, 'organizations', effectiveOrgId, 'orders'), orderBy('createdAt', 'desc'), limit(200)),
      snapshot => {
        setOrders(snapshot.docs.map(item => ({ ...item.data(), id: item.id } as ProductOrder)));
        setLoadError(false);
        setLoading(false);
      },
      error => {
        console.error('[OrdersScreen] Não foi possível carregar os pedidos.', error);
        setLoadError(true);
        setLoading(false);
      }
    );
  }, [effectiveOrgId]);

  const todayStart = useMemo(() => { const start = new Date(); start.setHours(0, 0, 0, 0); return start.getTime(); }, [clockMinute]);
  const todayOrders = useMemo(() => orders.filter(order => orderTime(order.createdAt) >= todayStart), [orders, todayStart]);
  const paidOrders = todayOrders.filter(order => String(order.status || '').toLowerCase() === 'paid');
  const pendingOrders = todayOrders.filter(order => String(order.status || '').toLowerCase() === 'pending');
  const paidRevenue = paidOrders.reduce((total, order) => total + (Number(order.amount) || 0), 0);
  const paidShare = todayOrders.length ? Math.round((paidOrders.length / todayOrders.length) * 100) : 0;
  const sources = useMemo(() => {
    const counts = new Map<string, number>();
    todayOrders.forEach(order => {
      const source = order.attribution?.utmSource?.trim() || 'Origem não identificada';
      counts.set(source, (counts.get(source) || 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [todayOrders]);

  return (
    <ScreenLayout
      screenNumber={2}
      title="PEDIDOS & ORIGEM DE VENDAS"
      subtitle="Pedidos registrados no checkout próprio e atribuição disponível"
      badgeColor="text-cyan-400 bg-cyan-500/10 border-cyan-500/30"
      headerExtra={<div className="flex items-center gap-2 text-xs"><span className="text-gray-400 font-bold uppercase">Janela observada:</span><span className="font-mono font-bold text-cyan-300 px-2 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/20">{orders.length} de até 200 recentes</span></div>}
    >
      <div className="space-y-6">
        {loadError && <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">Não foi possível carregar os pedidos. Verifique o acesso ao banco e tente novamente.</div>}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <Metric icon={ShoppingBag} label="Pedidos recebidos hoje" value={String(todayOrders.length)} color="cyan" />
          <Metric icon={CircleDollarSign} label="Valor marcado como pago" value={money(paidRevenue)} color="emerald" />
          <Metric icon={Radio} label="Pedidos pendentes" value={String(pendingOrders.length)} color="amber" />
          <Metric icon={Tag} label="Percentual pago dos pedidos" value={`${paidShare}%`} color="indigo" detail="Pedidos pagos ÷ pedidos recebidos hoje" />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <section className="xl:col-span-2 p-6 rounded-3xl bg-[#080e1c]/90 border border-white/10 shadow-xl">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div><h2 className="text-sm font-black uppercase tracking-wider text-white">Pedidos recentes</h2><p className="text-[11px] text-gray-400 mt-1">Últimos pedidos disponíveis no registro da organização</p></div>
              <span className="text-xs text-gray-400">{loading ? 'Atualizando…' : `${orders.length} registros`}</span>
            </div>
            <div className="space-y-2 pt-4 max-h-[58vh] overflow-y-auto custom-scrollbar">
              {!loading && orders.length === 0 ? <Empty text="Ainda não há pedidos registrados." /> : orders.slice(0, 30).map(order => {
                const status = statusLabel(order.status);
                const offerName = offers.find(offer => offer.id === order.offerId)?.name;
                const date = orderTime(order.createdAt);
                return <div key={order.id} className="flex items-center justify-between gap-4 rounded-2xl border border-white/5 bg-white/[0.02] px-4 py-3">
                  <div className="min-w-0"><p className="truncate text-sm font-semibold text-white">{order.productName || offerName || 'Pedido de produto digital'}</p><p className="mt-1 text-[11px] text-gray-400">{date ? new Date(date).toLocaleString('pt-BR') : 'Data não informada'} · {order.attribution?.utmSource || 'Origem não identificada'}</p></div>
                  <div className="shrink-0 text-right"><p className="font-mono text-sm font-bold text-white">{money(Number(order.amount) || 0)}</p><span className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[10px] ${status.style}`}>{status.label}</span></div>
                </div>;
              })}</div>
          </section>

          <section className="p-6 rounded-3xl bg-[#080e1c]/90 border border-white/10 shadow-xl">
            <div className="pb-4 border-b border-white/10"><h2 className="text-sm font-black uppercase tracking-wider text-white">Origem registrada</h2><p className="text-[11px] text-gray-400 mt-1">UTM source nos pedidos de hoje</p></div>
            <div className="space-y-3 pt-4">
              {todayOrders.length === 0 ? <Empty text={loading ? 'Carregando pedidos…' : 'Sem pedidos hoje.'} /> : sources.map(([source, count]) => <div key={source} className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3"><span className="truncate text-sm text-gray-200">{source}</span><span className="rounded-lg bg-cyan-500/10 px-2 py-1 font-mono text-xs font-bold text-cyan-300">{count}</span></div>)}
            </div>
            <p className="mt-5 border-t border-white/10 pt-4 text-[10px] leading-relaxed text-gray-500">Este monitor usa pedidos persistidos. Visualizações, visitas e conversão de visitantes ainda dependem de integrar analytics dos canais.</p>
          </section>
        </div>
      </div>
    </ScreenLayout>
  );
}

function Metric({ icon: Icon, label, value, color, detail }: { icon: React.ElementType; label: string; value: string; color: string; detail?: string }) {
  return <div className="rounded-3xl border border-white/10 bg-[#0b1122]/90 p-5 shadow-xl"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-gray-400"><Icon className={`h-4 w-4 text-${color}-400`} />{label}</div><p className="mt-3 font-mono text-2xl font-black text-white">{value}</p>{detail && <p className="mt-2 text-[10px] text-gray-500">{detail}</p>}</div>;
}
function Empty({ text }: { text: string }) { return <div className="flex min-h-28 items-center justify-center gap-2 text-center text-sm text-gray-500"><Package className="h-5 w-5" />{text}</div>; }
