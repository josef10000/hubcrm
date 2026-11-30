import { beforeEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ exists: false, set: vi.fn(), path: vi.fn() }));
vi.mock('@/lib/firebase', () => ({ db: {} }));
vi.mock('firebase/firestore', () => ({
  doc: (...args: unknown[]) => { mocks.path(...args); return 'ref'; },
  serverTimestamp: () => 'timestamp',
  runTransaction: (_db: unknown, callback: (transaction: unknown) => unknown) => callback({ get: async () => ({ exists: () => mocks.exists }), set: mocks.set }),
}));
import { openAgentConversation } from './agentConversations';
beforeEach(() => { vi.clearAllMocks(); mocks.exists = false; });
it('routes a private conversation to the selected agent, without a master-agent relay', async () => {
  const id = await openAgentConversation('org', 'user', { id: 'writer', name: 'Autor', role: 'Conteúdo' });
  expect(mocks.path).toHaveBeenCalledWith({}, 'organizations', 'org', 'chats', id);
  expect(mocks.set).toHaveBeenCalledWith('ref', expect.objectContaining({ members: ['user'], agentId: 'writer', routingMode: 'agent' }));
});
it('reuses the same agent conversation and preserves its existing history', async () => {
  mocks.exists = true;
  const first = await openAgentConversation('org', 'user', { id: 'writer', name: 'Autor', role: '' });
  const second = await openAgentConversation('org', 'user', { id: 'writer', name: 'Novo nome', role: '' });
  expect(first).toBe(second);
  expect(mocks.set).not.toHaveBeenCalled();
});
