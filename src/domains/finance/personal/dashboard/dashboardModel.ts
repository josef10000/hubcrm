import {
  getEntryMonth,
  monthOf,
  type BankAccount,
  type CardInvoice,
  type CreditCard,
  type LedgerEntry,
} from '../ledger';

export const widgetLabels = {
  balance: 'Saldo disponível',
  due: 'Próximos vencimentos',
  result: 'Resultado do mês',
  wallet: 'Carteira',
  investments: 'Investimentos',
  spending: 'Para onde foi o dinheiro',
} as const;

export type WidgetId = keyof typeof widgetLabels;
export const widgetSizes = ['compact', 'regular', 'large', 'wide'] as const;
export type WidgetSize = (typeof widgetSizes)[number];
export interface WidgetLayout {
  order: WidgetId[];
  hidden: WidgetId[];
  sizes: Record<WidgetId, WidgetSize>;
}

export const widgetIds = Object.keys(widgetLabels) as WidgetId[];
export const defaultLayout: WidgetLayout = {
  order: widgetIds,
  hidden: [],
  sizes: {
    balance: 'large',
    due: 'regular',
    result: 'compact',
    wallet: 'regular',
    investments: 'regular',
    spending: 'regular',
  },
};

function isWidgetId(value: unknown): value is WidgetId {
  return typeof value === 'string' && Object.hasOwn(widgetLabels, value);
}

export function readLayout(value?: Partial<WidgetLayout>): WidgetLayout {
  const order = new Set(Array.isArray(value?.order) ? value.order.filter(isWidgetId) : []);
  const hidden = Array.isArray(value?.hidden) ? value.hidden.filter(isWidgetId) : [];
  const sizes = { ...defaultLayout.sizes };
  for (const id of widgetIds) {
    order.add(id);
    const size = value?.sizes?.[id];
    if (size && widgetSizes.includes(size)) sizes[id] = size;
  }
  return { order: [...order], hidden: [...new Set(hidden)], sizes };
}

export function moveWidget(layout: WidgetLayout, id: WidgetId, index: number): WidgetLayout {
  const order = layout.order.filter((item) => item !== id);
  order.splice(index, 0, id);
  return { ...layout, order };
}

export type DueItem = { id: string; date: string; amount: number; name: string } & (
  { kind: 'entry'; entry: LedgerEntry } | { kind: 'invoice'; invoice: CardInvoice; card?: CreditCard }
);

export function getUpcoming(entries: LedgerEntry[], invoices: CardInvoice[], cards: CreditCard[]): DueItem[] {
  const cardById = new Map(cards.map((card) => [card.id, card]));
  const due: DueItem[] = [];
  for (const entry of entries) {
    if (entry.kind === 'expense' && entry.status === 'pending' && !entry.deletedAt) {
      due.push({
        id: 'entry:' + entry.id,
        kind: 'entry',
        entry,
        date: entry.date,
        amount: entry.amountCents,
        name: entry.description,
      });
    }
  }
  for (const invoice of invoices) {
    if (invoice.paidDate || invoice.totalCents <= 0) continue;
    const card = cardById.get(invoice.cardId);
    due.push({
      id: 'invoice:' + invoice.id,
      kind: 'invoice',
      invoice,
      card,
      date: invoice.dueDate,
      amount: invoice.totalCents,
      name: card?.name || 'Fatura de cartão',
    });
  }
  return due.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)).slice(0, 3);
}

export function isSpending(entry: LedgerEntry) {
  return entry.kind === 'expense' || entry.kind === 'purchase' || entry.kind === 'cardCredit';
}

export function getTopSpending(entries: LedgerEntry[], month: string) {
  const categories = new Map<string, number>();
  for (const entry of entries) {
    if (entry.deletedAt || !isSpending(entry) || getEntryMonth(entry) !== month) continue;
    const category = entry.category?.trim() ?? '';
    const amount = entry.kind === 'cardCredit' ? -entry.amountCents : entry.amountCents;
    categories.set(category, (categories.get(category) ?? 0) + amount);
  }
  return [...categories.entries()]
    .filter(([, amount]) => amount > 0)
    .sort(([a, first], [b, second]) => second - first || a.localeCompare(b, 'pt-BR'))
    .slice(0, 3);
}

export function getBalanceTrend(
  accounts: BankAccount[],
  entries: LedgerEntry[],
  date: string,
  balance: number,
) {
  const start = monthOf(date) + '-01';
  const days = Number(date.slice(8));
  const accountIds = new Set(accounts.map((account) => account.id));
  const changes = new Map<string, number>();
  for (const entry of entries) {
    if (entry.deletedAt || entry.status === 'pending' || entry.date < start || entry.date > date) continue;
    const fromActive = accountIds.has(entry.bankAccountId ?? '');
    const toActive = accountIds.has(entry.targetBankAccountId ?? '');
    let change = 0;
    if (entry.kind === 'transfer') {
      change = (Number(toActive) - Number(fromActive)) * entry.amountCents;
    } else if (fromActive) {
      if (entry.kind === 'income' || entry.kind === 'adjustment') change = entry.amountCents;
      if (entry.kind === 'expense' || entry.kind === 'invoicePayment') change = -entry.amountCents;
    }
    changes.set(entry.date, (changes.get(entry.date) ?? 0) + change);
  }
  const series: number[] = [];
  let cursor = balance;
  for (let day = days; day >= 1; day--) {
    series.unshift(cursor);
    cursor -= changes.get(start.slice(0, 8) + String(day).padStart(2, '0')) ?? 0;
  }
  return series.length ? [cursor, ...series] : [];
}

export function dailyOutlook(
  date: string,
  balance: number,
  accounts: BankAccount[],
  entries: LedgerEntry[],
  invoices: CardInvoice[],
) {
  const ids = new Set(accounts.map((a) => a.id));
  const changes = new Map<string, number>();
  function add(d: string, v: number) {
    changes.set(d, (changes.get(d) ?? 0) + v);
  }
  for (const e of entries) {
    if (e.deletedAt || e.date < date || (e.date === date && e.status === 'paid')) continue;
    if (e.kind === 'transfer' && e.targetBankAccountId && ids.has(e.targetBankAccountId))
      add(e.date, e.amountCents);
    if (!e.bankAccountId || !ids.has(e.bankAccountId)) continue;
    if (e.kind === 'income' || e.kind === 'adjustment') add(e.date, e.amountCents);
    if (e.kind === 'expense' || e.kind === 'invoicePayment' || e.kind === 'transfer')
      add(e.date, -e.amountCents);
  }
  for (const bill of invoices) if (!bill.paidDate && bill.totalCents > 0) add(bill.dueDate, -bill.totalCents);
  return Array.from({ length: 30 }, (_, n) => {
    const day = new Date(Date.parse(date) + 86400000 * n).toISOString().slice(0, 10);
    balance += changes.get(day) ?? 0;
    return { day, balance };
  });
}
