// A single local record per unordered pair, credited only after sharing a pause.
export class Friends35 {
  private scope = '';
  private rows = new Map<string, { day: number; count: number }>();
  private pending = new Map<string, number>();
  meet(scope: string, a: string, b: string, time: number, now: number) {
    if (!scope || a === b) return 0;
    if (this.scope !== scope) {
      this.scope = scope;
      this.pending.clear();
      this.rows.clear();
      try {
        const stored = JSON.parse(localStorage.getItem(scope) || '[]');
        for (const [k, v] of stored.slice(-120))
          if (typeof k === 'string' && Number.isInteger(v.day) && Number.isInteger(v.count))
            this.rows.set(k, v);
      } catch {
        this.rows.clear();
      }
    }
    const key = JSON.stringify(a < b ? [a, b] : [b, a]);
    const day = Math.floor((now - 10800000) / 86400000);
    const row = this.rows.get(key);
    if (row && row.day >= day) return row.count;
    const first = this.pending.get(key);
    if (first === undefined || time < first || time - first > 20000) {
      if (this.pending.size >= 120) this.pending.clear();
      this.pending.set(key, time);
      return row?.count ?? 0;
    }
    if (time - first < 4000) return row?.count ?? 0;
    const count = Math.min(99, (row?.count ?? 0) + 1);
    this.rows.delete(key);
    this.rows.set(key, { day, count });
    if (this.rows.size > 120) this.rows.delete(this.rows.keys().next().value!);
    try {
      localStorage.setItem(scope, JSON.stringify([...this.rows]));
    } catch {
      /* session only */
    }
    return count;
  }
}
