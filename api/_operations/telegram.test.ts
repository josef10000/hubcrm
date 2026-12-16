import { describe, expect, it, vi } from 'vitest';
const { queue, execution, route } = vi.hoisted(() => ({
  queue: vi.fn(),
  execution: vi.fn(),
  route: {
    enabled: true,
    status: 'configured',
    credentialConfigured: true,
    telegramUsers: ['5'],
    agentId: 'agent',
    autoReply: true,
  },
}));
vi.mock('./executions.js', () => ({ createExecution: queue }));
vi.mock('./store.js', () => ({
  gatewayRef: () => ({ get: async () => ({ data: () => ({ createdByUid: 'owner' }) }) }),
  connectionRef: () => ({ get: async () => ({ data: () => route }) }),
  executionRef: (_org: string, key: string) => ({ get: async () => ({ data: () => execution(key) }) }),
  readCredential: async () => '123:dummy',
  readPolicy: async () => ({ paused: false }),
}));
import { incomingTelegram } from './telegram';
const input = { sender: '5', messageId: '19', botId: '123' };
describe('Telegram gateway', () => {
  it('refuses routing overrides, other bots, and unlisted identities', async () => {
    await expect(incomingTelegram('org', { ...input, agentId: 'other' })).rejects.toThrow();
    expect(await incomingTelegram('org', { ...input, sender: '4', text: 'teste' })).toEqual({ accepted: false });
    expect(await incomingTelegram('org', { ...input, botId: '999', text: 'teste' })).toEqual({ accepted: false });
    expect(queue).not.toHaveBeenCalled();
  });
  it('binds a stable queue key to bot, sender and message and only returns approved output', async () => {
    await incomingTelegram('org', { ...input, text: 'texto' });
    const request = queue.mock.calls[0][2];
    expect(request).toMatchObject({
      agentId: 'agent',
      kind: 'general',
      source: 'telegram',
      instructions: 'texto',
    });
    const task = { ...request, resultText: 'resposta', status: 'awaiting_review' };
    execution.mockReturnValue(task);
    expect(await incomingTelegram('org', input)).toEqual({ accepted: false });
    execution.mockReturnValue({ ...task, status: 'completed' });
    expect(await incomingTelegram('org', { ...input, messageId: '20' })).toEqual({ accepted: false });
    expect(await incomingTelegram('org', input)).toEqual({ accepted: true, reply: 'resposta' });
  });
});
