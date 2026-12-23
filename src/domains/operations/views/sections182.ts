import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Bot,
  Cable,
  ChartColumn,
  CircleDollarSign,
  Compass,
  FlaskConical,
  HeartPulse,
  Layers3,
  ListChecks,
  Network,
  Rocket,
  Server,
  ShieldCheck,
  Target,
  Users,
  Vault,
  Workflow,
} from 'lucide-react';

export const groups = [
  {
    name: 'Operação',
    icon: Layers3,
    items: [
      { id: 'overview', label: 'Visão geral', icon: Activity, description: 'Resumo e pendências de hoje' },
      { id: 'observer', label: 'Oportunidades', icon: ArrowUpRight, description: 'Sinais para investigar' },
      { id: 'missions', label: 'Missões', icon: Compass, description: 'Planos e rotinas de trabalho' },
      { id: 'executions', label: 'Execuções', icon: Server, description: 'Fila, histórico e aprovações' },
      { id: 'council', label: 'Conselho e metas', icon: Target, description: 'Prioridades e decisões' },
    ],
  },
  {
    name: 'Agentes',
    icon: Users,
    items: [
      { id: 'agents', label: 'Agentes', icon: Bot, description: 'Perfis, instruções e ferramentas' },
      { id: 'team', label: 'Equipe e habilidades', icon: Network, description: 'Papéis e coordenação' },
      { id: 'knowledge', label: 'Conhecimento', icon: BookOpen, description: 'Memórias e biblioteca' },
      {
        id: 'lab',
        label: 'Laboratório de agentes',
        icon: FlaskConical,
        description: 'Simulações e experimentos',
      },
    ],
  },
  {
    name: 'Infraestrutura',
    icon: Workflow,
    items: [
      { id: 'connections', label: 'Conexões', icon: Cable, description: 'Integrações e plataformas' },
      { id: 'secrets', label: 'Hub Secrets', icon: Vault, description: 'Cofre, chaves de API e migração' },
      { id: 'installation', label: 'Instalação', icon: Rocket, description: 'VPS e ambiente de execução' },
      {
        id: 'homologation',
        label: 'Homologação',
        icon: ListChecks,
        description: 'Diagnóstico e testes de ativação',
      },
    ],
  },
  {
    name: 'Governança',
    icon: ShieldCheck,
    items: [
      { id: 'health', label: 'Saúde e custos', icon: HeartPulse, description: 'Estado dos serviços e alertas' },
      { id: 'models', label: 'Modelos e custos', icon: ChartColumn, description: 'Provedores e preços de IA' },
      {
        id: 'policies',
        label: 'Consumo e políticas',
        icon: CircleDollarSign,
        description: 'Limites de uso e permissões',
      },
    ],
  },
] as const;
export type Section = (typeof groups)[number]['items'][number];
export type Tab = Section['id'];
export const tabs = groups.flatMap<Section>((group) => group.items);
export const lookup = (id: string | null) => tabs.find((t) => t.id === id);
export function recall(key: string, limit: number): Tab[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(raw)) return [...new Set(raw.filter((id): id is Tab => !!lookup(id)))].slice(0, limit);
  } catch {
    /* Storage can be unavailable in private mode. */
  }
  return [];
}
export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
