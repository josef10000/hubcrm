import { hostname } from 'node:os';
import { resolve } from 'node:path';

export const CONTRACT_VERSION = '1';
export const GATEWAY_VERSION = '1.0.0';
export const safeId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(value);

export function readConfig(env = process.env) {
  const hub = new URL(env.HUB_URL || 'https://configure-hub.invalid');
  const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(hub.hostname);
  if (hub.username || hub.password || hub.search || hub.hash || hub.pathname !== '/' ||
      (hub.protocol !== 'https:' && !(hub.protocol === 'http:' && loopback && env.HUB_ALLOW_INSECURE_LOOPBACK === 'true'))) {
    throw new Error('HUB_URL must be an HTTPS origin. HTTP is allowed only for explicit loopback development.');
  }
  if (!safeId(env.HUB_ORG_ID)) throw new Error('Configure HUB_ORG_ID.');
  if (!/^hubrt_[a-f0-9]{64}$/.test(env.HUB_GATEWAY_TOKEN || '')) throw new Error('Configure the pairing token from the Hub.');
  const cityToken=env.HUB_CITY_TOKEN||'';
  if(cityToken&&(!/^[a-zA-Z0-9_-]{32,128}$/.test(cityToken)||cityToken===env.HUB_GATEWAY_TOKEN)){
    throw new Error('HUB_CITY_TOKEN must be a dedicated URL-safe secret with 32 to 128 characters.');
  }
  const port = Number(env.PORT || 8787);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('PORT must be between 1024 and 65535.');
  const workerId = env.HUB_WORKER_ID || hostname().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80);
  if (!safeId(workerId)) throw new Error('Invalid HUB_WORKER_ID.');
  return {
    cityToken, hubUrl: hub.origin, orgId: env.HUB_ORG_ID, token: env.HUB_GATEWAY_TOKEN, workerId, port,
    limitsFile:env.HUB_AGENT_LIMITS_FILE||'',
    emitTelemetry:env.HUB_OTEL_ENABLED==='true',
    dataDir: resolve(env.HUB_DATA_DIR || './data'),
    pollMs: Math.min(120_000, Math.max(15_000, Number(env.HUB_POLL_MS) || 15_000)),
    hermesBin: env.HERMES_BIN || 'hermes',
    enableCodingTools: env.HUB_ENABLE_CODING_TOOLS === 'true',
    enableGrowthPublishing: env.HUB_ENABLE_GROWTH_PUBLISHING === 'true',
    enableTelegram: env.HUB_TELEGRAM_ENABLED === "true",
    telegramVoice: env.HUB_TELEGRAM_VOICE === "true",
    mediaHosts: (env.HUB_OPERATIONS_MEDIA_HOSTS || '').split(',').map(value => value.trim().toLowerCase()).filter(Boolean),
    stt: {
      baseUrl: env.HUB_STT_BASE_URL || '', key: env.HUB_STT_API_KEY || '', model: env.HUB_STT_MODEL || '',
      allowLoopback: env.HUB_STT_ALLOW_LOOPBACK === 'true',
    },
  };
}

/** Error logs intentionally contain neither upstream response bodies nor request material. */
export function safeLog(event, fields = {}) {
  const permitted = Object.fromEntries(Object.entries(fields).filter(([name]) => ['code', 'status', 'executionId', 'workerId'].includes(name)));
  console.log(JSON.stringify({ at: new Date().toISOString(), event, ...permitted }));
}

export function redactSecrets(text, credentials, token) {
  let value = String(text || '');
  for (const secret of [...Object.values(credentials || {}), token].filter(item => typeof item === 'string' && item.length >= 6)) {
    value = value.split(secret).join('[credential redacted]');
  }
  return value;
}
