import { useEffect, useRef, useState } from 'react';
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
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function text(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeSale(id: string, value: OrderRecord): GlobeSale | null {
  if (value.status !== 'paid') return null;
  const paidAt = typeof value.paidAt === 'number' ? value.paidAt : NaN;
  if (!Number.isFinite(paidAt)) return null;
  const regionLat = typeof value.regionLat === 'number' && value.regionLat >= -90 && value.regionLat <= 90
    ? value.regionLat : undefined;
  const regionLon = typeof value.regionLon === 'number' && value.regionLon >= -180 && value.regionLon <= 180
    ? value.regionLon : undefined;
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
      setDayStart(previous => previous === nextDayStart ? previous : nextDayStart);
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
    const unsubscribe = onSnapshot(todayPaidOrders, snapshot => {
      const currentSales = snapshot.docs
        .map(document => normalizeSale(document.id, document.data() as OrderRecord))
        .filter((sale): sale is GlobeSale => sale !== null);
      setSales(currentSales);
      setLoading(false);
      setUnavailable(false);

      if (initialized.current) {
        const addedSales = snapshot.docChanges()
          .filter(change => change.type === 'added')
          .map(change => normalizeSale(change.doc.id, change.doc.data() as OrderRecord))
          .filter((sale): sale is GlobeSale => sale !== null && sale.paidAt >= dayStart);
        if (addedSales.length) {
          pendingSales.current.push(...addedSales);
          if (groupTimer.current === null) {
            groupTimer.current = window.setTimeout(() => {
              const group = pendingSales.current.splice(0);
              groupTimer.current = null;
              if (!group.length) return;
              const latest = group.reduce((a, b) => a.paidAt >= b.paidAt ? a : b);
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
    }, error => {
      console.error('[InteractiveSalesGlobe] Não foi possível carregar as vendas do dia.', error);
      setSales([]);
      setLoading(false);
      setUnavailable(true);
    });
    return () => {
      unsubscribe();
      pendingSales.current = [];
      if (groupTimer.current !== null) window.clearTimeout(groupTimer.current);
      if (dismissTimer.current !== null) window.clearTimeout(dismissTimer.current);
      groupTimer.current = null;
      dismissTimer.current = null;
    };
  }, [orgId, canReadSales, dayStart]);

  useEffect(() => () => {
    if (groupTimer.current !== null) window.clearTimeout(groupTimer.current);
    if (dismissTimer.current !== null) window.clearTimeout(dismissTimer.current);
  }, []);

  return { sales, notice, loading, unavailable };
}
