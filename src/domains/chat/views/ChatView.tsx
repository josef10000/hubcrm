import '../chat-polish.css';
import { useAuth } from '@auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { openAgentConversation, type AgentRecipient } from '../agentConversations';
import { toast } from 'sonner';
import React, { useState, useEffect } from 'react';
import { useUI } from '@/contexts/UIContext';
import { useChatList } from '@/hooks/useChatList';
import ChatSidebar from '@chat/components/ChatSidebar';
import ChatWindow from '@chat/components/ChatWindow';
import { Chat } from '@/types/chat.types';
import { useSearchParams } from 'react-router-dom';

export default function ChatView() {
  const { setFocusMode, focusMode, setSidebarOpen } = useUI();
  const { chats, loading } = useChatList();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, userProfile } = useAuth();
  const [selectedChatId, setSelectedChatId] = useState<string | null>(() => searchParams.get('chatId'));
  const [agents, setAgents] = useState<AgentRecipient[]>([]);
  const [openingAgent, setOpeningAgent] = useState(false);
  useEffect(() => {
    if (!userProfile?.orgId) return;
    return onSnapshot(doc(db, 'organizations', userProfile.orgId, 'agent_office', 'config'), snapshot => {
      const entries = snapshot.data()?.agents;
      setAgents(Array.isArray(entries) ? entries.filter(item => typeof item.id === 'string' && typeof item.name === 'string') : []);
    });
  }, [userProfile?.orgId]);
  async function selectAgent(agentId: string) {
    const agent = agents.find(item => item.id === agentId);
    if (!agent || !userProfile?.orgId || !user || openingAgent) return;
    setOpeningAgent(true);
    try {
      const id = await openAgentConversation(userProfile.orgId, user.uid, agent);
      setSelectedChatId(id);
      setSearchParams({ agentId }, { replace: true });
    } catch { toast.error('Não foi possível abrir a conversa do agente.'); }
    finally { setOpeningAgent(false); }
  }
  useEffect(() => {
    const agentId = searchParams.get('agentId');
    if (agentId && agents.length && !selectedChatId) void selectAgent(agentId);
  }, [searchParams, agents, selectedChatId]);
  // Ativar Modo Foco ao entrar no Chat e fechar a sidebar do CRM
  useEffect(() => {
    const originalFocus = focusMode;
    setFocusMode(true);
    setSidebarOpen(false);

    return () => {
      setFocusMode(originalFocus);
    };
  }, []);

  const selectedChat = chats.find(c => c.id === selectedChatId) || null;

  return (
    <div data-conversation-open={Boolean(selectedChatId)} className="hub-chat m-2 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-[2rem] border border-gray-200 bg-white shadow-2xl animate-in fade-in duration-500 dark:border-white/10 dark:bg-black/40 dark:backdrop-blur-xl">
      <div className="flex min-h-0 flex-1">
        <ChatSidebar chats={chats} loading={loading} selectedId={selectedChatId} onSelect={setSelectedChatId} />
        <ChatWindow chatId={selectedChatId} chat={selectedChat} onBack={() => { setSelectedChatId(null); setSearchParams({}, { replace: true }); }} />
      </div>
    </div>
  );
}
