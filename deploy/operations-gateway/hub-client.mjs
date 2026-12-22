import {breaker} from './controls17.mjs';
import {observe} from './telemetry17.mjs';
export class HubError extends Error {
  constructor(code, status) { super(code); this.code = code; this.status = status; }
}

export function createHubClient(config, request = fetch, action = 'operations') {
  const circuit=breaker()
  return async function hub(op, payload = {}) {
    const url = new URL('/api/system_handler', config.hubUrl);
    url.searchParams.set('action', action);
    url.searchParams.set('op', op);
    if(!circuit.begin(op))throw new HubError('HUB_COOLING_DOWN',503)
    const started=Date.now()
    let status=200
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const response = await request(url, {
        method: 'POST', redirect: 'error', signal: controller.signal,
        headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json', 'User-Agent': 'hub-operations-gateway/1.0' },
        body: JSON.stringify({ ...payload, orgId: config.orgId }),
      });
      if (!response.ok) throw new HubError(response.status === 401 || response.status === 403 ? 'HUB_AUTH_REJECTED' : 'HUB_REQUEST_REJECTED', response.status);
      const text = await response.text();
      if (text.length > 2_000_000) throw new HubError('HUB_RESPONSE_TOO_LARGE', 502);
      try { return JSON.parse(text); } catch { throw new HubError('HUB_RESPONSE_INVALID', 502); }
    } catch (error) {
      status=error instanceof HubError?error.status:502
      if (error instanceof HubError) throw error;
      throw new HubError('HUB_UNAVAILABLE', 502);
    } finally { clearTimeout(timer); circuit.end(op,status);observe(config.emitTelemetry,op,started,status) }
  };
}
