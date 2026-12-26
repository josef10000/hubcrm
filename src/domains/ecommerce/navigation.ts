import {
  Activity,
  ArrowDownToLine,
  Boxes,
  CircleDollarSign,
  ImagePlus,
  Package,
  ShoppingBag,
  Truck,
  Cable,
  Store,
} from 'lucide-react';
export type Tab =
  | 'today'
  | 'catalog'
  | 'storefront'
  | 'inventory'
  | 'purchases'
  | 'orders'
  | 'suppliers'
  | 'pricing'
  | 'stores'
  | 'connectors';
export const tabs: { id: Tab; label: string; icon: typeof Package }[] = [
  { id: 'today', label: 'Hoje', icon: Activity },
  { id: 'catalog', label: 'Catálogo', icon: Package },
  { id: 'storefront', label: 'Vitrine', icon: ImagePlus },
  { id: 'inventory', label: 'Estoque', icon: Boxes },
  { id: 'purchases', label: 'Compras', icon: ArrowDownToLine },
  { id: 'orders', label: 'Pedidos', icon: ShoppingBag },
  { id: 'suppliers', label: 'Fornecedores', icon: Truck },
  { id: 'pricing', label: 'Precificação', icon: CircleDollarSign },
  { id: 'stores', label: 'Lojas', icon: Store },
  { id: 'connectors', label: 'Canais e APIs', icon: Cable },
];
const groups: Record<Tab, string> = {
  today: 'Operação',
  orders: 'Operação',
  purchases: 'Operação',
  catalog: 'Produtos',
  storefront: 'Produtos',
  pricing: 'Produtos',
  inventory: 'Logística',
  suppliers: 'Logística',
  stores: 'Comercial',
  connectors: 'Comercial',
};
export const sections = tabs.map((t) => ({ ...t, group: groups[t.id] }));
