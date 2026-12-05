import type { AgentStatus } from "../officeModel";

export function nightIntensity(value: number) {
  return Number.isFinite(value) ? Math.max(25, Math.min(100, value)) : 75;
}

export function compactAgentState(status: AgentStatus, focused: boolean) {
  switch (status) {
    case "working":
      return { label: "Em tarefa", color: 0x448dcc };
    case "review":
      return { label: "Revisão", color: 0xe2ad4e };
    case "blocked":
      return { label: "Bloqueado", color: 0xd85c56 };
    case "break":
      return { label: focused ? "Descanso" : "", color: 0xa28cb7 };
    case "offline":
      return { label: focused ? "Offline" : "", color: 0x889195 };
    default:
      return { label: "", color: 0x86a798 };
  }
}
