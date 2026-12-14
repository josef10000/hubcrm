import { useEffect, useRef, useState } from 'react';
import { netOrderRevenue } from '@/shared/commercialRevenue';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';

export interface GlobeSale {
  id: string;
  paymentId?: string;
  productName: string;
  amount: number;
  paidAt: number;
  channel: string;
  regionName?: string;
  regionLat?: number;
  regionLon?: number;
}

export interface GlobeSaleNotice {
  id: string;
  count: number;
  amount: number;
  productName: string;
  channel: string;
  regionName?: string;
  regions: GlobeSaleRegion[];
}

export interface GlobeSaleRegion {
  lat: number;
  lon: number;
}

function regionsOfSales(sales: GlobeSale[]): GlobeSaleRegion[] {
  const regions = new Map<string, GlobeSaleRegion>();
  for (const { regionLat: lat, regionLon: lon } of sales) {
    if (lat !== undefined && lon !== undefined) {
      regions.set(`${lat},${lon}`, { lat, lon });
    }
  }
  return Array.from(regions.values());
}

interface OrderRecord {
  paymentId?: unknown;
  productName?: unknown;
  amount?: unknown;
  paidAt?: unknown;
  status?: unknown;
  attribution?: Record<string, unknown>;
  regionName?: unknown;
  regionLat?: unknown;
  regionLon?: unknown;
}

function localDayStart() {
  const day = new Date(Date.now() - 10800000).toISOString().slice(0, 10);
  return Date.parse(day + 'T00:00:00-03:00');
}

