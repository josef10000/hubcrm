import { needsAuthorization, pilotFor } from '../../src/shared/operations/pilot.js';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { db } from '../_utils/firebase.js';
import {
  agentInputSchema, connectionInputSchema, defaultPolicy, executionInputSchema, OPERATIONS_CONTRACT_VERSION,
  policySchema, providerIdSchema, providerIds, type Agent, type OfficeAgentReference, type OperationsPulse, type OperationsSnapshot, type OperationsUsage, type Overview,
} from '../../src/shared/operations/contracts.js';
import { audit, agentRef, executionRef, configRef, connectionPublic, connectionRef, gatewayRef, orgRef, publicExecution, readAgents, readConnections, runtimeRef, writeCredential } from './store.js';
import { allowedHosts, checkedRemoteUrl, digest, encryptionReady } from './security.js';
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

const EXECUTION_LIMIT = 50;
const EVENT_LIMIT = 30;
// Sweep recent writes again to cover commits that finish after a poll begins.
const PULSE_OVERLAP_MS = 5_000;

function executionDocuments(orgId: string) {
  return orgRef(orgId).collection('operationExecutions');
}
function eventDocuments(orgId: string) {
  return orgRef(orgId).collection('operationEvents');
}
function publicEvents(snapshots: FirebaseFirestore.QueryDocumentSnapshot[]): NonNullable<Overview['events']> {
  return snapshots.map(snapshot => {
    const data = snapshot.data();
    return { id: snapshot.id, action: String(data.action || '').slice(0, 100), entityId: String(data.entityId || '').slice(0, 200),
      detail: String(data.detail || '').slice(0, 1000), atMs: number(data.atMs) };
  });
}
async function readUsage(orgId: string, buckets: ReturnType<typeof budgetBuckets>): Promise<OperationsUsage> {
  const usage = orgRef(orgId).collection('operationUsage');
  const [month, day] = await Promise.all([usage.doc(buckets.month).get(), usage.doc(buckets.day).get()]);
  return { agents: month.data()?.agents ?? {}, month: buckets.month.slice(6), day: buckets.day.slice(4), monthlySpentCents: number(month.data()?.spentCents), monthlyReservedCents: number(month.data()?.reservedCents),
    dailySpentCents: number(day.data()?.spentCents), dailyReservedCents: number(day.data()?.reservedCents) };
}

async function expirySummary(orgId: string, now: number) {
  if (!encryptionReady()) return undefined;
  try {
    const { root18 } = await import('./access18.js');
    const { infrastructureRef } = await import('./resolver181.js');
    const [vault, infra] = await db.getAll(root18(orgId), infrastructureRef(), {
      fieldMask: ['items', 'keys', 'entries'],
    });
    const due = (expires: number) => expires > now && expires <= now + 30 * 86400000;
    const state = vault.data();
    const services = Object.values(infra.data()?.entries || {}) as {
      blocked: boolean;
      active?: { expires: number };
    }[];
    return (
      (state?.items || []).filter((i: { enabled: boolean; expiresAt: number }) => i.enabled && due(i.expiresAt))
        .length +
      (state?.keys || []).filter((k: { revoked: boolean; expiresAt: number }) => !k.revoked && due(k.expiresAt))
        .length +
      services.filter((e) => !e.blocked && e.active && due(e.active.expires)).length
    );
  } catch {
    return undefined;
  }
}

export async function overview(orgId: string): Promise<OperationsSnapshot> {
  const now = Date.now();
  const [connections, agents, executions, config, runtime, office, usage, events, expiresSoon] = await Promise.all([
    readConnections(orgId), readAgents(orgId), executionDocuments(orgId).orderBy('createdAtMs', 'desc').limit(EXECUTION_LIMIT).get(),
    configRef(orgId).get(), runtimeRef(orgId).get(), orgRef(orgId).collection('agent_office').doc('config').get(),
    readUsage(orgId, budgetBuckets(now)), eventDocuments(orgId).orderBy('atMs', 'desc').limit(EVENT_LIMIT).get(), expirySummary(orgId,now),
  ]);
  return { readAtMs: now, connections, agents, executions: executions.docs.map(snapshot => publicExecution(snapshot.data(), snapshot.id)),
  policy: { ...defaultPolicy, ...record(config.data()?.policy) },
  usage,
  server: { expiresSoon, encryptionReady: encryptionReady(), allowedHostsConfigured: allowedHosts().length > 0, contractVersion: OPERATIONS_CONTRACT_VERSION },
  officeAgents: officeReferences(office.data()), runtime: runtime.exists ? runtime.data() as Overview['runtime'] : null,
  events: publicEvents(events.docs),
  };
}

