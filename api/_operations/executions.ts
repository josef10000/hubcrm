import {canReadContext, privateThread, productInstructions} from './productBrief26.js';
import {emit20} from './events20.js';
import { FieldValue } from 'firebase-admin/firestore';
import { chatUsage } from '../../src/shared/operations/chatUsage.js';
import { moveBudget, reservation, type AgentLedger } from '../../src/shared/operations/agentBudget.js';
import { allowsTool, pilotFor, pilotGate } from '../../src/shared/operations/pilot.js';
import { db } from '../_utils/firebase.js';
import { AUDIO_TRANSCRIPTION_INSTRUCTION, defaultPolicy, sourceAudioFromAttachments, type Agent, type ExecutionInput, type ExecutionResultInput, type OperationsPolicy } from '../../src/shared/operations/contracts.js';
import { OperationsError, record } from './errors.js';
import { digest, matchesSecret, newLease } from './security.js';
import { agentRef, configRef, connectionRef, executionRef, orgRef, publicExecution, runtimeRef } from './store.js';

const count = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;
const policyFrom = (data: FirebaseFirestore.DocumentData | undefined): OperationsPolicy => ({ ...defaultPolicy, ...record(data?.policy) });
const activeIds = (data: FirebaseFirestore.DocumentData | undefined): string[] => Array.isArray(data?.activeExecutionIds) ? data.activeExecutionIds.filter((id: unknown) => typeof id === 'string').slice(0, 5) : [];
const usageRef = (orgId: string, bucket: string) => orgRef(orgId).collection('operationUsage').doc(bucket);
export function budgetBuckets(now: number) {
  const date = new Date(now).toISOString();
  return { month: `month_${date.slice(0, 7)}`, day: `day_${date.slice(0, 10)}` };
}
function leaseActive(data: FirebaseFirestore.DocumentData, token: string, now: number) {
  return data.status === 'running' && typeof data.leaseTokenHash === 'string' && matchesSecret(token, data.leaseTokenHash) && count(data.leaseExpiresAtMs) > now;
}

