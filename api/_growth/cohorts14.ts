// Keep identity in request-local memory only. Never send buyer identifiers to the client.
export function buyersInWindow() {
  const buyers = new Map<string, { first: number; orders: number; cents: number }>();
  let orders = 0,
    identified = 0;
  return {
    add(source: string, id: unknown, at: number, cents: number) {
      if (cents <= 0) return;
      orders++;
      if (typeof id !== 'string' || !id.trim() || ['guest', 'anonymous'].includes(id.trim().toLowerCase()))
        return;
      identified++;
      const key = source + ':' + id.trim();
      const item = buyers.get(key) ?? { first: at, orders: 0, cents: 0 };
      item.first = Math.min(item.first, at);
      item.orders++;
      item.cents += cents;
      buyers.set(key, item);
    },
    summary() {
      const months = new Map<string, { month: string; people: number; repeat: number; cents: number }>();
      for (const item of buyers.values()) {
        const month = new Date(item.first - 10800000).toISOString().slice(0, 7);
        const group = months.get(month) ?? { month, people: 0, repeat: 0, cents: 0 };
        group.people++;
        if (item.orders > 1) group.repeat++;
        group.cents += item.cents;
        months.set(month, group);
      }
      return {
        orders,
        identified,
        months: [...months.values()].sort((a, b) => a.month.localeCompare(b.month)),
      };
    },
  };
}
