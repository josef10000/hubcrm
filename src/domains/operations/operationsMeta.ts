import { Bot, Code2, GitBranch, Layers3, MessageCircle, Network, Server, Workflow, type LucideIcon } from 'lucide-react';
import type { ProviderId, ToolName } from '@/shared/operations/contracts';

export const providerMeta: Record<ProviderId, { name: string; description: string; icon: LucideIcon; preparationOnly?: boolean }> = {
  vps: { name: 'VPS e gateway', description: 'Ambiente que executa os serviços e entrega as tarefas aos agentes.', icon: Server },
  hermes: { name: 'Hermes', description: 'Harness responsável pelas sessões, ferramentas e execução dos agentes.', icon: Bot },
  'opencode-go': { name: 'OpenCode Go', description: 'Provedor de modelos para tarefas de programação.', icon: Code2 },
  evolution: { name: 'WhatsApp · Evolution', description: 'Instância, eventos e encaminhamento de mensagens autorizadas.', icon: MessageCircle },
  auxiliary: { name: 'Provedor auxiliar', description: 'Modelo para atividades gerais e tarefas fora do escopo do Go.', icon: Network },
  github: { name: 'GitHub', description: 'Referência de repositório para os ambientes de código.', icon: GitBranch, preparationOnly: true },
  vercel: { name: 'Vercel', description: 'Destino de publicação e revisão das entregas.', icon: Layers3, preparationOnly: true },
  n8n: { name: 'n8n', description: 'Configuração reservada para futuros fluxos de automação.', icon: Workflow, preparationOnly: true },
  telegram: { name: 'Telegram', description: 'Bot privado para pedidos por mensagem ou voz. A execução e a entrega exigem sua aprovação no Hub.', icon: MessageCircle },
};

export const toolLabels: Record<ToolName, string> = {
  'product.read': 'Consultar produto',
  'icp.read': 'Consultar perfil de cliente ideal',
  'funnel.read': 'Consultar estrutura de funil',
  'commerce.read': 'Consultar catálogo físico',
  'office.read': 'Consultar estado de um agente',
  'finance.read': 'Consultar resumo contábil autorizado',
  'product.create_draft': 'Criar produto em rascunho', 'icp.create_draft': 'Criar perfil de ICP',
  'funnel.create_draft': 'Criar funil em rascunho', 'page.create_draft': 'Criar página em rascunho',
  'idea.create': 'Guardar ideia', 'execution.add_note': 'Registrar notas na execução', 'coding.workspace': 'Trabalhar em código',
  'agent.delegate': 'Delegar tarefas a outros agentes', 'execution.read': 'Consultar execuções relacionadas',
};

export const statusLabels: Readonly<Record<string, string>> = {
  not_configured: 'Não configurado', awaiting_server: 'Aguardando servidor', configured: 'Configuração salva',
  connected: 'Conectado', error: 'Requer atenção', disabled: 'Desativado',
  awaiting_connection: 'Aguardando conexão', queued: 'Na fila', running: 'Em execução',
  awaiting_review: 'Aguardando revisão', completed: 'Concluída', failed: 'Falhou', cancelled: 'Cancelada',
};

export const formatMoney = (cents: number) => new Intl.NumberFormat('pt-BR', {style:'currency',currency:'USD'}).format(cents / 100);
export const formatDate = (value?: number) => value ? new Intl.DateTimeFormat('pt-BR', {dateStyle:'short',timeStyle:'short'}).format(value) : 'Ainda não registrado';
export const brlInput = (cents: number) => new Intl.NumberFormat('pt-BR', {minimumFractionDigits:2,maximumFractionDigits:2}).format(cents / 100);
export function parseCents(value: string): number | null {
  const raw=value.trim();
  let normalized:string;
  if (/^(?:\d+|\d{1,3}(?:\.\d{3})+),\d{1,2}$/.test(raw)) normalized=raw.replace(/\./g,'').replace(',','.');
  else if (/^\d+(?:\.\d{1,2})?$/.test(raw)) normalized=raw;
  else if (/^\d{1,3}(?:\.\d{3})+$/.test(raw)) normalized=raw.replace(/\./g,'');
  else return null;
  const result = Math.round(Number(normalized) * 100);
  return Number.isSafeInteger(result) ? result : null;
}
