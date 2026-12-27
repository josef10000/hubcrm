import type { Agent } from '../../src/shared/operations/contracts.js';
import { allowsTool, pilotFor, pilotGate } from '../../src/shared/operations/pilot.js';
import { createHash, timingSafeEqual } from 'node:crypto';
import { db } from '../_utils/firebase.js';
import { readSummary, isSummary } from './toolingRead.js';
import { prepareToolMutation } from './toolingDrafts.js';
import { prepareDelegation, readRelatedExecution } from './toolingDelegation.js';
import { OperationToolError } from './toolingErrors.js';
import { toolArgumentSchemas, toolDescriptors, type DomainToolName } from './toolingSchemas.js';

export { toolDescriptors, OperationToolError };
export interface OperationToolContext {
  orgId: string;
  executionId: string;
  agentId: string;
  leaseToken: string;
  toolName: string;
  args: unknown;
  idempotencyKey: string;
}
export interface OperationToolResult {
  artifact?: { id: string; kind: string; label: string; url: string };
  noteId?: string;
  text?: string;
  execution?: Record<string, unknown>;
  replayed: boolean;
}
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
const safeId = /^[a-zA-Z0-9_-]{1,100}$/;
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value).filter(([, item]) => item !== undefined).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`).join(',')}}`;
  return JSON.stringify(value) ?? 'null';
}
function leaseMatches(expected: unknown, token: string): boolean {
  return typeof expected === 'string' && /^[a-f0-9]{64}$/.test(expected) && timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(hash(token), 'hex'));
}

