// A per-process cache for short-lived, server-only lookups. Failed requests are never cached.
export function expiringCache<T>(ttlMs: number, capacity: number) {
  const values = new Map<string, { value: Promise<T>; expires: number }>();

  return {
    get(key: string, load: () => Promise<T>): Promise<T> {
      const cached = values.get(key);
      if (cached && cached.expires > Date.now()) return cached.value;

      if (values.size >= capacity) {
        const oldest = values.keys().next().value;
        if (oldest !== undefined) values.delete(oldest);
      }
      const value = Promise.resolve().then(load);
      values.set(key, { value, expires: Number.POSITIVE_INFINITY });
      value.then(
        () => {
          if (values.get(key)?.value === value) values.set(key, { value, expires: Date.now() + ttlMs });
        },
        () => {
          if (values.get(key)?.value === value) values.delete(key);
        },
      );
      return value;
    },
    invalidate(key: string) {
      values.delete(key);
    },
  };
}
