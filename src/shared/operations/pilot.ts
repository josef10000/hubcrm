import type { Agent, Pilot, ToolName } from './contracts';

export const pilotLevels = ['Observador', 'Consultor', 'Assistente', 'Autônomo', 'Supervisor'];
export const pilotDetails = [
  'Acompanha a operação sem iniciar execuções.',
  'Analisa e sugere. Acesso apenas à consulta de execuções e resultados sujeitos à revisão.',
  'Aguarda sua autorização antes de executar cada pedido e entrega o resultado para revisão.',
  'Executa pedidos com as ferramentas liberadas, sem delegar.',
  'Pode delegar quando a ferramenta estiver habilitada. Cada agente segue seus próprios limites.',
];

// Legacy agents default to requiring owner approval. New profiles start disabled.
export function pilotFor(agent: { pilot?: Pilot }): Pilot {
  return agent.pilot ?? { level: 2, start: '00:00', end: '00:00', taskLimitCents: 100, reviewTools: [] };
}

const localClock = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', hourCycle: 'h23', hour: '2-digit', minute: '2-digit',
});

export function insideWindow({ start, end }: Pilot, now: number) {
  const time = localClock.format(now);
  if (start === end) return true;
  return start < end ? time >= start && time < end : time >= start || time < end;
}

export function allowsTool(level: number, tool: ToolName) {
  if (level === 0) return false;
  if (level === 1) return tool === 'execution.read';
  return tool !== 'agent.delegate' || level === 4;
}

type AgentAccess = Pick<Agent, 'pilot' | 'enabled' | 'tools' | 'updatedAtMs'>;

export function needsAuthorization(agent: AgentAccess) {
  const pilot = pilotFor(agent);
  return pilot.level === 2 || agent.tools.some(tool => allowsTool(pilot.level, tool) && pilot.reviewTools.includes(tool));
}

export function pilotGate(agent: AgentAccess, execution: {
  source?: string; contextProductId?:string; authorizedAtMs?: number; authorizedVersion?: number;
}, now: number) {
  const pilot = pilotFor(agent);
  if (!agent.enabled || pilot.level === 0 || !pilot.taskLimitCents) return 'blocked';
  if(execution.contextProductId && (pilot.level<2 || !agent.tools.includes('product.read')))return 'blocked';
  if ((execution.contextProductId || execution.source === 'telegram' || needsAuthorization(agent)) && (!execution.authorizedAtMs || execution.authorizedVersion !== (agent.updatedAtMs ?? 0))) return 'approval';
  if (!insideWindow(pilot, now)) return 'hours';
  return 'open';
}
