import '../chat-polish.css';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import {readLocalOfficeConfiguration,useOfficeRuntime} from '@nexus';
import { useAuth } from '@auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { openAgentConversation, type AgentRecipient } from '../agentConversations';
import { toast } from 'sonner';
import React, { useState, useEffect, useRef } from 'react';
import { useUI } from '@/contexts/UIContext';
import { useChatList } from '@/hooks/useChatList';
import ChatSidebar from '@chat/components/ChatSidebar';
import ChatWindow from '@chat/components/ChatWindow';
import { Chat } from '@/types/chat.types';
import { useSearchParams } from 'react-router-dom';

import {PreviewContext,type Preview} from '../workspace/HubReferences';
import {AgentsContext} from '../workspace/OfficeAvatar';
export default function ChatView() {
  const { setFocusMode, focusMode, setSidebarOpen } = useUI();
  const { chats, loading } = useChatList();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, userProfile } = useAuth();
  const [selectedChatId, setSelectedChatId] = useState<string | null>(() => searchParams.get('chatId'));
  const [configuredAgents, setAgents] = useState<AgentRecipient[]>([]);
  const runtime=useOfficeRuntime(userProfile?.orgId);
  const agents = React.useMemo(() => runtime.snapshot?.agents.map(incoming => ({
    ...configuredAgents.find(configured => configured.id === incoming.id),
    ...incoming,
  })) ?? configuredAgents, [runtime.snapshot, configuredAgents]);
  const [openingAgent, setOpeningAgent] = useState(false);
  useEffect(() => {
    if (!userProfile?.orgId) {setAgents([]);return;}
    const local=readLocalOfficeConfiguration(localStorage,userProfile.uid).agents;
    setAgents(local);
    return onSnapshot(doc(db, 'organizations', userProfile.orgId, 'agent_office', 'config'), snapshot => {
      const entries = snapshot.data()?.agents;
      setAgents(Array.isArray(entries) ? entries.filter(item => typeof item.id === 'string' && typeof item.name === 'string') : local);
    },()=>setAgents(local));
  }, [userProfile?.orgId,userProfile?.uid]);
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

  const [preview,setPreview]=useState<Preview|null>(null);
  const previewRef = useRef<HTMLElement>(null);
  useOutsideDismiss(Boolean(preview), () => setPreview(null), previewRef);
  useEffect(()=>{setPreview(null);},[selectedChatId,userProfile?.orgId]);

  const selectedChat = chats.find(c => c.id === selectedChatId) || null;

  return (
    <AgentsContext.Provider value={agents}><PreviewContext.Provider value={setPreview}><div data-conversation-open={Boolean(selectedChatId)} className="hub-chat m-2 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-[2rem] border border-gray-200 bg-white shadow-2xl animate-in fade-in duration-500 dark:border-white/10 dark:bg-black/40 dark:backdrop-blur-xl">
      <div className="flex min-h-0 flex-1">
        <ChatSidebar chats={chats} loading={loading} selectedId={selectedChatId} onSelect={setSelectedChatId} />
        <ChatWindow key={selectedChatId} chatId={selectedChatId} chat={selectedChat} onOpenChat={id=>{setSelectedChatId(id);setSearchParams({chatId:id},{replace:true});}} onBack={() => { setSelectedChatId(null); setSearchParams({}, { replace: true }); }} />
        {preview&&<aside ref={previewRef} aria-label="Prévia" className="fixed inset-2 z-50 overflow-auto rounded-2xl bg-surface-elevated p-5 shadow-xl lg:static lg:w-80 lg:shrink-0"><button autoFocus onClick={()=>setPreview(null)}>Fechar prévia</button><h2 className="my-4 font-semibold">{preview.title}</h2><p className="mb-4 whitespace-pre-wrap">{preview.detail}</p>{/^\/[a-z0-9]/i.test(preview.path)&&!preview.path.includes('\\')&&<a className="block py-3 text-teal-500" href={preview.path} target="_blank" rel="noopener noreferrer">Abrir no Hub ↗</a>}{preview.actions}</aside>}
      </div>
    </div></PreviewContext.Provider></AgentsContext.Provider>
  );
}