/** Read only changes since the last overview or pulse. */
export async function operationsPulse(orgId: string, cursor: string | string[] | undefined): Promise<OperationsPulse> {
  const now = Date.now();
  const since = typeof cursor === 'string' && /^\d{13}$/.test(cursor) ? Number(cursor) : 0;
  if (since <= 0 || since > now || now - since > 10 * 60_000) return { reload: true };

  const recentBoundary = since - PULSE_OVERLAP_MS;
  const [runtime, executions, events] = await Promise.all([
    runtimeRef(orgId).get(),
    executionDocuments(orgId).where('updatedAtMs', '>=', recentBoundary).limit(EXECUTION_LIMIT).get(),
    eventDocuments(orgId).where('atMs', '>=', recentBoundary).limit(EVENT_LIMIT).get(),
  ]);
  // After a large burst use the full ordering instead of omitting any changes.
  if (executions.size >= EXECUTION_LIMIT || events.size >= EVENT_LIMIT) return { reload: true };
  const buckets = budgetBuckets(now);
  const usage = !executions.empty || budgetBuckets(since).day !== buckets.day ? await readUsage(orgId, buckets) : undefined;
  return { reload: false, readAtMs: now, runtime: runtime.exists ? runtime.data() as Overview['runtime'] ?? null : null,
    executions: executions.docs.map(snapshot => publicExecution(snapshot.data(), snapshot.id)),
    events: publicEvents(events.docs), ...(usage ? { usage } : {}) };
}

export async function ownerOperation(orgId: string, uid: string, op: string, body: Record<string, unknown>) {
  if (op === 'overview') return overview(orgId);
  if (op === 'shield') {
    const { shield } = await import('./shield.js');
    return shield(orgId,uid,body);
  }
  if (op === 'save-connection') {
    const input = parseInput(connectionInputSchema, body.connection);
    const remote = input.id === 'auxiliary' || input.id === 'evolution';
    if (remote && input.enabled && input.url) checkedRemoteUrl(input.url);
    const ref = connectionRef(orgId, input.id);
    const connection = await db.runTransaction(async transaction => {
      const previous = (await transaction.get(ref)).data();
      if (remote && previous?.credentialConfigured && input.url !== (previous.url ?? '')) {
        throw new OperationsError(409, 'credential_bound', 'Remova a credencial antes de mudar o endereço do serviço.');
      }
      const next = { ...connectionPublic(input), credentialConfigured: previous?.credentialConfigured === true, updatedAtMs: Date.now() };
      transaction.set(ref, next);
      return next;
    });
    await audit(orgId, 'connection_saved', input.id);
    return { connection };
  }
  if (op === 'save-agent') {
    const agent = parseInput(agentInputSchema, body.agent);
    await orgRef(orgId).collection('operationAgents').doc(agent.id).set({ ...agent, updatedAtMs: Date.now() });
    await audit(orgId, 'agent_saved', agent.id, 'Nível ' + pilotFor(agent).level + ' · ' + agent.tools.length + ' ferramentas');
    return { agent };
  }
  if (op === 'pause-operations' || op === 'resume-operations') {
    const paused = op === 'pause-operations';
    await db.runTransaction(async batch => {
      if (!paused && (await batch.get(configRef(orgId))).data()?.secretsEmergency) {
        throw new OperationsError(409, 'vault_locked', 'Libere a pausa no Hub Secrets antes de retomar.');
      }
      const now = Date.now();
      batch.set(configRef(orgId), { policy: { paused }, updatedAtMs: now, ...(paused ? { stoppedAtMs: now } : {}) }, { merge: true });
      batch.create(orgRef(orgId).collection('operationEvents').doc(), {
        action: paused ? 'operations_paused' : 'operations_resumed', entityId: 'policy', atMs: now, actor: uid,
      });
    });
    return { paused };
  }
  if (op === 'authorize-execution') {
    const id = safeId(body.executionId);
    return db.runTransaction(async transaction => {
      const ref = executionRef(orgId, id);
      const task = (await transaction.get(ref)).data();
      if (!task || !['queued', 'awaiting_connection'].includes(task.status)) {
        throw new OperationsError(409, 'not_pending', 'O pedido não está aguardando autorização.');
      }
      const agent = (await transaction.get(agentRef(orgId, task.agentId))).data() as Agent | undefined;
      if (!agent?.enabled || (task.contextProductId && task.createdByUid !== uid) || (task.source !== 'telegram' && !task.contextProductId && !needsAuthorization(agent)) || body.agentVersion !== (agent.updatedAtMs ?? 0) ||
        body.attempt !== task.attempt) {
        throw new OperationsError(409, 'stale_authorization', 'Atualize os dados e confira novamente a autorização.');
      }
      const now = Date.now();
      transaction.update(ref, { authorizedAtMs: now, authorizedVersion: agent.updatedAtMs ?? 0, authorizedBy: uid, updatedAtMs: now });
      transaction.create(orgRef(orgId).collection('operationEvents').doc(), {
        action: 'execution_authorized', entityId: id, actor: uid, detail: agent.id, atMs: now,
      });
      return { id };
    });
  }
  if (op === 'save-policy') {
    const policy = parseInput(policySchema, body.policy);
    await db.runTransaction(async transaction => {
      const ref = configRef(orgId);
      const snapshot = await transaction.get(ref);
      if ((snapshot.data()?.policy?.paused === true) !== policy.paused) {
        throw new OperationsError(409, 'pause_changed', 'Use o botão da central para pausar ou retomar. Atualize a tela antes de salvar.');
      }
      transaction.set(ref, { policy, updatedAtMs: Date.now() }, { merge: true });
    });
    await audit(orgId, 'policy_saved');
    return { policy };
  }
  if (op === 'create-execution') {
    const input = parseInput(executionInputSchema, body.request);
    if (input.source === 'whatsapp' || input.source === 'telegram') throw new OperationsError(403, 'gateway_required', 'Mensagens de WhatsApp ou Telegram devem chegar pelo gateway autenticado.');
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
