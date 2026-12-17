import { z } from 'zod';
import { db } from '../_utils/firebase.js';
import { normalizePhone, OPERATIONS_CONTRACT_VERSION, type HeartbeatInput } from '../../src/shared/operations/contracts.js';
import { OperationsError, parseInput, record, safeId } from './errors.js';
import { audit, connectionRef, gatewayRef, orgRef, readAgents, readConnections, readCredential, readPolicy, runtimeRef } from './store.js';
import { checkedRemoteUrl, matchesSecret } from './security.js';
import { createExecution } from './executions.js';
import { toolDescriptors } from './tools.js';

export async function verifyGateway(orgId: string, authorization: unknown) {
  const token = typeof authorization === 'string' ? /^Bearer (hubrt_[a-f0-9]{64})$/.exec(authorization)?.[1] : undefined;
  if (!token) throw new OperationsError(401, 'gateway_unauthorized', 'Credencial do gateway inválida.');
  const data = (await gatewayRef(orgId).get()).data();
  if (!data || data.orgId !== orgId || typeof data.tokenHash !== 'string' || !matchesSecret(token, data.tokenHash) ||
    typeof data.expiresAtMs !== 'number' || data.expiresAtMs <= Date.now() || data.revoked === true) {
    throw new OperationsError(401, 'gateway_unauthorized', 'Credencial do gateway inválida ou revogada.');
  }
}

export async function runtimeConfiguration(orgId: string) {
  const [agents, connections, policy] = await Promise.all([readAgents(orgId), readConnections(orgId), readPolicy(orgId)]);
  const credentials: Record<string, string> = {};
  for (const connection of connections) {
    if (!connection.enabled || !connection.credentialConfigured) continue;
    if (!['opencode-go', 'auxiliary', 'telegram', 'evolution'].includes(connection.id)) continue;
    if (connection.id === 'auxiliary' || connection.id === 'evolution') {
      try { checkedRemoteUrl(connection.url); } catch { continue; }
    }
    const secret = await readCredential(orgId, connection.id);
    if (secret) credentials[connection.id] = secret;
  }
  if (credentials.evolution) {
    const webhook = await readCredential(orgId, 'evolution-webhook');
    if (webhook) credentials['evolution-webhook'] = webhook;
  }
  return { contractVersion: OPERATIONS_CONTRACT_VERSION, agents, connections, policy, credentials, toolDescriptors };
}

/** Real service observations only. Task status is derived on the server, never supplied as decorative activity. */
export async function recordHeartbeat(orgId: string, heartbeat: HeartbeatInput) {
  const now = Date.now();
  const [agents, executions, office] = await Promise.all([
    readAgents(orgId), orgRef(orgId).collection('operationExecutions').where('status', 'in', ['running', 'awaiting_review']).limit(80).get(),
    orgRef(orgId).collection('agent_office').doc('config').get(),
  ]);
  const officeAgents = Array.isArray(office.data()?.agents) ? office.data()!.agents : [];
  const tasks = executions.docs.map(snapshot => ({ task:snapshot.data(), id:snapshot.id }))
    .sort((a,b)=>Number(b.task.status==='running')-Number(a.task.status==='running') || b.task.updatedAtMs-a.task.updatedAtMs);
  const observed = agents.filter(agent => agent.enabled).map((agent, index) => {
    const original = officeAgents.find((entry: unknown) => record(entry).id === (agent.officeAgentId || agent.id));
    const match = tasks.find(item => item.task.agentId === agent.id);
    const task = match?.task;
    const artifact = Array.isArray(task?.artifactLinks) && task.artifactLinks.find((link:unknown)=>{
      const url=record(link).url;
      return typeof url==='string' && /^\/(products|icp|funnels|ideas-studio)(?:[/?]|$)/.test(url) && !url.includes('\\');
    });
    const stepId = typeof task?.requestKey==='string' && /^mission\.[a-f0-9-]{36}$/i.test(task.requestKey) ? task.requestKey.slice(8) : '';
    const ready = heartbeat.services?.hermes?.status === 'ready';
    return { id: agent.officeAgentId || agent.id, name: agent.name.slice(0, 36), role: agent.role.slice(0, 48),
      floorId: agent.floorId || record(original).floorId || 'floor-main', areaId: agent.areaId || record(original).areaId || 'ops',
      color: typeof record(original).color === 'string' ? record(original).color : '#45c5d8',
      look: typeof record(original).look === 'number' ? record(original).look : index,
      status: !ready ? 'offline' : task?.status === 'running' ? 'working' : task?.status === 'awaiting_review' ? 'review' : 'idle',
      ...(match ? {taskPath:'/operations?executionId='+encodeURIComponent(match.id)} : {}),
      ...(stepId ? {stepId} : {}),
      ...(artifact ? {artifactPath:artifact.url} : {}),
      task: task ? String(task.title).slice(0, 120) : 'Disponível para receber uma tarefa',
      update: ready ? 'Atividade recebida do gateway real' : 'O Hermes não está disponível no gateway', walking: false, lastSeenAt: now };
  });
  const batch = db.batch();
  batch.set(runtimeRef(orgId), { ...heartbeat, lastSeenAtMs: now });
  batch.set(orgRef(orgId).collection('agent_office').doc('runtime'), { mode: 'live', updatedAt: now, agents: observed, events: [] }, {merge:true});
  await batch.commit();
  return { receivedAtMs: now };
}