/** One transaction fences cancellation/revocation/lease expiry with the domain write and idempotency receipt. */
export async function executeOperationTool(ctx: OperationToolContext): Promise<OperationToolResult> {
  if (![ctx.orgId, ctx.executionId, ctx.agentId].every(value => typeof value === 'string' && safeId.test(value)) ||
      typeof ctx.idempotencyKey !== 'string' || !/^[a-zA-Z0-9_.:-]{1,100}$/.test(ctx.idempotencyKey) ||
      typeof ctx.leaseToken !== 'string' || ctx.leaseToken.length < 16 || ctx.leaseToken.length > 256) {
    throw new OperationToolError(400, 'INVALID_CONTEXT', 'Contexto da ferramenta inválido.');
  }
  if (ctx.toolName === 'coding.workspace') throw new OperationToolError(400, 'LOCAL_TOOL_ONLY', 'A ferramenta de código é executada no ambiente de trabalho da VPS.');
  if (!Object.hasOwn(toolArgumentSchemas, ctx.toolName)) throw new OperationToolError(400, 'UNKNOWN_TOOL', 'Ferramenta não disponível.');
  const toolName = ctx.toolName as DomainToolName;
  const parsed = toolArgumentSchemas[toolName].safeParse(ctx.args);
  if (!parsed.success) throw new OperationToolError(400, 'INVALID_TOOL_ARGUMENTS', 'Os campos da ferramenta são inválidos ou excedem o limite.');
  const serialized = canonical(parsed.data);
  if (Buffer.byteLength(serialized, 'utf8') > 200_000) throw new OperationToolError(413, 'TOOL_ARGUMENTS_TOO_LARGE', 'O conteúdo excede o limite da ferramenta.');
  const requestHash = hash(`${toolName}\0${serialized}`);
  // Stable through execution retries: the same semantic step must not create duplicate products/pages.
  const callId = `ops_${hash(`${ctx.orgId}\0${ctx.executionId}\0${ctx.idempotencyKey}`).slice(0, 32)}`;
  const root = `organizations/${ctx.orgId}`;
  const executionRef = db.doc(`${root}/operationExecutions/${ctx.executionId}`);
  const agentRef = db.doc(`${root}/operationAgents/${ctx.agentId}`);
  const policyRef = db.doc(`${root}/operations/config`);
  const receiptRef = db.doc(`${root}/operationToolCalls/${callId}`);
  return db.runTransaction(async transaction => {
    const [executionSnapshot, agentSnapshot, policySnapshot, receipt] = await Promise.all([
      transaction.get(executionRef), transaction.get(agentRef), transaction.get(policyRef), transaction.get(receiptRef),
    ]);
    const execution = executionSnapshot.data();
    const agent = agentSnapshot.data();
    const now = Date.now();
    if (!executionSnapshot.exists || !execution || execution.agentId !== ctx.agentId || execution.status !== 'running' ||
        !leaseMatches(execution.leaseTokenHash, ctx.leaseToken) || !Number.isFinite(execution.leaseExpiresAtMs) || execution.leaseExpiresAtMs <= now) {
      throw new OperationToolError(409, 'STALE_EXECUTION_LEASE', 'A execução foi encerrada, cancelada ou perdeu a autorização do worker.');
    }
    if (execution.contextProductId || String(execution.requestKey).startsWith('lab15:') || !agentSnapshot.exists || agent?.enabled !== true || !Array.isArray(agent.tools) || !agent.tools.includes(toolName)) {
      throw new OperationToolError(403, 'TOOL_NOT_ALLOWED', 'Este agente não tem permissão para usar a ferramenta.');
    }
    const currentAgent = agent as Agent;
    if (pilotGate(currentAgent, execution, now) !== 'open' || !allowsTool(pilotFor(currentAgent).level, toolName) ||
      (execution.agentVersion ?? 0) !== (agent.updatedAtMs ?? 0)) {
      throw new OperationToolError(403, 'PILOT_RESTRICTED', 'A política do agente bloqueou esta ação.');
    }
    if (policySnapshot.data()?.policy?.paused === true || (policySnapshot.data()?.stoppedAtMs ?? 0) >= execution.startedAtMs) throw new OperationToolError(409, 'OPERATIONS_PAUSED', 'As operações estão pausadas.');
    if (isSummary(toolName)) {
      if (execution.source !== 'hub' || execution.parentExecutionId) throw new OperationToolError(403,'OWNER_ONLY','Consulta disponível apenas para pedidos internos.');
      return { text: await readSummary(transaction,root,toolName,(parsed.data as {id:string}).id,ctx.agentId), replayed:false };
    }
    if (toolName === 'execution.read') return { execution: await readRelatedExecution(transaction, ctx, execution), replayed: false };
    if (receipt.exists) {
      const previous = receipt.data();
      if (previous?.requestHash !== requestHash) throw new OperationToolError(409, 'IDEMPOTENCY_CONFLICT', 'Esta chave já foi usada com outro conteúdo.');
      return { ...(previous?.result as Omit<OperationToolResult, 'replayed'>), replayed: true };
    }
    const createdBy = [execution.createdByUid, execution.createdBy, execution.requestedBy].find(value => typeof value === 'string' && safeId.test(value)) || ctx.orgId;
    const delegation = toolName === 'agent.delegate' ? await prepareDelegation(transaction, ctx, execution, callId, now, createdBy) : undefined;
    const mutation = delegation ? { ...delegation, references: [], note: undefined } : prepareToolMutation(toolName, parsed.data, { id: callId, orgId: ctx.orgId, executionId: ctx.executionId,
      agentId: ctx.agentId, createdBy, now });
    const destination = db.doc(`${root}/${mutation.collection}/${callId}`);
    const [existing, ...references] = await Promise.all([
      transaction.get(destination), ...mutation.references.map(reference => transaction.get(db.doc(`${root}/${reference.collection}/${reference.id}`))),
    ]);
    if (existing.exists) throw new OperationToolError(409, 'ARTIFACT_COLLISION', 'Já existe um registro com este identificador.');
    if (references.some(snapshot => !snapshot.exists)) throw new OperationToolError(400, 'LINKED_RECORD_NOT_FOUND', 'Um produto ou ICP vinculado não existe nesta organização.');
    const links = Array.isArray(execution.artifactLinks) ? execution.artifactLinks.filter((link: unknown): link is { label: string; url: string } =>
      link !== null && typeof link === 'object' && 'label' in link && 'url' in link && typeof link.label === 'string' && typeof link.url === 'string') : [];
    const link = mutation.artifact && { label: mutation.artifact.label, url: mutation.artifact.url };
    if (link && !links.some(item => item.url === link.url)) links.push(link);
    if (links.length > 50) throw new OperationToolError(409, 'ARTIFACT_LIMIT', 'A execução atingiu o limite de resultados vinculados.');
    const result: Omit<OperationToolResult, 'replayed'> = mutation.artifact ? { artifact: mutation.artifact } : { noteId: callId, text: mutation.note };
    transaction.create(destination, mutation.data);
    transaction.create(receiptRef, { executionId: ctx.executionId, agentId: ctx.agentId, toolName, requestHash, result, createdAtMs: now });
    transaction.update(executionRef, { artifactLinks: links, lastToolAtMs: now, updatedAtMs: now });
    if (delegation) transaction.update(delegation.rootRef, { delegationCount: delegation.nextCount });
    return { ...result, replayed: false };
  });
}