export async function createExecution(orgId: string, uid: string, input: ExecutionInput, whatsapp?: { instance: string; sender: string }) {
  const id = digest(`${uid}:${input.source}:${input.requestKey}`).slice(0, 48);
  const ref = executionRef(orgId, id);
  const now = Date.now();
  const fingerprint = digest(JSON.stringify(input));
  return db.runTransaction(async transaction => {
    let sourceAudio: ReturnType<typeof sourceAudioFromAttachments>;
    const [existing, agentSnapshot] = await Promise.all([transaction.get(ref), transaction.get(agentRef(orgId, input.agentId))]);
    if (existing.exists) {
      if (existing.data()?.requestFingerprint !== fingerprint) throw new OperationsError(409, 'idempotency_conflict', 'A chave já foi usada por outro pedido.');
      return publicExecution(existing.data()!, id);
    }
    if (!agentSnapshot.exists) throw new OperationsError(400, 'agent_not_found', 'Cadastre o agente antes de criar a tarefa.');
    if(input.brandId){
      if(input.source!=='hub'||input.requestKey.startsWith('lab15:'))throw new OperationsError(403,'brand_scope','Marca indisponível para esta origem.')
      const selected=(await transaction.get(db.collection('mail28Brands').doc(input.brandId))).data()
      if(!selected||selected.org!==orgId||selected.archivedAt)throw new OperationsError(403,'brand_scope','Escolha uma marca ativa da organização.')
    }
    if(input.contextProductId && (input.source!=='chat'||input.kind!=='general'||input.instructions.length>19000||!canReadContext(agentSnapshot.data() as Agent))){
      throw new OperationsError(403,'product_context_forbidden','Para analisar o produto, selecione Operação geral e habilite provedor auxiliar, nível 2 ou superior e leitura de produto no agente.');
    }
    if (input.source === 'chat') {
      if (!input.chatId || !input.messageId) throw new OperationsError(400, 'chat_context_required', 'Informe a conversa e a mensagem de origem.');
      const chat = orgRef(orgId).collection('chats').doc(input.chatId);
      const [chatSnapshot, messageSnapshot] = await Promise.all([transaction.get(chat), transaction.get(chat.collection('messages').doc(input.messageId))]);
      const data = chatSnapshot.data();
      const message = messageSnapshot.data();
      if (!data || !Array.isArray(data.members) || !data.members.includes(uid) || data.routingMode !== 'agent' ||
        data.agentId !== input.agentId || !message || message.senderId !== uid || message.isDeleted === true) {
        throw new OperationsError(403, 'chat_context_forbidden', 'A mensagem não pertence a uma conversa autorizada com esse agente.');
      }
      // The stored message is the authoritative text. A caller cannot smuggle a different instruction under its ID.
      const storedText = typeof message.text === 'string' ? message.text : '';
      const storedTranscription = typeof message.transcription === 'string' ? message.transcription.trim() : '';
      const audio = sourceAudioFromAttachments(message.attachments);
      if(input.contextProductId && (!privateThread(data,uid,input.agentId)||audio||message.attachments?.length||storedText.trim()!==input.instructions)){
        throw new OperationsError(403,'private_context_required','Use um texto na conversa privada com o agente.');
      }
      const matchesSavedText = storedText.trim() === input.instructions || Boolean(storedTranscription && storedTranscription === input.instructions);
      if (!matchesSavedText && !(audio && input.instructions === AUDIO_TRANSCRIPTION_INSTRUCTION)) {
        throw new OperationsError(400, 'chat_text_mismatch', 'A instrução deve corresponder à mensagem ou transcrição salva.');
      }
      if (!matchesSavedText && audio) sourceAudio = audio;
    }
    const agent = agentSnapshot.data() as Agent;
    const blockedScope = agent.provider === 'opencode-go' && input.kind !== 'coding';
    const data = { ...input, ...(sourceAudio ? { sourceAudio } : {}), status: 'awaiting_connection', attempt: 0, createdAtMs: now, updatedAtMs: now,
      createdByUid: uid, requestFingerprint: fingerprint, artifactLinks: [], reservedCents: 0,
      ...(blockedScope ? { errorCode: 'provider_scope_requires_auxiliary' } : {}), ...(whatsapp ? { whatsapp } : {}) };
    transaction.create(ref, data);
    return publicExecution(data, id);
  });
}

/** Expired work consumes its reservation conservatively. Never pretend an unknown provider charge was zero. */
async function settleExpired(orgId: string, now: number) {
  return db.runTransaction(async transaction => {
    const config = configRef(orgId);
    const configSnapshot = await transaction.get(config);
    const ids = activeIds(configSnapshot.data());
    if (!ids.length) return [] as string[];
    const snapshots = await Promise.all(ids.map(id => transaction.get(executionRef(orgId, id))));
    const expired = snapshots.filter(snapshot => snapshot.exists && snapshot.data()?.status === 'running' && count(snapshot.data()?.leaseExpiresAtMs) <= now);
    const missing = snapshots.filter(snapshot => !snapshot.exists || snapshot.data()?.status !== 'running').map(snapshot => snapshot.id);
    const buckets = [...new Set(expired.flatMap(snapshot => [snapshot.data()?.chargeMonth, snapshot.data()?.chargeDay]).filter((bucket): bucket is string => typeof bucket === 'string'))];
    const usage = await Promise.all(buckets.map(bucket => transaction.get(usageRef(orgId, bucket))));
    const amounts = new Map(buckets.map((bucket, index) => [bucket, { agents: (usage[index].data()?.agents ?? {}) as AgentLedger, spentCents: count(usage[index].data()?.spentCents), reservedCents: count(usage[index].data()?.reservedCents) }]));
    for (const snapshot of expired) {
      const item = snapshot.data()!;
      const reserved = count(item.reservedCents);
      for (const bucket of [item.chargeMonth, item.chargeDay]) {
        const balance = amounts.get(bucket);
        if (balance && bucket === item.chargeMonth) moveBudget(balance.agents, item.agentId, -reserved, reserved, true);
        if (balance) { balance.spentCents += reserved; balance.reservedCents = Math.max(0, balance.reservedCents - reserved); }
      }
      transaction.update(snapshot.ref, { status: 'failed', errorCode: 'lease_expired', updatedAtMs: now, finishedAtMs: now,
        actualCostCents: reserved, costEstimated: true, settled: true });
    }
    for (const [bucket, balance] of amounts) transaction.set(usageRef(orgId, bucket), { ...balance, updatedAtMs: now }, { merge: true });
    const removed = new Set([...missing, ...expired.map(snapshot => snapshot.id)]);
    if (removed.size) transaction.set(config, { activeExecutionIds: ids.filter(id => !removed.has(id)) }, { merge: true });
    return [...new Set(expired.flatMap(snapshot => [snapshot.id, snapshot.data()?.parentExecutionId].filter((id): id is string => typeof id === 'string')))];
  });
}

