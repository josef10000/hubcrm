import { readFileSync } from 'node:fs';
import { safeId } from './config.mjs';

export function readLimits(path, orgId) {
  const limits = new Map();
  if (!path) return limits;
  const text = readFileSync(path, 'utf8');
  if (Buffer.byteLength(text) > 65536) throw Error('LIMITS_SIZE');
  const data = JSON.parse(text);
  if (
    data.version !== 1 ||
    !safeId(orgId) ||
    data.orgId !== orgId ||
    !Array.isArray(data.limits) ||
    data.limits.length > 250
  )
    throw Error('LIMITS_SCOPE');
  const within = (value, low, high) => Number.isInteger(value) && value >= low && value <= high;
  for (const row of data.limits) {
    if (
      !row ||
      !safeId(row.agentId) ||
      limits.has(row.agentId) ||
      !within(row.tools, 0, 250) ||
      !within(row.minutes, 1, 60) ||
      !within(row.parallel, 1, 5)
    )
      throw Error('LIMITS_INVALID');
    limits.set(row.agentId, { minutes: row.minutes, tools: row.tools, parallel: row.parallel });
  }
  return limits;
}
// Logical breaker per operation. Never replay a request: mutations can have side effects.
export function breaker(clock = Date.now) {
  const buckets = new Map();
  return {
    begin(key) {
      const row = buckets.get(key);
      if (!row) return true;
      if (clock() < row.until || row.probing) return false;
      if (row.failures >= 3) row.probing = true;
      return true;
    },
    end(key, status) {
      if (status !== 429 && status < 500) {
        buckets.delete(key);
        return;
      }
      const failures = Math.min(7, (buckets.get(key)?.failures ?? 0) + 1);
      buckets.set(key, {
        failures,
        probing: false,
        until: failures < 3 ? 0 : clock() + Math.min(120000, 15000 * 2 ** (failures - 3)),
      });
    },
  };
}
// Active tasks remain under the normal lease check while waiting for an agent slot.
export function seats() {
  const slots = new Map();
  return function enter(id, max, signal) {
    signal.throwIfAborted();
    const q = slots.get(id) ?? { taken: 0, waiting: [] };
    slots.set(id, q);
    return new Promise((resolve, reject) => {
      function abort() {
        const i = q.waiting.indexOf(accept);
        if (i >= 0) q.waiting.splice(i, 1);
        reject(signal.reason);
      }
      function accept() {
        signal.removeEventListener('abort', abort);
        q.taken++;
        let released = false;
        resolve(() => {
          if (released) return;
          released = true;
          q.taken--;
          q.waiting.shift()?.();
          if (!q.taken && !q.waiting.length) slots.delete(id);
        });
      }
      if (q.taken < max) accept();
      else {
        q.waiting.push(accept);
        signal.addEventListener('abort', abort, { once: true });
      }
    });
  };
}
