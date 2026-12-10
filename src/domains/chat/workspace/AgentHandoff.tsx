import { useContext, useState } from "react";
import { useAuth } from "@auth";
import { AgentsContext } from "./OfficeAvatar";
import { openAgentConversation } from "../agentConversations";
import { useChatStore } from "@/store/useChatStore";
import { toast } from "sonner";
import type { ChatMessage } from "@/types/chat.types";
import { HubSelect } from '@/shared/components/HubSelect';
export function AgentHandoff({
  messages,
  chatId,
  agentId,
  open,
}: {
  messages: ChatMessage[];
  chatId: string;
  agentId?: string;
  open: (id: string) => void;
}) {
  const agents = useContext(AgentsContext);
  const { user, userProfile } = useAuth();
  const [busy, setBusy] = useState(false);
  async function handoff(id: string) {
    const agent = agents.find((a) => a.id === id);
    if (!agent || !user || !userProfile?.orgId || busy) return;
    setBusy(true);
    try {
      const target = await openAgentConversation(
        userProfile.orgId,
        user.uid,
        agent,
      );
      const context = messages
        .filter((m) => !m.isDeleted)
        .map((m) =>
          [
            m.senderName + " — " + (m.transcription || m.text || "Anexo"),
            ...(m.attachments || []),
            location.origin +
              "/chat?" +
              new URLSearchParams({ chatId, messageId: m.id }),
          ].join("\n"),
        )
        .join("\n\n");
      const store = useChatStore.getState();
      store.setDraft(
        target,
        [store.drafts[target], context].filter(Boolean).join("\n\n"),
      );
      open(target);
      toast.success("Contexto adicionado ao rascunho.");
    } catch {
      toast.error("Não foi possível abrir o agente.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <HubSelect
      aria-label="Continuar com outro agente"
      value=""
      disabled={busy}
      className="max-w-44 rounded bg-surface-elevated p-2"
      onChange={(e) => void handoff(e.target.value)}
    >
      <option value="">Continuar com…</option>
      {agents
        .filter((a) => a.id !== agentId)
        .map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
    </HubSelect>
  );
}
