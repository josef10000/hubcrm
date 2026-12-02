import type { DocumentReference, Transaction } from 'firebase-admin/firestore';
import { db } from '../_utils/firebase.js';
import { OperationToolError } from './toolingErrors.js';
import { delegateSchema, executionReadSchema } from './toolingSchemas.js';
import type { OperationToolContext } from './tools.js';

type Row = Record<string, unknown>;
const safeId = /^[a-zA-Z0-9_-]{1,100}$/;
const executionRef = (orgId: string, id: string) => db.doc(`organizations/${orgId}/operationExecutions/${id}`);

/** Resolves the server-owned ancestry; neither caller arguments nor cached UI depth are trusted. */
export async function prepareDelegation(transaction: Transaction, ctx: OperationToolContext, execution: Row, callId: string, now: number, createdBy: string) {
  const input = delegateSchema.parse(ctx.args);
  const agent = await transaction.get(db.doc(`organizations/${ctx.orgId}/operationAgents/${input.agentId}`));
  if (!agent.exists || agent.data()?.enabled !== true) throw new OperationToolError(400, 'DESTINATION_AGENT_UNAVAILABLE', 'O agente de destino não está habilitado nesta organização.');
  let current = execution;
  let rootRef = executionRef(ctx.orgId, ctx.executionId);
  let depth = 0;
  const seen = new Set([ctx.executionId]);
  while (typeof current.parentExecutionId === 'string' && current.parentExecutionId) {
    const parentId = current.parentExecutionId;
    if (!safeId.test(parentId) || seen.has(parentId)) throw new OperationToolError(409, 'INVALID_EXECUTION_ANCESTRY', 'A cadeia de delegação é inválida.');
    seen.add(parentId);
    depth++;
    if (depth >= 3) throw new OperationToolError(409, 'DELEGATION_DEPTH_LIMIT', 'A execução atingiu o limite de três níveis de delegação.');
    rootRef = executionRef(ctx.orgId, parentId);
    const parent = await transaction.get(rootRef);
    if (!parent.exists) throw new OperationToolError(409, 'INVALID_EXECUTION_ANCESTRY', 'A execução de origem não está disponível.');
    current = parent.data()!;
  }
  const count = current.delegationCount ?? 0;
  if (typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0) throw new OperationToolError(409, 'INVALID_DELEGATION_COUNTER', 'O contador de delegações precisa ser verificado.');
  if (count >= 20) throw new OperationToolError(409, 'DELEGATION_COUNT_LIMIT', 'O pedido atingiu o limite de vinte tarefas delegadas.');
  return {
    collection: 'operationExecutions' as const,
    data: { id: callId, requestKey: callId, title: input.title, instructions: input.instructions,
      agentId: input.agentId, kind: input.kind, source: 'hub', parentExecutionId: ctx.executionId,
      status: 'awaiting_connection', attempt: 0, createdAtMs: now, updatedAtMs: now,
      artifactLinks: [], reservedCents: 0, createdByUid: createdBy },
    artifact: { id: callId, kind: 'execution', label: input.title, url: `/operations?executionId=${callId}` },
    rootRef, nextCount: count + 1,
  };
}

function publicResult(id: string, raw: Row) {
  const result: Row = { id, agentId: raw.agentId, title: raw.title, status: raw.status,
    createdAtMs: raw.createdAtMs, updatedAtMs: raw.updatedAtMs };
  for (const field of ['parentExecutionId', 'resultText', 'errorCode'] as const) if (typeof raw[field] === 'string') result[field] = raw[field];
  result.artifactLinks = Array.isArray(raw.artifactLinks) ? raw.artifactLinks.slice(0, 50).flatMap(value => {
    if (!value || typeof value !== 'object') return [];
    const item = value as Row;
    return typeof item.label === 'string' && typeof item.url === 'string' ? [{ label: item.label, url: item.url }] : [];
  }) : [];
  return result;
}

export async function readRelatedExecution(transaction: Transaction, ctx: OperationToolContext, execution: Row) {
  const { executionId } = executionReadSchema.parse(ctx.args);
  if (executionId === ctx.executionId) return publicResult(executionId, execution);
  const target = await transaction.get(executionRef(ctx.orgId, executionId));
  if (!target.exists) throw new OperationToolError(404, 'EXECUTION_NOT_FOUND', 'A execução não foi encontrada.');
  const original = target.data()!;
  let current = original;
  const seen = new Set([executionId]);
  for (let depth = 0; depth < 3; depth++) {
    const parentId = current.parentExecutionId;
    if (parentId === ctx.executionId) return publicResult(executionId, original);
    if (typeof parentId !== 'string' || !safeId.test(parentId) || seen.has(parentId)) break;
    seen.add(parentId);
    const parent = await transaction.get(executionRef(ctx.orgId, parentId));
    if (!parent.exists) break;
    current = parent.data()!;
  }
  throw new OperationToolError(403, 'EXECUTION_NOT_RELATED', 'Este agente pode consultar somente a execução atual e suas tarefas descendentes.');
}
