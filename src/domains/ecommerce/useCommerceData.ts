import { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query, startAfter, where, type QueryDocumentSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { CommerceData } from './contracts';

const collections = {
  orders: 'ecommerce_orders', products: 'ecommerce_products', inventory: 'ecommerce_inventory',
  movements: 'ecommerce_movements', purchases: 'ecommerce_purchases', suppliers: 'ecommerce_suppliers',
  channelSettings: 'ecommerce_channel_settings',
} satisfies Record<keyof CommerceData, string>;

const pageSize = 30;
type Scope = 'all' | 'page' | 'recent' | 'period' | 'off';
type Stream<K extends keyof CommerceData> = {
  key: string;
  rows: CommerceData[K];
  error?: string;
  next?: QueryDocumentSnapshot;
  cached?: boolean;
};

function useRows<K extends keyof CommerceData>(
  org: string, name: K, retry: number, scope: Scope,
  cursor?: QueryDocumentSnapshot, from?: number, until?: number,
) {
  const key = JSON.stringify([org, name, retry, scope, cursor?.id, from, until]);
  const [state, setState] = useState<Stream<K>>();
  useEffect(() => {
    if (!org || scope === 'off') {
      setState(undefined);
      return;
    }
    const ref = collection(db, 'organizations', org, collections[name]);
    const date = orderBy('createdAt', 'desc');
    const source = scope === 'page'
      ? query(ref, date, ...(cursor ? [startAfter(cursor)] : []), limit(pageSize + 1))
      : scope === 'period'
        ? query(ref, where('createdAt', '>=', from), where('createdAt', '<', until), date)
        : scope === 'recent' ? query(ref, date, limit(10))
          : name === 'inventory' || name === 'channelSettings' ? ref : query(ref, date);
    return onSnapshot(source, { includeMetadataChanges: true }, snapshot => {
      const docs = scope === 'page' ? snapshot.docs.slice(0, pageSize) : snapshot.docs;
      const rows = docs.map(doc => ({ ...doc.data(), id: doc.id })) as CommerceData[K];
      setState({ key, rows, cached: snapshot.metadata.fromCache,
        next: scope === 'page' && snapshot.size > pageSize ? docs[pageSize - 1] : undefined });
    }, error => setState({ key, rows: [] as CommerceData[K], error:
      error.code === 'permission-denied' ? 'Sem permissão para consultar estes dados.'
        : 'Não foi possível carregar os dados da loja. Confira sua conexão.' }));
  }, [org, name, retry, scope, cursor, from, until, key]);
  return scope === 'off' || !org ? { rows: [] as CommerceData[K], key } as Stream<K>
    : state?.key === key ? state : undefined;
}

function midnight() {
  return new Date().setHours(0, 0, 0, 0);
}

export function useCommerceData(org: string, tab: string, forecast=false) {
  const [retry, setRetry] = useState(0);
  const [day, setDay] = useState(midnight);
  const [days, setDays] = useState(30);
  const [pages, setPages] = useState<QueryDocumentSnapshot[]>([]);
  const [offline, setOffline] = useState(!navigator.onLine);
  useEffect(() => {
    const refresh = () => {
      setDay(midnight());
      setOffline(!navigator.onLine);
    };
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener('online', refresh);
    window.addEventListener('offline', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('online', refresh);
      window.removeEventListener('offline', refresh);
    };
  }, []);
  const cursor = pages.at(-1);
  const report = (tab==='inventory' && forecast) || tab === 'pricing' || tab === 'connectors';
  const period = tab === 'today' || report;
  const from = new Date(day);
  const until = new Date(day);
  from.setDate(from.getDate() - (report ? days - 1 : 0));
  until.setDate(until.getDate() + 1);

  const products = useRows(org, 'products', retry, 'all');
  const inventory = useRows(org, 'inventory', retry, 'all');
  const suppliers = useRows(org, 'suppliers', retry, 'all');
  const settings = useRows(org, 'channelSettings', retry, tab === 'pricing' ? 'all' : 'off');
  const movements = useRows(org, 'movements', retry, tab === 'inventory' ? 'recent' : 'off');
  const purchases = useRows(org, 'purchases', retry, tab === 'purchases' ? 'page' : tab === 'inventory' && forecast ? 'period' : 'off', tab === 'purchases' ? cursor : undefined, period ? +from : undefined, period ? +until : undefined);
  const orders = useRows(org, 'orders', retry, tab === 'orders' ? 'page' : period ? 'period' : 'off',
    tab === 'orders' ? cursor : undefined, period ? +from : undefined, period ? +until : undefined);

  const streams = [products, inventory, suppliers, settings, movements, purchases, orders];
  const error = streams.find(stream => stream?.error)?.error;
  const waiting = streams.some(stream => !stream || stream.cached);
  const next = tab === 'orders' ? orders?.next : purchases?.next;
  const data: CommerceData = {
    products: products?.rows ?? [], inventory: inventory?.rows ?? [], suppliers: suppliers?.rows ?? [],
    channelSettings: settings?.rows ?? [], movements: movements?.rows ?? [], purchases: purchases?.rows ?? [],
    orders: orders?.rows ?? [],
  };
  return {
    data, error, waiting, offline, days, setDays, report, retry: () => setRetry(i => i + 1),
    page: pages.length + 1, reset: () => setPages([]),
    back: () => setPages(old => old.slice(0, -1)),
    forward: next ? () => setPages(old => [...old, next]) : undefined,
  };
}
