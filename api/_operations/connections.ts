import { randomBytes } from 'node:crypto';
import type { Connection, ProviderId } from '../../src/shared/operations/contracts.js';
import { OperationsError, record } from './errors.js';
import { checkedRemoteUrl, remoteJson } from './security.js';
import { audit, connectionRef, defaultConnection, readCredential, writeCredential } from './store.js';

export function endpoint(base: string, suffix: string) { return `${base.replace(/\/+$/, '')}/${suffix.replace(/^\/+/, '')}`; }
function remoteError(status: number) {
  const message = status === 401 || status === 403 ? 'O serviço recusou a credencial. Confira a chave cadastrada.'
    : status === 404 ? 'O serviço ou a instância não foi encontrado. Confira o endereço e a versão.'
    : status === 429 ? 'O serviço pediu uma pausa. Aguarde antes de testar novamente.' : 'O serviço não concluiu a operação.';
  throw new OperationsError(status === 429 ? 429 : 502, 'provider_rejected', message);
}
export async function getConnection(orgId: string, id: ProviderId): Promise<Connection> {
  return { ...defaultConnection(id), ...(await connectionRef(orgId, id).get()).data(), id } as Connection;
}
async function evolutionRequest(orgId: string, suffix: string, body?: unknown) {
  const connection = await getConnection(orgId, 'evolution');
  if (!connection.enabled || !connection.url || !connection.instance) throw new OperationsError(409, 'connection_incomplete', 'Configure e ative a Evolution e informe a instância.');
  const key = await readCredential(orgId, 'evolution');
  if (!key) throw new OperationsError(409, 'credential_missing', 'Cadastre a chave da Evolution no servidor.');
  const result = await remoteJson(endpoint(connection.url, suffix), { headers: { apikey: key }, ...(body === undefined ? {} : { method: 'POST', body }) });
  if (result.status < 200 || result.status >= 300) remoteError(result.status);
  return record(result.body);
}

export async function testConnection(orgId: string, id: ProviderId) {
  const connection = await getConnection(orgId, id);
  if (!connection.enabled) throw new OperationsError(409, 'connection_disabled', 'Ative e salve a conexão antes de testar.');
  const checkedAt = Date.now();
  try {
    let status: Connection['status'] = 'configured';
    let note = 'Configuração salva. A ativação depende do serviço correspondente.';
    let version = '';
    if (id === 'vps' || id === 'hermes') {
      if (!connection.url) throw new OperationsError(409, 'server_missing', 'Informe o endereço HTTPS do gateway na VPS.');
      const result = await remoteJson(endpoint(connection.url, 'health'));
      if (result.status < 200 || result.status >= 300) remoteError(result.status);
      const body = record(result.body);
      if (body.service !== 'hub-operations-gateway' || body.contractVersion !== '1') throw new OperationsError(502, 'contract_mismatch', 'O serviço não usa o contrato de gateway esperado pelo Hub.');
      const hermes = record(record(body.services).hermes);
      const healthy = id === 'vps' || hermes.status === 'ready';
      status = healthy ? 'connected' : 'awaiting_server';
      note = healthy ? 'Serviço respondeu ao teste. O heartbeat informa a disponibilidade contínua.' : 'Gateway acessível; Hermes ainda não está pronto.';
      version = String(id === 'hermes' ? hermes.version || '' : body.contractVersion).slice(0, 100);
    } else if (id === 'telegram') {
      if (!connection.agentId || !connection.telegramUsers?.length) throw new OperationsError(409, 'route_missing', 'Escolha o agente e informe os IDs autorizados.');
      const token = await readCredential(orgId, id);
      if (!token || !/^[1-9]\d{0,15}:[A-Za-z0-9_-]{20,100}$/.test(token)) throw new OperationsError(409, 'credential_missing', 'Cadastre um token de bot válido.');
      const result = await remoteJson(`https://api.telegram.org/bot${token}/getMe`);
      const bot = record(record(result.body).result);
      if (result.status !== 200 || bot.is_bot !== true || String(bot.id) !== token.split(':')[0]) remoteError(result.status);
      note = 'Bot autenticado. A recepção depende do gateway habilitado na VPS.';
    } else if (id === 'evolution') {
      const body = await evolutionRequest(orgId, `instance/connectionState/${encodeURIComponent(connection.instance)}`);
      const state = String(record(body.instance).state || body.state || 'unknown');
      status = state === 'open' ? 'connected' : 'configured';
      note = state === 'open' ? 'WhatsApp conectado à instância.' : 'Evolution respondeu; o WhatsApp aguarda pareamento.';
    } else if (id === 'opencode-go') {
      const key = await readCredential(orgId, id);
      if (!key) throw new OperationsError(409, 'credential_missing', 'Cadastre a credencial do OpenCode Go.');
      const result = await remoteJson('https://opencode.ai/inference/go/v1/models', { headers: { Authorization: `Bearer ${key}` } });
      if (result.status < 200 || result.status >= 300) remoteError(result.status);
      if (!Array.isArray(record(result.body).data)) throw new OperationsError(502, 'provider_invalid', 'O provedor não retornou um catálogo válido.');
      // This endpoint may be public; it cannot prove that the token can perform inference.
      note = 'Catálogo acessível e chave cadastrada. A autenticação de inferência será confirmada pelo Hermes na primeira execução.';
    } else if (id === 'auxiliary') {
      if (!connection.url || !connection.model || !await readCredential(orgId, id)) throw new OperationsError(409, 'connection_incomplete', 'Informe endpoint, modelo e credencial do provedor auxiliar.');
      checkedRemoteUrl(connection.url);
      note = 'Endpoint autorizado, modelo e chave cadastrados. O serviço será validado na primeira execução real.';
    } else {
      note = 'Referência cadastrada. Este serviço requer seu adaptador de implantação antes de poder executar ações.';
    }
    await connectionRef(orgId, id).set({ status, note, lastCheckedAtMs: checkedAt, ...(version ? { version } : {}) }, { merge: true });
    await audit(orgId, 'connection_test', id, status);
    return { id, status, note, ...(version ? { version } : {}) };
  } catch (error) {
    const safe = error instanceof OperationsError ? error : new OperationsError(502, 'remote_unavailable', 'Não foi possível testar o serviço.');
    await connectionRef(orgId, id).set({ status: 'error', note: safe.message, lastCheckedAtMs: checkedAt }, { merge: true });
    throw safe;
  }
}