export async function claimExecution(orgId: string, workerId: string) {
  const now = Date.now();
  const expired = await settleExpired(orgId, now);
  for (const parentId of expired) await queueParentConsolidation(orgId, parentId);
  return db.runTransaction(async transaction => {
    const candidates = await transaction.get(orgRef(orgId).collection('operationExecutions').where('status', 'in', ['queued', 'awaiting_connection']).limit(50));
    if (candidates.empty) return { execution: null };
    const config = configRef(orgId);
    const [configSnapshot, runtimeSnapshot] = await Promise.all([
      transaction.get(config), transaction.get(runtimeRef(orgId)),
    ]);
    const policy = policyFrom(configSnapshot.data());
    const ids = activeIds(configSnapshot.data());
    const runtime = runtimeSnapshot.data();
    if (policy.paused || policy.perTaskBudgetCents <= 0 || ids.length >= policy.maxConcurrent ||
      !runtime || count(runtime.lastSeenAtMs) < now - 120_000 || runtime.services?.hermes?.status !== 'ready') return { execution: null };
    const sorted = candidates.docs.sort((left, right) => count(left.data().createdAtMs) - count(right.data().createdAtMs));
    // All reads precede writes. Re-reading the agent and connections in the transaction fences concurrent configuration changes.
    const agentIds = [...new Set(sorted.map(snapshot => String(snapshot.data().agentId)))];
    const agentSnapshots = await Promise.all(agentIds.map(id => transaction.get(agentRef(orgId, id))));
    const agents = new Map(agentSnapshots.map(snapshot => [snapshot.id, snapshot.data() as Agent | undefined]));
    const [go, auxiliary] = await Promise.all([transaction.get(connectionRef(orgId, 'opencode-go')), transaction.get(connectionRef(orgId, 'auxiliary'))]);
    const providers = new Map([['opencode-go', go.data()], ['auxiliary', auxiliary.data()]]);
    const eligible = sorted.filter(snapshot => {
      const data = snapshot.data();
      const agent = agents.get(data.agentId);
      const provider = agent ? providers.get(agent.provider) : undefined;
      return agent?.enabled === true && pilotGate(agent, data, now) === 'open' && Boolean(agent.model) && provider?.enabled === true && provider.status !== 'error' && provider.credentialConfigured === true &&
        (agent.provider !== 'opencode-go' || data.kind === 'coding');
    });
    if (!eligible.length) return { execution: null };
    const buckets = budgetBuckets(now);
    const [month, day] = await Promise.all([transaction.get(usageRef(orgId, buckets.month)), transaction.get(usageRef(orgId, buckets.day))]);
    const usage = {
      agents: (month.data()?.agents ?? {}) as AgentLedger,
      monthlySpentCents: count(month.data()?.spentCents), monthlyReservedCents: count(month.data()?.reservedCents),
      dailySpentCents: count(day.data()?.spentCents), dailyReservedCents: count(day.data()?.reservedCents),
    };
    // A depleted agent should not stall other agents with affordable requests.
    const candidate = eligible.find(snapshot => {
      const id = snapshot.data().agentId;
      return reservation(policy, usage, pilotFor(agents.get(id)!), id).fits;
    });
    if (!candidate) return { execution: null };
    const id = candidate.data().agentId;
    const agent = agents.get(id)!;
    const pilot = pilotFor(agent);
    const brandId=candidate.data().brandId
    if(brandId){
      const selected=(await transaction.get(db.collection('mail28Brands').doc(brandId))).data()
      if(!selected||selected.org!==orgId||selected.archivedAt){
        transaction.update(candidate.ref,{status:'cancelled',updatedAtMs:now,finishedAtMs:now,errorCode:'context_unavailable'})
        return {execution:null}
      }
    }
    const scoped=candidate.data().contextProductId;
    const instructions=scoped?await productInstructions(transaction,orgId,candidate.data(),agent,now):undefined;
    if(scoped&&!instructions){
      transaction.update(candidate.ref,{status:'cancelled',updatedAtMs:now,finishedAtMs:now,errorCode:'context_unavailable'});
      return {execution:null};
    }
    const reserve = reservation(policy, usage, pilot, id).amount;
    moveBudget(usage.agents, id, reserve);
    const token = newLease();
    const leaseExpiresAtMs = now + policy.maxTaskMinutes * 60_000 + 30_000;
    const updated: FirebaseFirestore.DocumentData = { ...candidate.data(), agentId: String(candidate.data().agentId), status: 'running', attempt: count(candidate.data().attempt) + 1, updatedAtMs: now, startedAtMs: now,
      runModel: agent.model, runProvider: agent.provider,
      agentVersion: agent.updatedAtMs ?? 0, leaseTokenHash: digest(token), leaseExpiresAtMs, workerId, reservedCents: reserve,
      chargeMonth: buckets.month, chargeDay: buckets.day, settled: false, errorCode: '' };
    transaction.set(candidate.ref, updated);
    transaction.set(config, { activeExecutionIds: [...ids, candidate.id] }, { merge: true });
    for (const [snapshot, bucket] of [[month, buckets.month], [day, buckets.day]] as const) {
      transaction.set(usageRef(orgId, bucket), { ...(bucket === buckets.month ? { agents: usage.agents } : {}), spentCents: count(snapshot.data()?.spentCents), reservedCents: count(snapshot.data()?.reservedCents) + reserve, updatedAtMs: now }, { merge: true });
    }
    const sourceAudio = candidate.data()?.sourceAudio;
    const lab = String(updated.requestKey).startsWith("lab15:");
    const owner = !lab && updated.source === "hub" && !updated.parentExecutionId && typeof updated.createdByUid === "string" ? { memoryOwnerUid: updated.createdByUid } : {};
    return { ...owner, execution: { ...publicExecution(updated, candidate.id), ...(brandId?{brandId}:{}), ...(instructions?{instructions}:{}), ...(sourceAudio ? { sourceAudio } : {}) }, leaseToken: token, leaseExpiresAtMs, agent: { ...agent, tools: lab || scoped ? [] : agent.tools.filter(tool => allowsTool(pilot.level, tool)) },
      policy: { ...policy, perTaskBudgetCents: reserve } };
  });
}

