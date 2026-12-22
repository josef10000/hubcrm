import type { Audit, Physical, Ledger } from '../../src/shared/products/productAudit.js';
type Row = Record<string, unknown>;
const clean = (s: unknown) => (typeof s === 'string' ? s.trim().slice(0, 160) : '');
const list = (s: unknown): Row[] => (Array.isArray(s) ? s.filter((x) => x && typeof x === 'object') : []);
const amount = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
export function aggregate({
  at,
  partial,
  products,
  orders,
  transactions,
  clients,
}: {
  at: number;
  partial: boolean;
  products: Row[];
  orders: Row[];
  transactions: Row[];
  clients: Row[];
}): Audit {
  const physical = new Map<string, Physical>(),
    ledger = new Map<string, Ledger>();
  let missingLines = 0;
  for (const item of products) {
    const variants = list(item.variants),
      maps = list(item.channelMappings);
    const id = clean(item.id);
    physical.set(id, {
      id,
      name: clean(item.name),
      category: clean(item.category),
      status: clean(item.status),
      variants: variants.length,
      missingCosts:
        item.salesModel === 'affiliate'
          ? 0
          : variants.filter((v) => !amount(v.costCents) || !v.costCents).length,
      conflicts: maps.filter((m) => ['error', 'price_conflict', 'stock_conflict'].includes(clean(m.syncState)))
        .length,
      channels: [],
      supplier: clean(item.supplierId),
      updated: Number(item.updatedAt) || 0,
      units: 0,
      gross: 0,
      cost: 0,
      unknownCost: false,
    });
  }
  for (const order of orders) {
    if (!['paid', 'picking', 'shipped', 'delivered'].includes(clean(order.status))) continue;
    const lines = list(order.lines);
    if (!lines.length) missingLines++;
    for (const line of lines) {
      const p = physical.get(clean(line.productId)),
        qty = Number(line.qty);
      if (
        !p ||
        !amount(line.qty) ||
        !qty ||
        !amount(line.unitPriceCents) ||
        !Number.isSafeInteger(qty * Number(line.unitPriceCents))
      ) {
        missingLines++;
        continue;
      }
      p.units += qty;
      p.gross += qty * Number(line.unitPriceCents);
      if (
        !amount(line.unitCostCents) ||
        !line.unitCostCents ||
        !Number.isSafeInteger(qty * Number(line.unitCostCents))
      )
        p.unknownCost = true;
      else p.cost += qty * Number(line.unitCostCents);
      const channel = clean(order.channel) || 'Sem canal';
      if (!p.channels.includes(channel)) p.channels.push(channel);
    }
  }
  for (const t of transactions) {
    const id = clean(t.offerId),
      cents = Math.round(Number(t.amount) * 100);
    if (!id || t.status !== 'PAID' || !amount(cents) || !['INCOME', 'EXPENSE'].includes(clean(t.type)))
      continue;
    const row = ledger.get(id) ?? { id, income: 0, expenses: 0, entries: 0 };
    row[t.type === 'INCOME' ? 'income' : 'expenses'] += cents;
    row.entries++;
    ledger.set(id, row);
  }
  const seen = new Map<string, string[]>();
  for (const c of clients) {
    const phone = clean(c.whatsapp).replace(/\D/g, ''),
      email = clean(c.email).toLowerCase();
    for (const key of [
      phone.length >= 10 ? 'Telefone:' + phone : '',
      email.includes('@') ? 'Email:' + email : '',
    ]) {
      if (!key) continue;
      const names = seen.get(key) ?? [];
      names.push(clean(c.name) || 'Sem nome');
      seen.set(key, names);
    }
  }
  return {
    at,
    partial,
    physical: [...physical.values()],
    ledger: [...ledger.values()],
    clients: clients.length,
    missingLines,
    duplicates: [...seen]
      .filter(([, names]) => names.length > 1)
      .map(([key, names]) => ({ by: key.split(':')[0], names })),
  };
}
