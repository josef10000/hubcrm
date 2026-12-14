import type { GlobeSale } from '../hooks/useGlobeSales';
import { brDay } from '@/shared/intelligence';

export function replayDay(sales: GlobeSale[], day: string) {
  const rows = sales.filter(sale => Number.isFinite(sale.paidAt) && brDay(sale.paidAt) === day)
    .sort((a, b) => a.paidAt - b.paidAt || a.id.localeCompare(b.id));
  const regions = new Set<string>();
  const products = new Map<string, number>();
  const hours = Array<number>(24).fill(0);
  let cents = 0;
  const frames = rows.map(sale => {
    const lat = sale.regionLat, lon = sale.regionLon;
    const location = lat != null && lon != null ? { lat, lon } : undefined;
    if (sale.regionName) regions.add(sale.regionName);
    // Physical orders can bundle multiple products. Do not attribute their entire value to line one.
    if (!sale.id.startsWith('physical:') && sale.productName !== 'Produto digital') {
      products.set(sale.productName, (products.get(sale.productName) ?? 0) + 1);
    }
    const hour = new Date(sale.paidAt - 10_800_000).getUTCHours();
    hours[hour]++;
    cents += Math.round(sale.amount * 100);
    return { sale, location, cents, hour };
  });
  return { frames, hours, regions: regions.size, best: [...products].sort((a,b) => b[1] - a[1])[0], cents };
}
