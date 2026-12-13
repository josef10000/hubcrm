import { z } from 'zod';
import { db } from '../_utils/firebase.js';
import { orgRef } from '../_operations/store.js';
import { parseInput, OperationsError } from '../_operations/errors.js';
import { createExecution } from '../_operations/executions.js';
import { agentIdSchema, requestKeySchema } from '../../src/shared/operations/contracts.js';
import { brDay, type Delivery, type PulsePreferences, type PulseConfig } from '../../src/shared/intelligence.js';
import { intelligence, intelligenceRange } from './intelligenceReport.js';

const cadence = z.enum(['daily', 'weekly', 'monthly']);
const windowKey = z.enum(['today', 'daily', 'weekly', 'monthly']);
const preferences = z.object({
  periods: z.array(cadence).max(3),
  channels: z.array(z.enum(['chat', 'telegram', 'whatsapp'])).max(3),
});
const settings = (org: string) => orgRef(org).collection('operations').doc('pulse');
function ready(org: string) {
  const list: Delivery[] = ['chat'];
  const env = process.env;
  if (env.PULSE_ORG_ID !== org) return list;
  if (env.PULSE_TELEGRAM_TOKEN && env.PULSE_TELEGRAM_CHAT_ID) list.push('telegram');
  if (
    env.PULSE_EVOLUTION_URL?.startsWith('https://') &&
    env.PULSE_EVOLUTION_INSTANCE &&
    env.PULSE_EVOLUTION_KEY &&
    env.PULSE_WHATSAPP_NUMBER
  )
    list.push('whatsapp');
  return list;
}
export async function handleInsights(org: string, uid: string, op: string, raw: unknown) {
  const root = orgRef(org);
  if (op === 'intelligence') return intelligence(org, parseInput(z.object({ window: windowKey }), raw).window);
  if (op === 'intelligence-range') {
    const { from, to } = parseInput(z.object({ from: z.iso.date(), to: z.iso.date() }), raw);
    const start = Date.parse(from + 'T00:00:00-03:00');
    const end = Date.parse(to + 'T23:59:59.999-03:00');
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || end - start > 31 * 86400000 || end > Date.now() + 86400000)
      throw new OperationsError(400, 'invalid_period', 'Período inválido. Escolha até 31 dias anteriores à data atual.');
    return intelligenceRange(org, from, to);
  }
  if (op === 'insight-action') {
    const { agentId, window, requestKey } = parseInput(
      z.object({ agentId: agentIdSchema, window: windowKey, requestKey: requestKeySchema }),
      raw,
    );
    const report = await intelligence(org, window);
    const task = await createExecution(org, uid, {
      agentId,
      requestKey,
      source: 'hub',
      kind: 'general',
      title: 'Analisar Pulse · ' + report.to,
      instructions:
        'Analise os indicadores agregados e sugira três ações justificadas. Apenas recomende, sem executar alterações. ' +
        report.from +
        ' a ' +
        report.to +
        '. ' +
        report.summary +
        ' ' +
        report.signals.map((s) => s.evidence).join(' '),
    });
    return { id: task.id, status: task.status };
  }
  if (op === 'pulse-save') {
    const value = parseInput(preferences, raw);
    const batch = db.batch();
    batch.set(settings(org), { ...value, uid });
    batch.create(root.collection('enterpriseAudit').doc(), {
      title: 'Preferências do Pulse atualizadas',
      actor: uid,
      at: Date.now(),
      status: value.periods.length ? 'ativo' : 'pausado',
    });
    await batch.commit();
    return { saved: true };
  }
  const [doc, history] = await Promise.all([
    settings(org).get(),
    root.collection('enterprisePulse').orderBy('at', 'desc').limit(12).get(),
  ]);
  const config = preferences.safeParse(doc.data());
  return {
    ...(config.success ? config.data : { periods: [], channels: [] }),
    ready: ready(org),
    history: history.docs.map((d) => ({
      at: d.get('at'),
      summary: d.get('summary'),
      deliveries: d.get('deliveries'),
    })),
  } satisfies PulseConfig;
}
async function send(org: string, uid: string, id: string, channel: Delivery, text: string) {
  if (!ready(org).includes(channel)) return 'aguardando conexão';
  if (channel === 'chat') {
    const root = orgRef(org);
    const chat = root.collection('chats').doc('pulse_' + uid);
    const createdAt = new Date();
    const message = {
      text: 'Seu resumo está disponível na Central de negócios · Pulse.',
      senderId: 'hub-pulse',
      senderName: 'Hub Pulse',
      createdAt,
    };
    await db.runTransaction(async (tx) => {
      const doc = await tx.get(chat);
      if (
        doc.exists &&
        (doc.get('type') !== 'direct' || doc.get('members')?.length !== 1 || doc.get('members')[0] !== uid)
      )
        throw new Error('invalid chat');
      tx.set(
        chat,
        {
          ...(doc.exists
            ? {}
            : { name: 'Hub Pulse', type: 'direct', members: [uid], adminIds: [uid], createdAt, orgId: org }),
          updatedAt: createdAt,
          lastMessage: message,
          ['unreadCount']: { [uid]: 1 },
        },
        { merge: true },
      );
      tx.set(chat.collection('messages').doc(id), { ...message, type: 'text', isBot: true, status: 'sent' });
    });
  } else {
    const env = process.env;
    const tg = channel === 'telegram';
    const url = tg
      ? 'https://api.telegram.org/bot' + env.PULSE_TELEGRAM_TOKEN + '/sendMessage'
      : env.PULSE_EVOLUTION_URL!.replace(/\/$/, '') +
        '/message/sendText/' +
        encodeURIComponent(env.PULSE_EVOLUTION_INSTANCE!);
    const res = await fetch(url, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(6000),
      headers: { 'Content-Type': 'application/json', ...(!tg ? { apikey: env.PULSE_EVOLUTION_KEY! } : {}) },
      body: JSON.stringify(
        tg ? { chat_id: env.PULSE_TELEGRAM_CHAT_ID, text } : { number: env.PULSE_WHATSAPP_NUMBER, text },
      ),
    });
    if (!res.ok) throw new Error('provider error');
  }
  return 'enviado';
}
export async function schedulePulse(org: string, now = Date.now()) {
  const config = (await settings(org).get()).data();
  if (!config?.uid) return;
  const { periods, channels }: PulsePreferences = parseInput(preferences, config);
  if (!periods.length) return;
  const uid = config.uid as string;
  if (uid !== org && (await db.collection('profiles').doc(uid).get()).get('orgId') !== org)
    throw new OperationsError(403, 'scope', 'Organização não autorizada.');
  const today = brDay(now);
  const root = orgRef(org);
  for (const key of new Set(periods)) {
    if ((key === 'weekly' && new Date(today).getUTCDay() !== 1) || (key === 'monthly' && !today.endsWith('-01')))
      continue;
    const id = key + '_' + today;
    const doc = root.collection('enterprisePulse').doc(id);
    const report = await intelligence(org, key, now);
    const summary = report.from + ' a ' + report.to + ' · ' + report.summary;
    const claimed = await db.runTransaction(async (tx) => {
      if ((await tx.get(doc)).exists) return false;
      tx.create(doc, {
        summary,
        at: now,
        deliveries: Object.fromEntries(channels.map((c) => [c, 'em processamento'])),
      });
      tx.create(db.collection('system_alerts').doc(), {
        title: 'Hub Pulse',
        message: 'Resumo disponível para o proprietário.',
        userId: uid,
        targetRoles: [],
        type: 'info',
        createdAt: now,
        orgId: org,
        link: '/business?tab=pulse',
      });
      return true;
    });
    if (claimed)
      await Promise.all(
        [...new Set(channels)].map(async (c) => {
          const status = await send(org, uid, id, c, summary).catch(() => 'falha · confira o destino');
          await doc.update({ ['deliveries.' + c]: status });
        }),
      );
  }
}
