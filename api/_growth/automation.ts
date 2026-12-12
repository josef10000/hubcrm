import { FieldPath, FieldValue } from 'firebase-admin/firestore';
import { db } from '../_utils/firebase.js';
import { orgRef, readAgents } from '../_operations/store.js';
import { createExecution } from '../_operations/executions.js';
import { digest } from '../_operations/security.js';
import { OperationsError, parseInput, record, safeId } from '../_operations/errors.js';
import {
  actions,
  flowSchema,
  nextState,
  dailyEvent,
  isPaidEvent,
  type Flow,
  type Run,
} from '../../src/shared/automation.js';

type StoredFlow = Flow & { uid: string; since: number; cursorId: string };
type StoredRun = Run & { uid: string };
const flows = (org: string) => orgRef(org).collection('enterpriseAutomations');
const runs = (org: string) => orgRef(org).collection('enterpriseAutomationRuns');
const day = 86400000;
const conflict = () =>
  new OperationsError(409, 'automation_conflict', 'O fluxo mudou. Atualize antes de continuar.');

async function start(org: string, flow: StoredFlow, event: string) {
  const id = digest(JSON.stringify([flow.id, flow.trigger, event]));
  const ref = runs(org).doc(id);
  const fresh = await db.runTransaction(async (tx) => {
    const [existing, current] = await Promise.all([tx.get(ref), tx.get(flows(org).doc(flow.id))]);
    if (existing.exists) return false;
    if (current.data()?.revision !== flow.revision || !current.data()?.enabled) throw conflict();
    const now = Date.now();
    const run: StoredRun = {
      id,
      flow,
      uid: flow.uid,
      event,
      status: 'running',
      index: 0,
      createdAt: now,
      nextAt: now,
      attempts: 1,
      error: '',
      log: [],
    };
    tx.create(ref, run);
    return true;
  });
  if (fresh) await advance(org, id);
  return { id };
}

async function advance(org: string, id: string) {
  const ref = runs(org).doc(id);
  for (let i = 0; i < 10; i++) {
    const original = (await ref.get()).data() as StoredRun | undefined;
    if (!original || !original.nextAt || original.nextAt > Date.now()) return;
    const step = original.flow.steps[original.index];
    const key = original.id + '-' + original.index;
    const message = step.text.replaceAll('{{evento}}', () => original.event);
    try {
      // The same key is reused after timeouts. Never claim that queuing completes the step.
      const execution =
        step.kind === 'agent'
          ? await createExecution(org, original.uid, {
              requestKey: key,
              title: original.flow.name,
              agentId: step.agentId,
              instructions: message,
              source: 'hub',
              kind: 'general',
            })
          : null;
      const again = await db.runTransaction(async (tx) => {
        const run = (await tx.get(ref)).data() as StoredRun;
        if (run.index !== original.index || run.status !== original.status || run.attempts !== original.attempts)
          return false;
        const now = Date.now();
        if (step.kind === 'wait' && run.status !== 'waiting') {
          tx.update(ref, { status: 'waiting', nextAt: now + Number(step.text) * day });
          return false;
        }
        if (step.kind === 'approval') {
          tx.update(ref, { status: 'approval', nextAt: 0 });
          return false;
        }
        if (execution && execution.status !== 'completed') {
          const failed = ['failed', 'cancelled'].includes(execution.status);
          tx.update(ref, {
            status: failed ? 'failed' : 'agent',
            nextAt: failed ? 0 : now + 60000,
            error: failed ? 'Revise a execução em Operações antes de retomar.' : '',
          });
          return false;
        }
        if (step.kind === 'task') {
          tx.update(db.collection('profiles').doc(run.uid), {
            'nexusData.tasks': FieldValue.arrayUnion({
              id: key,
              label: message,
              completed: false,
              createdAt: now,
            }),
          });
        }
        if (step.kind === 'alert') {
          tx.create(db.collection('system_alerts').doc(digest(org + key)), {
            title: run.flow.name,
            message,
            userId: run.uid,
            targetRoles: [],
            type: 'info',
            createdAt: now,
            orgId: org,
            link: '/business',
          });
        }
        const next = nextState(run, now, actions[step.kind]);
        tx.set(ref, next);
        return next.status === 'running';
      });
      if (!again) return;
    } catch (error) {
      await db.runTransaction(async (tx) => {
        const run = (await tx.get(ref)).data() as StoredRun;
        if (run.index !== original.index || run.status !== original.status || run.attempts !== original.attempts)
          return;
        tx.update(ref, {
          status: 'failed',
          nextAt: 0,
          error:
            error instanceof OperationsError
              ? error.message
              : 'Falha ao executar a etapa. Confira a conexão e tente novamente.',
        });
      });
      return;
    }
  }
}

