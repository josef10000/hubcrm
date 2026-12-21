import type { CommerceOrder, InventoryItem, StockLot } from './contracts';
import { productTotals } from './orderEconomics';

export const todaySP = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
export function expired(stock: Pick<InventoryItem, 'lots'>, today = todaySP()) {
  return (stock.lots ?? []).reduce((sum, l) => sum + (l.expires && l.expires < today ? l.quantity : 0), 0);
}
export function validateLayout(lots: StockLot[], slots: number, onHand: number) {
  const codes = new Set<string>();
  let sum = 0;
  if (!Number.isSafeInteger(slots) || slots < 0) throw new Error('Informe a capacidade em unidades inteiras.');
  for (const l of lots) {
    const key = l.code.trim().toUpperCase();
    if (!key || codes.has(key) || !Number.isSafeInteger(l.quantity) || l.quantity <= 0)
      throw new Error('Use lotes distintos com quantidades inteiras positivas.');
    if (
      l.expires &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(l.expires) ||
        !Number.isFinite(Date.parse(l.expires)) ||
        new Date(l.expires).toISOString().slice(0, 10) !== l.expires)
    )
      throw new Error('Confira a data de validade.');
    codes.add(key);
    sum += l.quantity;
  }
  if (sum > onHand) throw new Error('Os lotes excedem o estoque físico.');
}
export function consumeLots(
  stock: Pick<InventoryItem, 'lots' | 'onHand'>,
  qty: number,
  adjustment = false,
  today = todaySP(),
) {
  if (qty > stock.onHand - (adjustment ? 0 : expired(stock, today)))
    throw new Error('Saldo válido insuficiente. Confira os lotes vencidos.');
  const used: string[] = [];
  const lots = [...(stock.lots ?? [])]
    .sort((a, b) => (a.expires || '9999').localeCompare(b.expires || '9999'))
    .map((l) => {
      if (!adjustment && l.expires && l.expires < today) return l;
      const n = Math.min(qty, l.quantity);
      qty -= n;
      if (n) used.push(l.code + ' × ' + n);
      return { ...l, quantity: l.quantity - n };
    })
    .filter((l) => l.quantity);
  if (qty) used.push('Sem lote × ' + qty);
  return { lots, used };
}
export function abc(orders: CommerceOrder[]) {
  const rows = [...productTotals(orders)]
    .filter(([, r]) => r.revenue > 0)
    .sort((a, b) => b[1].revenue - a[1].revenue);
  const total = rows.reduce((sum, [, r]) => sum + r.revenue, 0);
  let sum = 0;
  return rows.map(([id, row]) => {
    const group = sum / total < 0.8 ? 'A' : sum / total < 0.95 ? 'B' : 'C';
    sum += row.revenue;
    return { id, ...row, group, share: row.revenue / total };
  });
}