const incomingSchema = z.object({
  instance: z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/), sender: z.string().max(40),
  messageId: z.string().min(1).max(200), text: z.string().trim().min(1).max(20_000),
  kind: z.enum(['coding', 'content', 'general']).optional(),
}).strict();

export async function incomingWhatsApp(orgId: string, value: unknown) {
  const input = parseInput(incomingSchema, value);
  const sender = normalizePhone(input.sender);
  const connection = (await connectionRef(orgId, 'evolution').get()).data();
  if (!sender || !connection?.enabled || connection.instance !== input.instance || !Array.isArray(connection.allowedNumbers) ||
    !connection.allowedNumbers.includes(sender) || typeof connection.agentId !== 'string' || !connection.agentId) {
    await audit(orgId, 'whatsapp_message_ignored', 'evolution', 'Origem ou rota não autorizada.');
    return { accepted: false, reason: 'sender_not_authorized' };
  }
  // Only an explicit command marks programming work. Untrusted content cannot claim a cheap coding plan for general use.
  const kind = /^\/codigo(?:\s|$)/i.test(input.text) ? 'coding' : 'general';
  const owner = (await gatewayRef(orgId).get()).data()?.createdByUid;
  if (typeof owner !== 'string') throw new OperationsError(409, 'gateway_owner_missing', 'Refaça o pareamento do gateway.');
  const execution = await createExecution(orgId, owner, { requestKey: `wa-${await import('node:crypto').then(module => module.createHash('sha256').update(`${input.instance}:${sender}:${input.messageId}`).digest('hex'))}`,
    title: input.text.slice(0, 160), instructions: input.text, agentId: connection.agentId, kind, source: 'whatsapp', messageId: input.messageId },
  { instance: input.instance, sender });
  return { accepted: true, execution };
}

const eventSchema = z.object({
  code: z.enum(['STT_NOT_CONFIGURED', 'STT_REQUEST_FAILED', 'DELIVERY_UNKNOWN', 'CREDENTIAL_UNAVAILABLE']),
  messageId: z.string().max(200).optional(), agentId: z.string().max(80).optional(), instance: z.string().max(80).optional(),
}).strict();
const eventLabels: Record<string, string> = {
  STT_NOT_CONFIGURED: 'Áudio recebido; configure o serviço de transcrição na VPS.',
  STT_REQUEST_FAILED: 'O serviço de transcrição não concluiu o processamento do áudio.',
  DELIVERY_UNKNOWN: 'O envio não teve confirmação. Confira o canal antes de tentar novamente.',
  CREDENTIAL_UNAVAILABLE: 'Uma credencial necessária não está disponível no gateway.',
};
export async function runtimeEvent(orgId: string, value: unknown) {
  const input = parseInput(eventSchema, value);
  await audit(orgId, input.code, input.agentId || input.instance || '', eventLabels[input.code]);
  return { received: true };
}

export async function acknowledgeDelivery(orgId: string, value: unknown) {
  const input = parseInput(z.object({ executionId: z.string().max(200), status: z.enum(['sent', 'failed', 'unknown']), messageId: z.string().max(200).optional() }).strict(), value);
  const id = safeId(input.executionId);
  const ref = orgRef(orgId).collection('operationExecutions').doc(id);
  await db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    const data = snapshot.data();
    if (!data || data.source !== 'whatsapp' || !['dispatched', input.status].includes(data.deliveryStatus)) {
      throw new OperationsError(409, 'delivery_state_invalid', 'Não há envio pendente de confirmação para essa execução.');
    }
    transaction.update(ref, { deliveryStatus: input.status, deliveryUpdatedAtMs: Date.now(), ...(input.messageId ? { deliveryMessageId: input.messageId } : {}) });
  });
  await audit(orgId, `whatsapp_delivery_${input.status}`, id);
  return { received: true };
}

export async function pendingDeliveries(orgId: string) {
  const config = orgRef(orgId).collection('operations').doc('config');
  return db.runTransaction(async transaction => {
    const candidates = await transaction.get(orgRef(orgId).collection('operationExecutions').where('deliveryStatus', '==', 'pending').limit(5));
    if (candidates.empty) return { deliveries: [] };
    const [policy, connection] = await Promise.all([transaction.get(config), transaction.get(connectionRef(orgId, 'evolution'))]);
    const evolution = connection.data();
    if (policy.data()?.policy?.paused || !evolution?.enabled || !evolution.autoReply) return { deliveries: [] };
    const deliveries: { executionId: string; instance: string; sender: string; messageId: string; text: string }[] = [];
    for (const snapshot of candidates.docs) {
      const data = snapshot.data();
      const origin = record(data.whatsapp);
      if (data.status !== 'completed' || data.source !== 'whatsapp' || origin.instance !== evolution.instance ||
        !Array.isArray(evolution.allowedNumbers) || !evolution.allowedNumbers.includes(origin.sender)) continue;
      transaction.update(snapshot.ref, { deliveryStatus: 'dispatched', deliveryUpdatedAtMs: Date.now() });
      deliveries.push({ executionId: snapshot.id, instance: String(origin.instance), sender: String(origin.sender),
        messageId: String(data.messageId || ''), text: String(data.resultText || '').slice(0, 4000) });
    }
    return { deliveries };
  });
}
