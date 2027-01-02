import {emit20,eventsStatus} from '../_operations/events20.js';
import {marketSignals} from '../_operations/market17.js';
import {searchTitles} from '../_operations/search17.js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { verifyHubOwner,type AuthenticatedRequest } from '../_utils/authMiddleware.js';
import { db } from '../_utils/firebase.js';
import { executionResultSchema, heartbeatSchema, runtimeToolCallSchema } from '../../src/shared/operations/contracts.js';
import { OperationsError, parseInput, record, safeId } from '../_operations/errors.js';
import { operationsPulse, ownerOperation } from '../_operations/owner.js';
import { claimExecution, finishExecution, isLeaseActive } from '../_operations/executions.js';
import { incomingTelegram } from '../_operations/telegram.js';
import { acknowledgeDelivery, incomingWhatsApp, pendingDeliveries, recordHeartbeat, runtimeConfiguration, runtimeEvent, verifyGateway } from '../_operations/runtime.js';
import { executionRef } from '../_operations/store.js';
import { executeOperationTool, OperationToolError } from '../_operations/tools.js';

const machineOps = new Set(['telegram-incoming', 'runtime-config', 'heartbeat', 'claim', 'result', 'tool', 'webhook-event', 'lease-state', 'runtime-event', 'delivery-result', 'pending-deliveries']);
const leaseStateSchema = z.object({ executionId: z.string().max(200), leaseToken: z.string().min(16).max(256) }).strict();
const workerSchema = z.object({ workerId: z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/) }).strict();
const ownerReadOps = new Set(['overview', 'pulse','events-status']);

/** Single multiplexed endpoint preserves the Hobby function budget; every operation has explicit owner or gateway authentication. */
export async function handleOperations(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    const op = typeof req.query.op === 'string' ? req.query.op : '';
    if (!['GET', 'POST'].includes(req.method || '')) { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'Método não permitido.' }); }
    const body = record(req.body);
    if (JSON.stringify(body).length > 100_000) throw new OperationsError(413, 'payload_too_large', 'A requisição excede o tamanho permitido.');
    if ((ownerReadOps.has(op) && req.method !== 'GET') || (!ownerReadOps.has(op) && req.method !== 'POST')) {
      throw new OperationsError(405, 'method_not_allowed', 'Método não permitido para essa operação.');
    }
    const providedOrg = req.method === 'GET' ? req.query.orgId : body.orgId;
    if(op==='secret-use'){
      const {executeVirtual}=await import('../_operations/vault18.js')
      return res.status(200).json(await executeVirtual(safeId(providedOrg),req.headers.authorization||'',body))
    }
    if (machineOps.has(op)) {
      const orgId = safeId(providedOrg, 'Organização');
      await verifyGateway(orgId, req.headers.authorization);
      const { orgId: _org, ...input } = body;
      if (op === 'runtime-config') return res.status(200).json(await runtimeConfiguration(orgId));
      if (op === 'heartbeat') return res.status(200).json(await recordHeartbeat(orgId, parseInput(heartbeatSchema, input)));
      if(op==='claim'){
        const result=await claimExecution(orgId,parseInput(workerSchema,input).workerId);
        const task=result.execution;
        if(task) await emit20(orgId,{source:'operations',type:'task_started',id:task.id+':'+task.attempt+':start',
          correlation:task.parentExecutionId||task.id,occurredAt:task.startedAtMs||task.updatedAtMs});
        return res.status(200).json(result);
      }
      if(op==='result'){
        const result=await finishExecution(orgId,parseInput(executionResultSchema,input));
        const task=result.execution;
        await emit20(orgId,{source:'operations',type:task.status==='completed'?'task_completed':task.status==='awaiting_review'?'task_review':'task_failed',
          id:task.id+':'+task.attempt+':finish',correlation:task.parentExecutionId||task.id,occurredAt:task.finishedAtMs||task.updatedAtMs});
        return res.status(200).json(result);
      }
      if (op === 'lease-state') {
        const parsed = parseInput(leaseStateSchema, input);
        return res.status(200).json({ active: await isLeaseActive(orgId, safeId(parsed.executionId), parsed.leaseToken) });
      }
      if (op === 'tool') {
        const parsed = parseInput(runtimeToolCallSchema, input);
        const snapshot = await executionRef(orgId, safeId(parsed.executionId)).get();
        const agentId = snapshot.data()?.agentId;
        if (typeof agentId !== 'string') throw new OperationsError(404, 'execution_not_found', 'Execução não encontrada.');
        return res.status(200).json(await executeOperationTool({ ...parsed, orgId, agentId }));
      }
      if (op === 'telegram-incoming') return res.status(200).json(await incomingTelegram(orgId, input));
      if (op === 'webhook-event') return res.status(200).json(await incomingWhatsApp(orgId, input));
      if (op === 'runtime-event') return res.status(200).json(await runtimeEvent(orgId, input));
      if (op === 'delivery-result') return res.status(200).json(await acknowledgeDelivery(orgId, input));
      if (op === 'pending-deliveries') { parseInput(workerSchema, input); return res.status(200).json(await pendingDeliveries(orgId)); }
    }
    const uid = await verifyHubOwner(req, res);
    if (!uid) return;
    const isVault=['secrets','secret-auth','infrastructure'].includes(op)
    const profile = providedOrg === uid && !isVault ? undefined : (await db.collection('profiles').doc(uid).get()).data();
    const profileOrg = typeof profile?.orgId === 'string' && profile.orgId !== 'pending' ? profile.orgId : undefined;
    const orgId = safeId(providedOrg || profileOrg || uid, 'Organização');
    if (orgId !== uid && orgId !== profileOrg) throw new OperationsError(403, 'organization_forbidden', 'A organização não pertence à sessão atual.');
    if(op==='events-status'||op==='events-retry'){
      return res.status(200).json(await eventsStatus(orgId,op==='events-retry'));
    }
    if(isVault){
      if(orgId!==(profileOrg||uid))throw new OperationsError(403,'organization_forbidden','Use a organização principal do proprietário.')
      const time=(req as AuthenticatedRequest).verifiedLogin?.time||0
      const proof=String(req.headers['x-hub-proof']||'')
      if(op==='infrastructure'){
        const {migration181}=await import('../_operations/resolver181.js')
        return res.status(200).json(await migration181(orgId,uid,time,proof,body))
      }
      if(op==='secret-auth'){
        const {passkey}=await import('../_operations/access18.js')
        return res.status(200).json(await passkey(orgId,uid,time,body,proof))
      }
      const {manage}=await import('../_operations/vault18.js')
      return res.status(200).json(await manage(orgId,uid,time,proof,body))
    }
    if(op==='market-signals')return res.status(200).json(await marketSignals(orgId));
    if(op==='search-titles')return res.status(200).json(await searchTitles(orgId,body));
    if (op === 'pulse') return res.status(200).json(await operationsPulse(orgId, req.query.since));
    if(op==='hub-flow')return res.status(200).json(await (await import('../_operations/flow.js')).flow(orgId,uid,body));
    return res.status(200).json(await ownerOperation(orgId, uid, op, body));
  } catch (error) {
    if (error instanceof OperationsError) return res.status(error.status).json({ error: error.message, code: error.code });
    if (error instanceof OperationToolError) return res.status(error.status).json({ error: error.message, code: error.code });
    console.error('[operations] Request failed without exposing credentials or provider payloads.');
    return res.status(500).json({ error: 'Não foi possível concluir a operação. Tente novamente.', code: 'operations_unavailable' });
  }
}

export default handleOperations;