export async function isLeaseActive(orgId: string, id: string, token: string) {
  const [execution, config] = await Promise.all([executionRef(orgId, id).get(), configRef(orgId).get()]);
  const data = execution.data();
  if (!data || !leaseActive(data, token, Date.now()) || policyFrom(config.data()).paused) return false;
  const agent = (await agentRef(orgId, data.agentId).get()).data() as Agent | undefined;
  return !!agent && pilotGate(agent, data, Date.now()) === 'open' &&
    (data.agentVersion ?? 0) === (agent.updatedAtMs ?? 0) && count(config.data()?.stoppedAtMs) < data.startedAtMs;
}

function settleBudget(transaction: FirebaseFirestore.Transaction, orgId: string, data: FirebaseFirestore.DocumentData,
  usages: FirebaseFirestore.DocumentSnapshot[], actual: number, now: number, estimated: boolean) {
  [data.chargeMonth, data.chargeDay].forEach((bucket, index) => {
    if (typeof bucket !== 'string') return;
    const agents = (usages[index]?.data()?.agents ?? {}) as AgentLedger;
    if (index === 0) moveBudget(agents, data.agentId, -count(data.reservedCents), actual, estimated);
    transaction.set(usageRef(orgId, bucket), { ...(index === 0 ? { agents } : {}), spentCents: count(usages[index]?.data()?.spentCents) + actual,
      reservedCents: Math.max(0, count(usages[index]?.data()?.reservedCents) - count(data.reservedCents)), updatedAtMs: now }, { merge: true });
  });
}