async function trigger(org: string, flow: StoredFlow) {
  if (flow.trigger === 'manual') return;
  if (flow.trigger === 'daily') return start(org, flow, dailyEvent(Date.now()));
  let q = orgRef(org)
    .collection(flow.trigger)
    .where('paidAt', '>=', flow.since)
    .orderBy('paidAt')
    .orderBy(FieldPath.documentId());
  if (flow.cursorId) q = q.startAfter(flow.since, flow.cursorId);
  const page = await q.limit(25).get();
  for (const row of page.docs) {
    if (isPaidEvent(flow.trigger, row.data().status)) await start(org, flow, row.id);
  }
  const last = page.docs.at(-1);
  if (last)
    await db.runTransaction(async (tx) => {
      const ref = flows(org).doc(flow.id);
      const current = (await tx.get(ref)).data();
      if (
        current?.revision === flow.revision &&
        current.since === flow.since &&
        current.cursorId === flow.cursorId
      )
        tx.update(ref, { since: last.data().paidAt, cursorId: last.id });
    });
}

export async function runAutomations(org: string) {
  const [active, due] = await Promise.all([
    flows(org).where('enabled', '==', true).get(),
    runs(org).where('nextAt', '>', 0).where('nextAt', '<=', Date.now()).orderBy('nextAt').limit(25).get(),
  ]);
  const results = await Promise.allSettled([
    ...active.docs.map((doc) => trigger(org, doc.data() as StoredFlow)),
    ...due.docs.map((doc) => advance(org, doc.id)),
  ]);
  if (results.some((r) => r.status === 'rejected')) throw new Error('automation_batch_failed');
}

export async function automation(org: string, input: unknown, uid: string) {
  const body = record(input);
  if (body.action === 'list') {
    const [all, history, agents, pending] = await Promise.all([
      flows(org).get(),
      runs(org).orderBy('createdAt', 'desc').limit(50).get(),
      readAgents(org),
      runs(org).where('status', 'in', ['approval', 'failed']).limit(100).get(),
    ]);
    return {
      flows: all.docs.map((d) => d.data()),
      runs: [...new Map([...history.docs, ...pending.docs].map((d) => [d.id, d.data()])).values()],
      agents: agents.map(({ id, name }) => ({ id, name })),
    };
  }
  if (body.action === 'save') {
    const flow = parseInput(flowSchema, body.flow);
    const ref = flows(org).doc(flow.id);
    return db.runTransaction(async (tx) => {
      const previous = (await tx.get(ref)).data();
      if ((previous?.revision ?? 0) !== flow.revision) throw conflict();
      const keep = previous && flow.enabled && previous.enabled && flow.trigger === previous.trigger;
      const stored = {
        ...flow,
        revision: flow.revision + 1,
        uid,
        since: keep ? previous.since : Date.now(),
        cursorId: keep ? previous.cursorId : '',
      };
      tx.set(ref, stored);
      tx.create(orgRef(org).collection('enterpriseAudit').doc(), {
        title: 'Automação · ' + flow.name,
        actor: uid,
        at: Date.now(),
        status: flow.enabled ? 'ativa' : 'pausada',
        revision: stored.revision,
      });
      return stored;
    });
  }
  const id = safeId(body.id);
  if (body.action === 'start' || body.action === 'sync') {
    const flow = (await flows(org).doc(id).get()).data() as StoredFlow;
    if (!flow?.enabled || flow.revision !== body.revision) throw conflict();
    if (body.action === 'sync') {
      await trigger(org, flow);
      return { id };
    }
    return start(org, flow, 'manual-' + safeId(body.key));
  }
  if (!['retry', 'approve', 'cancel', 'refresh'].includes(String(body.action))) throw conflict();
  const ref = runs(org).doc(id);
  await db.runTransaction(async (tx) => {
    const run = (await tx.get(ref)).data() as StoredRun;
    if (!run || run.index !== body.index || run.status !== body.status) throw conflict();
    if (body.action === 'cancel' && ['waiting', 'failed', 'approval'].includes(run.status)) {
      tx.update(ref, { status: 'cancelled', nextAt: 0 });
      return;
    }
    if (body.action === 'approve' && run.status === 'approval') {
      tx.set(ref, nextState(run, Date.now(), 'Aprovado'));
      return;
    }
    if (body.action === 'retry' && run.status === 'failed') {
      tx.update(ref, {
        status: 'running',
        nextAt: Date.now(),
        attempts: run.attempts + 1,
        error: '',
        log: [...run.log, 'Nova tentativa'].slice(-30),
      });
      return;
    }
    if (body.action === 'refresh' && run.status === 'agent') {
      tx.update(ref, { nextAt: Date.now() });
      return;
    }
    if (body.action === 'refresh' && run.nextAt && run.nextAt <= Date.now()) return;
    throw conflict();
  });
  await advance(org, id);
  return { id };
}
