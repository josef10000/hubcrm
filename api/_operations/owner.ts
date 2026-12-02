import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { db } from '../_utils/firebase.js';
import {
  agentInputSchema, connectionInputSchema, defaultPolicy, executionInputSchema, OPERATIONS_CONTRACT_VERSION,
  policySchema, providerIdSchema, providerIds, type Agent, type OfficeAgentReference, type Overview,
} from '../../src/shared/operations/contracts.js';
import { audit, configRef, connectionPublic, connectionRef, gatewayRef, orgRef, publicExecution, readAgents, readConnections, runtimeRef, writeCredential } from './store.js';
import { allowedHosts, digest, encryptionReady } from './security.js';
import { OperationsError, parseInput, record, safeId } from './errors.js';
import { budgetBuckets, changeExecution, createExecution } from './executions.js';
import { configureEvolutionWebhook, connectEvolution, testConnection } from './connections.js';

const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? value : 0;
function officeReferences(data: unknown): OfficeAgentReference[] {
  return (Array.isArray(record(data).agents) ? record(data).agents as unknown[] : []).slice(0, 80).flatMap(value => {
    const item = record(value);
    if (typeof item.id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(item.id)) return [];
    return [{ id: item.id, name: String(item.name || 'Agente').slice(0, 80), role: String(item.role || 'Agente').slice(0, 120),
      ...(typeof item.floorId === 'string' ? { floorId: item.floorId } : {}), ...(typeof item.areaId === 'string' ? { areaId: item.areaId } : {}) }];
  });
}

export async function overview(orgId: string): Promise<Overview> {
  const now = Date.now();
  const buckets = budgetBuckets(now);
  const [connections, agents, executions, config, runtime, office, month, day, events] = await Promise.all([
    readConnections(orgId), readAgents(orgId), orgRef(orgId).collection('operationExecutions').orderBy('createdAtMs', 'desc').limit(50).get(),
    configRef(orgId).get(), runtimeRef(orgId).get(), orgRef(orgId).collection('agent_office').doc('config').get(),
    orgRef(orgId).collection('operationUsage').doc(buckets.month).get(), orgRef(orgId).collection('operationUsage').doc(buckets.day).get(),
    orgRef(orgId).collection('operationEvents').orderBy('atMs', 'desc').limit(30).get(),
  ]);
  return { connections: connections.map(connection => {
    if (['vps', 'hermes'].includes(connection.id) && connection.status === 'connected' &&
      number(runtime.data()?.lastSeenAtMs) < now - 120_000) {
      return { ...connection, status: 'awaiting_server', note: 'Sem heartbeat recente do gateway. Teste ou reconecte o serviço.' };
    }
    return connection;
  }), agents, executions: executions.docs.map(snapshot => publicExecution(snapshot.data(), snapshot.id)),
  policy: { ...defaultPolicy, ...record(config.data()?.policy) },
  usage: { month: buckets.month.slice(6), day: buckets.day.slice(4), monthlySpentCents: number(month.data()?.spentCents), monthlyReservedCents: number(month.data()?.reservedCents),
    dailySpentCents: number(day.data()?.spentCents), dailyReservedCents: number(day.data()?.reservedCents) },
  server: { encryptionReady: encryptionReady(), allowedHostsConfigured: allowedHosts().length > 0, contractVersion: OPERATIONS_CONTRACT_VERSION },
  officeAgents: officeReferences(office.data()), runtime: runtime.exists ? runtime.data() as Overview['runtime'] : null,
  events: events.docs.map(snapshot => ({ id: snapshot.id, action: String(snapshot.data().action || '').slice(0, 100),
    entityId: String(snapshot.data().entityId || '').slice(0, 200), detail: String(snapshot.data().detail || '').slice(0, 1000), atMs: number(snapshot.data().atMs) })),
  };
}