export async function finishExecution(orgId: string, input: ExecutionResultInput) {
  const ref = executionRef(orgId, input.executionId);
  const now = Date.now();
  const result = await db.runTransaction(async transaction => {
    const [snapshot, configSnapshot, evolution] = await Promise.all([transaction.get(ref), transaction.get(configRef(orgId)), transaction.get(connectionRef(orgId, 'evolution'))]);
    const data = snapshot.data();
    if (!data || !matchesSecret(input.leaseToken, String(data.leaseTokenHash || ''))) throw new OperationsError(409, 'lease_invalid', 'A execução já não pertence a esse worker.');
    if (data.settled === true && ['completed', 'awaiting_review', 'failed'].includes(data.status)) return { execution: publicExecution(data, ref.id) };
    if (!leaseActive(data, input.leaseToken, now)) throw new OperationsError(409, 'lease_expired', 'A autorização da execução foi cancelada ou venceu.');
    const usages = await Promise.all([data.chargeMonth, data.chargeDay].map(bucket => transaction.get(usageRef(orgId, bucket))));
    const policy = policyFrom(configSnapshot.data());
    const actual = input.costCents ?? count(data.reservedCents);
    const agent = (await transaction.get(agentRef(orgId, data.agentId))).data() as Agent | undefined;
    const blocked = !agent || policy.paused || pilotGate(agent, data, now) !== 'open' ||
      (data.agentVersion ?? 0) !== (agent.updatedAtMs ?? 0) || count(configSnapshot.data()?.stoppedAtMs) >= data.startedAtMs;
    const review = blocked || Boolean(data.contextProductId) || data.source === 'telegram' || policy.requireReview || !agent || pilotFor(agent).level <= 2 || actual > count(data.reservedCents);
    const status = input.status === 'failed' ? 'failed' : review ? 'awaiting_review' : 'completed';
    const links = [...(Array.isArray(data.artifactLinks) ? data.artifactLinks : []), ...input.artifactLinks];
    const uniqueLinks = links.filter((link, index) => links.findIndex(item => item.url === link.url) === index).slice(0, 50);
    let chat: FirebaseFirestore.DocumentReference | undefined;
    let chatData: FirebaseFirestore.DocumentData | undefined;
    if (data.source === 'chat' && data.chatId) {
      chat = orgRef(orgId).collection('chats').doc(data.chatId);
      chatData = (await transaction.get(chat)).data();
    }
    const evolutionData = evolution.data();
    const deliveryAllowed = status === 'completed' && data.source === 'whatsapp' && data.whatsapp && evolutionData?.enabled === true &&
      evolutionData.autoReply === true && evolutionData.instance === data.whatsapp.instance &&
      Array.isArray(evolutionData.allowedNumbers) && evolutionData.allowedNumbers.includes(data.whatsapp.sender);
    const updated = { ...data, status, resultText: input.resultText, artifactLinks: uniqueLinks, actualCostCents: actual,
      ...(input.inputTokens !== undefined ? { inputTokens: input.inputTokens } : {}),
      ...(input.outputTokens !== undefined ? { outputTokens: input.outputTokens } : {}),
      costEstimated: input.costCents === undefined, errorCode: input.errorCode || '', settled: true, finishedAtMs: now, updatedAtMs: now,
      ...(deliveryAllowed ? { deliveryStatus: 'dispatched' } : {}) };
    transaction.set(ref, updated);
    settleBudget(transaction, orgId, data, usages, actual, now, input.costCents === undefined);
    transaction.set(configRef(orgId), { activeExecutionIds: activeIds(configSnapshot.data()).filter(id => id !== ref.id) }, { merge: true });
    if (!blocked && chat && chatData && chatData.agentId === data.agentId && chatData.routingMode === 'agent' && Array.isArray(chatData.members) && chatData.members.includes(data.createdByUid)) {
      const text = status === 'awaiting_review' ? 'O resultado está aguardando sua revisão na Central de Integrações.' : input.resultText || (status === 'failed' ? 'Não consegui concluir este pedido. Consulte a execução na Central de Integrações.' : 'A execução foi concluída.');
      const message = { ...(status === 'completed' ? chatUsage(input) : {}), text, senderId: `agent:${data.agentId}`, senderName: String(agent?.name || 'Agente'), attachments: [], mentions: [],
        type: 'bot_response', isBot: true, botName: String(agent?.name || 'Agente'), createdAt: new Date(now), status: 'sent', executionId: ref.id };
      transaction.set(chat.collection('messages').doc(`execution_${ref.id}_${data.attempt}`), message);
      transaction.update(chat, { lastMessage: { text: text.slice(0, 300), senderId: message.senderId, senderName: message.senderName, createdAt: message.createdAt }, updatedAt: message.createdAt });
    }
    return { execution: publicExecution(updated, ref.id), ...(deliveryAllowed ? { delivery: { instance: data.whatsapp.instance, sender: data.whatsapp.sender, messageId: data.messageId || '', text: input.resultText.slice(0, 4000) } } : {}) };
  });
  const finished = await ref.get();
  if (finished.data()?.isConsolidation !== true) await queueParentConsolidation(orgId, ref.id);
  const parentId = finished.data()?.parentExecutionId;
  if (typeof parentId === 'string') await queueParentConsolidation(orgId, parentId);
  return result;
}

