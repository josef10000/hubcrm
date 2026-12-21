import type { CityData60 } from '../cityTypes60';

// Compare known totals only within the same organization and reporting period.
// Reconnecting, changing the catalog and disabling privacy must never create a sale.
export function commerceSignals() {
  let previous: CityData60 | undefined;
  let physicalUntil = 0,
    digitalUntil = 0,
    connectedUntil = 0;
  return (data: CityData60 | undefined, now: number) => {
    if (data !== previous) {
      if (data && previous && previous.period === data.period) {
        if (data.connected === true && !previous.connected) connectedUntil = now + 12000;
        if (data.sales !== undefined && previous.sales !== undefined && data.sales > previous.sales) {
          const before = new Map(previous.products.map((p) => [p.id, p.sales]));
          for (const p of data.products) {
            const prior = before.get(p.id);
            if (prior === undefined || p.sales === undefined || p.sales <= prior) continue;
            if (p.kind === 'physical') physicalUntil = now + 16000;
            if (['digital', 'saas', 'course'].includes(p.kind)) digitalUntil = now + 16000;
          }
        }
      } else {
        physicalUntil = digitalUntil = connectedUntil = 0;
      }
      previous = data;
    }
    return {
      dispatch: Math.max(0, physicalUntil - now),
      digital: now < digitalUntil,
      connected: now < connectedUntil,
    };
  };
}