function text(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeSale(id: string, value: OrderRecord): GlobeSale | null {
  if (value.status !== 'paid') return null;
  const paidAt = typeof value.paidAt === 'number' ? value.paidAt : NaN;
  if (!Number.isFinite(paidAt)) return null;
  const regionLat =
    typeof value.regionLat === 'number' && value.regionLat >= -90 && value.regionLat <= 90
      ? value.regionLat
      : undefined;
  const regionLon =
    typeof value.regionLon === 'number' && value.regionLon >= -180 && value.regionLon <= 180
      ? value.regionLon
      : undefined;
  const attribution = value.attribution || {};
  const channel = text(attribution.utmSource) || text(attribution.source) || 'Checkout próprio';
  return {
    id,
    paymentId: text(value.paymentId) || undefined,
    productName: text(value.productName) || 'Produto digital',
    amount: typeof value.amount === 'number' && Number.isFinite(value.amount) ? value.amount : 0,
    paidAt,
    channel,
    regionName: text(value.regionName) || undefined,
    regionLat,
    regionLon,
  };
}

export function useGlobeSales() {
  const { orgId, can } = useOrgQueryScope();
  const canReadSales = can('MANAGE_FINANCE');
  const commerce = can('MANAGE_SETTINGS');
  const [dayStart, setDayStart] = useState(localDayStart);
  const [sales, setSales] = useState<GlobeSale[]>([]);
  const [notice, setNotice] = useState<GlobeSaleNotice | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const initialized = useRef(false);
  const pendingSales = useRef<GlobeSale[]>([]);
  const groupTimer = useRef<number | null>(null);
  const dismissTimer = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const nextDayStart = localDayStart();
      setDayStart((previous) => (previous === nextDayStart ? previous : nextDayStart));
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    initialized.current = false;
    pendingSales.current = [];
    setSales([]);
    setNotice(null);
    setUnavailable(false);
    if (!orgId || !canReadSales) {
      setLoading(false);
      setUnavailable(Boolean(orgId));
      return;
    }

    setLoading(true);
    const orders = collection(db, 'organizations', orgId, 'orders');
    const todayPaidOrders = query(
      orders,
      where('status', '==', 'paid'),
      where('paidAt', '>=', dayStart),
      orderBy('paidAt', 'desc'),
    );
    const sources = new Map<string, GlobeSale[]>();
    let failed = false;
    const listen = (source: typeof todayPaidOrders, kind: 'checkout' | 'physical' | 'legacy') =>
      onSnapshot(
        source,
        (snapshot) => {
          if (failed) return;
          const rows: GlobeSale[] = [];
          for (const document of snapshot.docs) {
            const data = document.data();
            if (kind === 'checkout') {
              const sale = normalizeSale(document.id, data);
              if (sale) rows.push(sale);
            } else if (
              (kind !== 'legacy' || data.paidAt == null) &&
              ['paid', 'shipped', 'picking', 'delivered', 'returned'].includes(data.status) &&
              Array.isArray(data.lines)
            ) {
              const amount = netOrderRevenue(data as Parameters<typeof netOrderRevenue>[0]) / 100;
              const paidAt = data.paidAt ?? data.createdAt;
              if (amount > 0 && paidAt >= dayStart)
                rows.push({
                  id: 'physical:' + document.id,
                  amount,
                  paidAt,
                  productName: text(data.lines[0]?.productName) || 'Pedido físico',
                  channel: text(data.channel) || 'Hub Commerce',
                });
            }
          }
          const previous = new Set(sources.get(kind)?.map((row) => row.id));
          sources.set(kind, rows);
          if (sources.size < (commerce ? 3 : 1)) return;
          setSales([...sources.values()].flat().sort((a, b) => b.paidAt - a.paidAt));
          setLoading(false);
          setUnavailable(false);
          if (initialized.current) {
            const addedSales = rows.filter((row) => !previous.has(row.id));
            if (addedSales.length) {
              pendingSales.current.push(...addedSales);
              if (groupTimer.current === null) {
                groupTimer.current = window.setTimeout(() => {
                  const group = pendingSales.current.splice(0);
                  groupTimer.current = null;
                  if (!group.length) return;
                  const latest = group.reduce((a, b) => (a.paidAt >= b.paidAt ? a : b));
                  setNotice({
                    id: `${latest.id}-${Date.now()}`,
                    count: group.length,
                    amount: group.reduce((sum, sale) => sum + sale.amount, 0),
                    productName: group.length === 1 ? latest.productName : 'Novas vendas',
                    channel: group.length === 1 ? latest.channel : 'Vários canais',
                    regionName: group.length === 1 ? latest.regionName : undefined,
                    regions: regionsOfSales(group),
                  });
                  if (dismissTimer.current !== null) window.clearTimeout(dismissTimer.current);
                  dismissTimer.current = window.setTimeout(() => setNotice(null), 6500);
                }, 1200);
              }
            }
          }
          initialized.current = true;
        },
        (error) => {
          failed = true;
          console.error('[InteractiveSalesGlobe] Não foi possível carregar as vendas do dia.', error);
          setSales([]);
          setLoading(false);
          setUnavailable(true);
        },
      );
    const unsubscribe = listen(todayPaidOrders, 'checkout');
    const stopCommerce = commerce
      ? listen(
          query(
            collection(db, 'organizations', orgId, 'ecommerce_orders'),
            where('paidAt', '>=', dayStart),
          ),
          'physical',
        )
      : undefined;
    const stopLegacy = commerce
      ? listen(query(collection(db, 'organizations', orgId, 'ecommerce_orders'), where('createdAt', '>=', dayStart)), 'legacy')
      : undefined;
    return () => {
      stopLegacy?.();
      unsubscribe();
      stopCommerce?.();
      pendingSales.current = [];
      if (groupTimer.current !== null) window.clearTimeout(groupTimer.current);
      if (dismissTimer.current !== null) window.clearTimeout(dismissTimer.current);
      groupTimer.current = null;
      dismissTimer.current = null;
    };
  }, [orgId, canReadSales, dayStart, commerce]);

  useEffect(
    () => () => {
      if (groupTimer.current !== null) window.clearTimeout(groupTimer.current);
      if (dismissTimer.current !== null) window.clearTimeout(dismissTimer.current);
    },
    [],
  );

  return { sales, notice, loading, unavailable, dayStart };
}