export async function ownerOperation(orgId: string, uid: string, op: string, body: Record<string, unknown>) {
  if (op === 'overview') return overview(orgId);
  if (op === 'save-connection') {
    const input = parseInput(connectionInputSchema, body.connection);
    const previous = (await connectionRef(orgId, input.id).get()).data();
    // Server-derived readiness never comes from an arbitrary public metadata field.
    const connection = { ...connectionPublic(input), credentialConfigured: previous?.credentialConfigured === true, updatedAtMs: Date.now() };
    await connectionRef(orgId, input.id).set(connection);
    await audit(orgId, 'connection_saved', input.id);
    return { connection };
  }
  if (op === 'save-agent') {
    const agent = parseInput(agentInputSchema, body.agent);
    await orgRef(orgId).collection('operationAgents').doc(agent.id).set({ ...agent, updatedAtMs: Date.now() });
    await audit(orgId, 'agent_saved', agent.id);
    return { agent };
  }
  if (op === 'save-policy') {
    const policy = parseInput(policySchema, body.policy);
    await configRef(orgId).set({ policy, updatedAtMs: Date.now() }, { merge: true });
    await audit(orgId, 'policy_saved');
    return { policy };
  }
  if (op === 'create-execution') {
    const input = parseInput(executionInputSchema, body.request);
    if (input.source === 'whatsapp') throw new OperationsError(403, 'gateway_required', 'Mensagens de WhatsApp devem chegar pelo gateway autenticado.');
    return { execution: await createExecution(orgId, uid, input) };
  }
  if (op === 'execution-action') {
    const id = safeId(body.executionId);
    const action = typeof body.action === 'string' ? body.action : '';
    const result = await changeExecution(orgId, id, action);
    await audit(orgId, `execution_${action}`, id);
    return result;
  }
  if (op === 'store-secret') {
    const id = parseInput(providerIdSchema, body.connectionId);
    const secret = parseInput(z.string().trim().min(8).max(8000), body.secret);
    await writeCredential(orgId, id, secret);
    await connectionRef(orgId, id).set({ credentialConfigured: true, status: 'awaiting_server', note: 'Credencial protegida cadastrada. Teste a conexão.', updatedAtMs: Date.now() }, { merge: true });
    await audit(orgId, 'credential_rotated', id);
    return { configured: true };
  }
  if (op === 'delete-secret') {
    const id = parseInput(providerIdSchema, body.connectionId);
    await db.collection('operationsSecrets').doc(`${orgId}__${id}`).delete();
    await connectionRef(orgId, id).set({ credentialConfigured: false, status: 'not_configured', note: 'Credencial removida.' }, { merge: true });
    await audit(orgId, 'credential_removed', id);
    return { removed: true };
  }
  if (op === 'pairing-token') {
    const token = `hubrt_${randomBytes(32).toString('hex')}`;
    const expiresAtMs = Date.now() + 60 * 24 * 60 * 60 * 1000;
    await gatewayRef(orgId).set({ orgId, tokenHash: digest(token), createdByUid: uid, createdAtMs: Date.now(), expiresAtMs, revoked: false });
    await audit(orgId, 'gateway_token_rotated', 'vps');
    return { token, expiresAtMs };
  }
  if (op === 'revoke-gateway') {
    await gatewayRef(orgId).set({ revoked: true }, { merge: true });
    await audit(orgId, 'gateway_revoked', 'vps');
    return { revoked: true };
  }
  if (op === 'test-connection') return testConnection(orgId, parseInput(providerIdSchema, body.connectionId));
  if (op === 'evolution-connect') return connectEvolution(orgId);
  if (op === 'evolution-webhook') return configureEvolutionWebhook(orgId);
  if (op === 'import-office-agents') {
    const office = (await orgRef(orgId).collection('agent_office').doc('config').get()).data();
    const references = officeReferences(office);
    const existing = new Set((await readAgents(orgId)).map(agent => agent.id));
    const batch = db.batch();
    let imported = 0;
    for (const reference of references) {
      if (existing.has(reference.id)) continue;
      const parsed = agentInputSchema.safeParse({ ...reference, officeAgentId: reference.id, instructions: '', tools: [], enabled: false, provider: 'opencode-go', model: '' });
      if (!parsed.success) continue;
      batch.create(orgRef(orgId).collection('operationAgents').doc(reference.id), { ...parsed.data, updatedAtMs: Date.now() });
      imported++;
    }
    if (imported) await batch.commit();
    await audit(orgId, 'office_agents_imported', '', String(imported));
    return { imported };
  }
  throw new OperationsError(404, 'operation_not_found', 'Operação não encontrada.');
}
