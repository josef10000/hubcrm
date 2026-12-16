import type {OfficeAppearance} from '@nexus';
import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface AgentRecipient { id: string; name: string; role: string; look?:number; color?:string; appearance?: OfficeAppearance }
/** Stable, private thread per user and agent. The future runtime routes by agentId, never by display name. */
export async function openAgentConversation(orgId: string, uid: string, agent: AgentRecipient) {
  const id = `agent_${uid.length}_${encodeURIComponent(uid)}_${encodeURIComponent(agent.id)}`;
  const ref = doc(db, 'organizations', orgId, 'chats', id);
  await runTransaction(db, async transaction => {
    const existing = await transaction.get(ref);
    if (existing.exists()) return;
    transaction.set(ref, {
      name: agent.name, type: 'direct', orgId, members: [uid], adminIds: [uid],
      agentId: agent.id, agentRole: agent.role, routingMode: 'agent',
      description: `Conversa direta com ${agent.name}`, lastMessage: null,
      unreadCount: {}, unreadMentions: {}, lastRead: {},
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
  });
  return id;
}
