import { z } from 'zod';
import { parseInput } from './errors.js';
import { createExecution } from './executions.js';
import { digest } from './security.js';
import { connectionRef, executionRef, gatewayRef, readCredential, readPolicy } from './store.js';

const id = z.string().regex(/^[1-9]\d{0,15}$/);
const telegram = z
  .object({
    botId: id,
    sender: id,
    messageId: id,
    text: z.string().trim().min(1).max(20000).optional(),
  })
  .strict();

// Gateway authentication precedes this handler. Re-check routing here in case access
// changed during transcription. The caller cannot choose the agent or execution ID.
export async function incomingTelegram(orgId: string, value: unknown) {
  const input = parseInput(telegram, value);
  const denied = { accepted: false };
  const connection = (await connectionRef(orgId, 'telegram').get()).data();
  if (
    !connection?.enabled ||
    connection.status !== 'configured' ||
    !connection.credentialConfigured ||
    !Array.isArray(connection.telegramUsers) ||
    !connection.telegramUsers.includes(input.sender) ||
    !connection.agentId ||
    (await readPolicy(orgId)).paused
  )
    return denied;
  const token = await readCredential(orgId, 'telegram');
  if (!token?.startsWith(input.botId + ':')) return denied;
  const owner = (await gatewayRef(orgId).get()).data()?.createdByUid;
  if (typeof owner !== 'string') return denied;
  const requestKey = 'tg-' + digest([input.botId, input.sender, input.messageId].join(':'));
  if (!input.text) {
    if (!connection.autoReply) return denied;
    const executionId = digest(`${owner}:telegram:${requestKey}`).slice(0, 48);
    const item = (await executionRef(orgId, executionId).get()).data();
    if (
      !item ||
      item.source !== 'telegram' ||
      item.agentId !== connection.agentId ||
      item.requestKey !== requestKey ||
      item.status !== 'completed'
    )
      return denied;
    return { accepted: true, reply: String(item.resultText || 'Tarefa concluída.').slice(0, 3800) };
  }
  await createExecution(orgId, owner, {
    requestKey,
    source: 'telegram',
    agentId: connection.agentId,
    messageId: input.messageId,
    title: input.text.slice(0, 160),
    instructions: input.text,
    kind: 'general',
  });
  return {
    accepted: true,
    reply: connection.autoReply
      ? `Pedido #${input.messageId} recebido. Confira em Operações. Após a aprovação, use /resultado ${input.messageId}.`
      : undefined,
  };
}