/** Queue one deterministic DaVinci follow-up after every delegated child has reached a reviewed terminal state. */
export async function queueParentConsolidation(orgId: string, parentId: string) {
  const parentRef = executionRef(orgId, parentId);
  const now = Date.now();
  return db.runTransaction(async transaction => {
    const parentSnapshot = await transaction.get(parentRef);
    const parent = parentSnapshot.data();
    if (!parentSnapshot.exists || !parent || parent.isConsolidation === true || parent.consolidationExecutionId ||
      !['awaiting_review', 'completed', 'failed'].includes(String(parent.status))) return null;
    const childrenQuery = orgRef(orgId).collection('operationExecutions').where('parentExecutionId', '==', parentId).limit(21);
    const childrenSnapshot = await transaction.get(childrenQuery);
    const children = childrenSnapshot.docs.filter(snapshot => snapshot.data().isConsolidation !== true);
    if (!children.length || children.some(snapshot => !['completed', 'failed', 'cancelled'].includes(String(snapshot.data().status)))) return null;

    const childResults = children.slice(0, 20).map(snapshot => {
      const child = snapshot.data();
      const links = Array.isArray(child.artifactLinks) ? child.artifactLinks.slice(0, 15) : [];
      return `Tarefa: ${String(child.title || '').slice(0, 160)}\nEstado: ${String(child.status)}\nResultado: ${String(child.resultText || child.errorCode || 'Sem resultado textual').slice(0, 2500)}\nItens criados: ${JSON.stringify(links)}`;
    }).join('\n\n---\n\n').slice(0, 16_000);
    const id = digest(`${orgId}:${parentId}:consolidation:v1`).slice(0, 48);
    const ref = executionRef(orgId, id);
    const requestKey = `consolidate:${parentId}`;
    const instructions = `Consolide os resultados das tarefas delegadas para a solicitação original de DaVinci. Não repita ações que já foram concluídas. Explique o que foi criado, inclua os links dos registros e identifique claramente qualquer tarefa que falhou ou foi cancelada.\n\nSolicitação original: ${String(parent.instructions || parent.title).slice(0, 3000)}\n\nResultados dos agentes:\n${childResults}`.slice(0, 20_000);
    const data = { requestKey, title: `Consolidar: ${String(parent.title || 'tarefa').slice(0, 120)}`, instructions,
      agentId: String(parent.agentId), kind: parent.kind === 'coding' || parent.kind === 'content' ? parent.kind : 'general',
      source: parent.source === 'chat' && typeof parent.chatId === 'string' ? 'chat' : 'hub',
      ...(parent.source === 'chat' && typeof parent.chatId === 'string' && typeof parent.messageId === 'string' ? { chatId: parent.chatId, messageId: parent.messageId } : {}),
      parentExecutionId: parentId, isConsolidation: true, status: 'awaiting_connection', attempt: 0,
      createdAtMs: now, updatedAtMs: now, createdByUid: parent.createdByUid, artifactLinks: [], reservedCents: 0 };
    if (!(await transaction.get(ref)).exists) transaction.create(ref, data);
    transaction.update(parentRef, { consolidationExecutionId: id, delegationStatus: 'consolidating', updatedAtMs: now });
    return { id };
  });
}

