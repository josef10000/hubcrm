import { createContext, useContext } from "react";
import { officePortrait } from "@nexus";
import type { AgentRecipient } from "../agentConversations";
export const AgentsContext = createContext<AgentRecipient[]>([]);
export function OfficeAvatar({ id }: { id: string }) {
  const agent = useContext(AgentsContext).find((a) => a.id === id);
  if (typeof agent?.look !== "number" || !agent.color)
    return <span aria-label="Agente">{agent?.name?.slice(0, 1) || "◉"}</span>;
  return (
    <img
      src={officePortrait(agent.look, agent.color, agent.appearance, agent.name)}
      alt={agent.name}
      className="h-full w-full object-contain"
      style={{
        imageRendering: "pixelated",
        transform: "scale(1.35)",
        transformOrigin: "50% 18%",
      }}
    />
  );
}
