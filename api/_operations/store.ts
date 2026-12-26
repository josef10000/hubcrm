import { db } from '../_utils/firebase.js';
import { connectionInputSchema, defaultPolicy, providerIds, type Agent, type Connection, type ConnectionInput, type Execution, type OperationsPolicy, type ProviderId } from '../../src/shared/operations/contracts.js';
import { openSecret, sealSecret } from './security.js';
import { record } from './errors.js';

export const orgRef = (orgId: string) => db.collection('organizations').doc(orgId);
export const connectionRef = (orgId: string, id: string) => orgRef(orgId).collection('operationConnections').doc(id);
export const agentRef = (orgId: string, id: string) => orgRef(orgId).collection('operationAgents').doc(id);
export const executionRef = (orgId: string, id: string) => orgRef(orgId).collection('operationExecutions').doc(id);
export const configRef = (orgId: string) => orgRef(orgId).collection('operations').doc('config');
export const runtimeRef = (orgId: string) => orgRef(orgId).collection('operations').doc('runtime');
export const gatewayRef = (orgId: string) => db.collection('operationsGateways').doc(orgId);
const secretRef = (orgId: string, provider: string) => db.collection('operationsSecrets').doc(`${orgId}__${provider}`);

export const providerLabels: Record<ProviderId, string> = {
  vps: 'VPS / Gateway', hermes: 'Hermes', 'opencode-go': 'OpenCode Go', evolution: 'WhatsApp / Evolution',
  auxiliary: 'Modelos e serviços auxiliares', github: 'GitHub', vercel: 'Vercel', n8n: 'n8n', telegram: 'Telegram',
};
export function defaultConnection(id: ProviderId): Connection {
  return { ...connectionInputSchema.parse({ id, label: providerLabels[id] }), status: 'not_configured', note: 'Aguardando configuração.', credentialConfigured: false };
}
export async function readConnections(orgId: string): Promise<Connection[]> {
  const listed = await orgRef(orgId).collection('operationConnections').get();
  const stored = new Map(listed.docs.map(snapshot => [snapshot.id, snapshot.data()]));
  return providerIds.map(id => ({ ...defaultConnection(id), ...stored.get(id), id } as Connection));
}
export async function readAgents(orgId: string): Promise<Agent[]> {
  const snapshot = await orgRef(orgId).collection('operationAgents').limit(80).get();
  return snapshot.docs.map(document => ({ ...document.data(), id: document.id } as Agent));
}
export async function readPolicy(orgId: string): Promise<OperationsPolicy> {
  return { ...defaultPolicy, ...record((await configRef(orgId).get()).data()?.policy) };
}
export async function readCredential(orgId: string, provider: string): Promise<string | undefined> {
  const sealed = (await secretRef(orgId, provider).get()).data()?.sealed;
  return typeof sealed === 'string' ? openSecret(sealed, `${orgId}:${provider}`) : undefined;
}
export async function writeCredential(orgId: string, provider: string, secret: string) {
  const sealed = sealSecret(secret, `${orgId}:${provider}`);
  await secretRef(orgId, provider).set({ sealed, updatedAtMs: Date.now() });
}
export function publicExecution(data: FirebaseFirestore.DocumentData, id: string): Execution {
  const fields = ['requestKey', 'title', 'instructions', 'agentId', 'kind', 'source', 'chatId', 'messageId', 'contextProductId', 'status', 'attempt', 'createdAtMs', 'updatedAtMs', 'authorizedAtMs', 'authorizedVersion', 'startedAtMs', 'finishedAtMs', 'resultText', 'errorCode', 'artifactLinks', 'reservedCents', 'actualCostCents', 'runModel', 'runProvider', 'inputTokens', 'outputTokens', 'costEstimated', 'parentExecutionId'];
  return { ...Object.fromEntries(fields.filter(key => data[key] !== undefined).map(key => [key, data[key]])), id } as Execution;
}
export function connectionPublic(data: ConnectionInput): Connection {
  return { ...data, status: !data.enabled ? 'disabled' : data.url || data.id === 'opencode-go' ? 'awaiting_server' : 'not_configured', note: !data.enabled ? 'Conexão desativada.' : 'Configuração salva. Aguarda um teste e o servidor.', credentialConfigured: false };
}
export async function audit(orgId: string, action: string, entityId = '', detail = '') {
  // Only controlled labels are passed here; never request payloads or provider bodies.
  await orgRef(orgId).collection('operationEvents').add({ action, entityId, detail, atMs: Date.now() });
}