export async function connectEvolution(orgId: string) {
  const connection = await getConnection(orgId, 'evolution');
  const result = await evolutionRequest(orgId, `instance/connect/${encodeURIComponent(connection.instance)}`);
  const qr = record(result.qrcode);
  const base64 = typeof qr.base64 === 'string' ? qr.base64 : typeof result.base64 === 'string' ? result.base64 : '';
  const pairingCode = typeof result.pairingCode === 'string' ? result.pairingCode : typeof qr.pairingCode === 'string' ? qr.pairingCode : '';
  const safeImage = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(base64) && base64.length <= 200_000 ? base64 : undefined;
  await audit(orgId, 'evolution_pairing_requested', 'evolution');
  return { qrcode: { ...(safeImage ? { base64: safeImage } : {}), ...(pairingCode ? { pairingCode: pairingCode.slice(0, 50) } : {}) },
    state: String(record(result.instance).state || result.state || 'connecting').slice(0, 40) };
}

export async function configureEvolutionWebhook(orgId: string) {
  const [gateway, evolution] = await Promise.all([getConnection(orgId, 'vps'), getConnection(orgId, 'evolution')]);
  if (!gateway.enabled || !gateway.url) throw new OperationsError(409, 'gateway_missing', 'Configure o gateway da VPS primeiro.');
  const callback = endpoint(gateway.url, 'webhooks/evolution');
  checkedRemoteUrl(callback);
  let secret = await readCredential(orgId, 'evolution-webhook');
  if (!secret) {
    secret = randomBytes(32).toString('base64url');
    await writeCredential(orgId, 'evolution-webhook', secret);
  }
  await evolutionRequest(orgId, `webhook/set/${encodeURIComponent(evolution.instance)}`, {
    webhook: { enabled: true, url: callback, headers: { authorization: `Bearer ${secret}` },
      webhookByEvents: false, webhookBase64: false, events: ['MESSAGES_UPSERT', 'CONNECTION_UPDATE', 'QRCODE_UPDATED'] },
  });
  await audit(orgId, 'evolution_webhook_configured', 'evolution');
  return { configured: true, callback };
}
