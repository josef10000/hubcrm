import { randomBytes } from 'node:crypto';
const allowed = new Set([
  'runtime-config',
  'claim',
  'tool',
  'heartbeat',
  'lease-state',
  'pending-deliveries',
  'webhook-event',
  'runtime-event',
  'result',
  'deliver',
  'worker-city-observe',
  'run',
]);
const ns = (ms) => String(BigInt(Math.trunc(ms)) * 1000000n);
const attr = (key, value) => ({ key, value: { stringValue: value } });
const scope = { name: 'hub.gateway' };
const resource = { attributes: [attr('service.name', 'hub-gateway')] };
export function envelopes(op, started, ended, status) {
  const name = allowed.has(op) ? op : 'other';
  const result = status >= 400 ? 'error' : 'ok';
  const attributes = [attr('operation', name), attr('result', result)];
  const spanId = randomBytes(8).toString('hex'),
    traceId = randomBytes(16).toString('hex');
  const timeUnixNano = ns(ended);
  const span = {
    traceId,
    spanId,
    name,
    kind: 3,
    startTimeUnixNano: ns(started),
    endTimeUnixNano: timeUnixNano,
    attributes,
    status: { code: result === 'error' ? 2 : 1 },
  };
  const record = {
    traceId,
    spanId,
    timeUnixNano,
    attributes,
    severityNumber: result === 'error' ? 17 : 9,
    body: { stringValue: 'hub.' + name + ' ' + result },
  };
  const metric = {
    name: 'hub_operation_duration',
    unit: 'ms',
    gauge: { dataPoints: [{ timeUnixNano, attributes, asDouble: Math.max(0, ended - started) }] },
  };
  return {
    logs: { resourceLogs: [{ resource, scopeLogs: [{ scope, logRecords: [record] }] }] },
    traces: { resourceSpans: [{ resource, scopeSpans: [{ scope, spans: [span] }] }] },
    metrics: { resourceMetrics: [{ resource, scopeMetrics: [{ scope, metrics: [metric] }] }] },
  };
}
let active = 0;
export function observe(enabled, op, start, status) {
  if (!enabled || active >= 6) return;
  active++;
  const bodies = envelopes(op, start, Date.now(), status);
  void Promise.allSettled(
    Object.entries(bodies).map(async ([route, payload]) => {
      const response = await fetch('http://collector:4318/v1/' + route, {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(2000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      await response.body?.cancel();
    }),
  ).finally(() => {
    active--;
  });
}
