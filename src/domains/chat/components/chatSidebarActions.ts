import { collection, deleteDoc, doc, getDocs, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Chat } from '@/types/chat.types';

const CHAT_BATCH_SIZE = 450;

async function deleteMessages(orgId: string, chatId: string) {
  const messagesRef = collection(db, 'organizations', orgId, 'chats', chatId, 'messages');
  const snapshot = await getDocs(messagesRef);
  let batch = writeBatch(db);
  let count = 0;

  for (const message of snapshot.docs) {
    batch.delete(message.ref);
    count++;
    if (count % CHAT_BATCH_SIZE === 0) {
      await batch.commit();
      batch = writeBatch(db);
    }
  }
  if (count % CHAT_BATCH_SIZE !== 0) await batch.commit();
  return count;
}

export async function toggleChatMute(orgId: string, uid: string, chat: Chat) {
  const muted = chat.muted?.[uid] || false;
  await updateDoc(doc(db, 'organizations', orgId, 'chats', chat.id), {
    [`muted.${uid}`]: !muted,
  });
  return muted;
}

export async function clearChatHistory(orgId: string, chat: Chat) {
  const count = await deleteMessages(orgId, chat.id);
  await updateDoc(doc(db, 'organizations', orgId, 'chats', chat.id), {
    lastMessage: null,
    pinnedMessages: [],
  });
  return count;
}

export async function deleteChatAndMessages(orgId: string, chat: Chat) {
  await deleteDoc(doc(db, 'organizations', orgId, 'chats', chat.id));
  try {
    await deleteMessages(orgId, chat.id);
  } catch (error) {
    console.warn('Aviso: Algumas mensagens não puderam ser limpas, mas o chat foi excluído:', error);
  }
}

export async function leaveChat(orgId: string, uid: string, chat: Chat) {
  const members = chat.members.filter(memberId => memberId !== uid);
  await updateDoc(doc(db, 'organizations', orgId, 'chats', chat.id), { members });
}