export async function changeExecution(orgId: string, id: string, action: string) {
  if (!['cancel', 'retry', 'approve', 'reject'].includes(action)) throw new OperationsError(400, 'invalid_action', 'Ação inválida.');
  const ref = executionRef(orgId, id);
  const now = Date.now();
  const result = await db.runTransaction(async transaction => {
    const [snapshot, config] = await Promise.all([transaction.get(ref), transaction.get(configRef(orgId))]);
    const data = snapshot.data();
    if (!data) throw new OperationsError(404, 'execution_not_found', 'Execução não encontrada.');
    const target = action === 'cancel' ? 'cancelled' : action === 'retry' ? 'awaiting_connection' : action === 'approve' ? 'completed' : 'failed';
    const valid = action === 'retry' ? ['failed', 'cancelled'].includes(data.status) && count(data.attempt) < 100
      : ['approve', 'reject'].includes(action) ? data.status === 'awaiting_review'
      : !['completed', 'failed', 'cancelled'].includes(data.status);
    if (!valid) throw new OperationsError(409, 'invalid_transition', 'Essa ação não está disponível para a situação atual.');
    const descendants: FirebaseFirestore.QueryDocumentSnapshot[] = [];
    if (action === 'cancel') {
      let frontier = [id];
      const visited = new Set(frontier);
      for (let depth = 0; depth < 3 && frontier.length; depth++) {
        const batches = await Promise.all(frontier.map(parentId => transaction.get(
          orgRef(orgId).collection('operationExecutions').where('parentExecutionId', '==', parentId).limit(21))));
        const next: string[] = [];
        for (const batch of batches) for (const child of batch.docs) {
          if (visited.has(child.id)) continue;
          visited.add(child.id);
          descendants.push(child);
          if (!['completed', 'failed', 'cancelled'].includes(String(child.data().status))) next.push(child.id);
        }
        frontier = next;
      }
    }
    const activeRows = [snapshot, ...descendants].filter(item => item.exists && !['completed', 'failed', 'cancelled'].includes(String(item.data()?.status)));
    const buckets = [...new Set(activeRows.flatMap(item => item.data()?.status === 'running' && item.data()?.settled !== true
      ? [item.data()?.chargeMonth, item.data()?.chargeDay].filter((bucket): bucket is string => typeof bucket === 'string') : []))];
    const usageSnapshots = await Promise.all(buckets.map(bucket => transaction.get(usageRef(orgId, bucket))));
    if (action === 'approve' && data.source === 'chat' && data.chatId && data.resultText) {
      const chat = orgRef(orgId).collection('chats').doc(data.chatId);
      const chatData = (await transaction.get(chat)).data();
      if(data.contextProductId&&!privateThread(chatData,data.createdByUid,data.agentId)){
        throw new OperationsError(409,'context_thread_changed','A conversa mudou. Rejeite a entrega ou abra um novo pedido.');
      }
      if (chatData?.agentId === data.agentId && chatData?.routingMode === 'agent' &&
        Array.isArray(chatData.members) && chatData.members.includes(data.createdByUid)) {
        const message = { ...chatUsage(data), text: String(data.resultText), senderId: 'agent:' + data.agentId,
          senderName: 'Agente', type: 'bot_response', isBot: true, botName: 'Agente', status: 'sent',
          attachments: [], mentions: [], executionId: id, createdAt: new Date(now) };
        transaction.set(chat.collection('messages').doc('approved_' + id + '_' + data.attempt), message);
        transaction.update(chat, { lastMessage: { text: message.text.slice(0, 300), senderId: message.senderId,
          senderName: message.senderName, createdAt: message.createdAt }, updatedAt: message.createdAt });
      }
    }
    const balances = new Map(buckets.map((bucket, index) => [bucket, {
      agents: (usageSnapshots[index].data()?.agents ?? {}) as AgentLedger,
      spentCents: count(usageSnapshots[index].data()?.spentCents), reservedCents: count(usageSnapshots[index].data()?.reservedCents),
    }]));
    for (const item of activeRows.filter(value => value.data()?.status === 'running' && value.data()?.settled !== true)) {
      const running = item.data()!;
      for (const bucket of [running.chargeMonth, running.chargeDay]) if (typeof bucket === 'string') {
        const balance = balances.get(bucket);
        if (balance && bucket === running.chargeMonth) {
          const reserved = count(running.reservedCents);
          moveBudget(balance.agents, running.agentId, -reserved, reserved, true);
        }
        if (balance) { balance.spentCents += count(running.reservedCents); balance.reservedCents = Math.max(0, balance.reservedCents - count(running.reservedCents)); }
      }
    }
    for (const [bucket, balance] of balances) transaction.set(usageRef(orgId, bucket), { ...balance, updatedAtMs: now }, { merge: true });
    const settlesPrimary = data.status === 'running' && data.settled !== true;
    transaction.update(ref, { status: target, updatedAtMs: now, leaseExpiresAtMs: 0, leaseTokenHash: '',
      // Keep settled spending in the usage ledger, never in the next attempt's counters.
      ...(action === 'retry' ? { errorCode: '', resultText: '', settled: false, authorizedAtMs: 0, authorizedVersion: 0,
        reservedCents: 0, inputTokens: FieldValue.delete(), outputTokens: FieldValue.delete(), actualCostCents: FieldValue.delete(),
        costEstimated: FieldValue.delete(), startedAtMs: FieldValue.delete(), finishedAtMs: FieldValue.delete(),
        runModel: FieldValue.delete(), runProvider: FieldValue.delete() } : { finishedAtMs: now }),
      ...(settlesPrimary ? { actualCostCents: count(data.reservedCents), costEstimated: true, settled: true } : {}) });
    const cancelledIds = new Set([id, ...descendants.filter(child => !['completed', 'failed', 'cancelled'].includes(String(child.data().status))).map(child => child.id)]);
    for (const child of descendants) if (cancelledIds.has(child.id)) {
      const childData = child.data();
      transaction.update(child.ref, { status: 'cancelled', updatedAtMs: now, finishedAtMs: now, leaseExpiresAtMs: 0, leaseTokenHash: '',
        ...(childData.status === 'running' && childData.settled !== true ? { actualCostCents: count(childData.reservedCents), costEstimated: true, settled: true } : {}) });
    }
    transaction.set(configRef(orgId), { activeExecutionIds: activeIds(config.data()).filter(value => !cancelledIds.has(value)) }, { merge: true });
    return { id, status: target };
  });
  if (action === 'approve' || action === 'cancel') {
    const snapshot = await ref.get();
    const parentId = snapshot.data()?.parentExecutionId;
    if (action === 'approve') await emit20(orgId, {
      source: 'operations', type: 'task_completed', id: id + ':approved',
      correlation: parentId || id, occurredAt: snapshot.data()?.updatedAtMs || Date.now(),
    });
    if (typeof parentId === 'string') await queueParentConsolidation(orgId, parentId);
  }
  return result;
}
