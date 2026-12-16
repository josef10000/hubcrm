import { z } from 'zod';
import { agentIdSchema, toolNameSchema, type Agent, type ToolName } from '@/shared/operations/contracts';
import { allowsTool, pilotFor } from '@/shared/operations/pilot';

export const autonomy = [
  'Observar',
  'Recomendar',
  'Redigir rascunhos',
  'Executar internamente',
  'Ações externas autorizadas',
  'Autonomia dentro da política',
];
const optionalId = z.union([z.literal(''), agentIdSchema]);
const begin = '<hub-team-plan>';
const end = '</hub-team-plan>';
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine(
      (s) => ![begin, end, '## Memória persistente do agente (Hub Central)'].some((marker) => s.includes(marker)),
      'Remova os marcadores reservados das instruções.',
    );
export const skillContent = z
  .object({
    title: text(80).refine(Boolean, 'Informe um nome para a habilidade.'),
    category: text(60).refine(Boolean, 'Escolha uma categoria.'),
    body: text(3500).refine(Boolean, 'Descreva as instruções da habilidade.'),
    tools: z.array(toolNameSchema).max(30),
    owner: optionalId,
  })
  .strict();
export type SkillContent = z.infer<typeof skillContent>;
const revision = skillContent.extend({ at: z.number().int().nonnegative(), approved: z.boolean() });
export type Revision = z.infer<typeof revision>;
const skill = z.object({ id: agentIdSchema, versions: z.array(revision).min(1).max(40) });
export type Skill = z.infer<typeof skill>;
const member = z.object({
  id: agentIdSchema,
  manager: optionalId,
  level: z.number().int().min(0).max(5),
  limit: z.number().int().min(1).max(20),
  skills: z.array(agentIdSchema).max(100),
  responsibilities: text(1200),
  approval: text(800),
  feedback: z
    .array(z.object({ jobId: z.string().min(1).max(220), score: z.number().int().min(1).max(5) }))
    .max(1000)
    .default([]),
});
export type Member = z.infer<typeof member>;
export const profileSchema = z.object({
  lead: optionalId,
  tone: text(90),
  goals: text(1500),
  style: text(900),
  report: text(250),
});
export const planSchema = z
  .object({ profile: profileSchema, members: z.array(member).max(250), skills: z.array(skill).min(1).max(150) })
  .superRefine((plan, ctx) => {
    const add = (message: string) => ctx.addIssue({ code: 'custom', message });
    if (
      new Set(plan.skills.map((s) => s.id)).size !== plan.skills.length ||
      new Set(plan.members.map((m) => m.id)).size !== plan.members.length
    )
      add('Há identificadores repetidos.');
    for (const m of plan.members) {
      if (plan.profile.lead === m.id && m.manager) add('O coordenador responde diretamente ao proprietário.');
      if (cyclic(plan.members, m.id, m.manager)) add('A hierarquia formaria um ciclo. Escolha outra liderança.');
      if (m.skills.some((id) => !plan.skills.some((s) => s.id === id && canAssign(s, m.id))))
        add('A habilidade está reservada a outro agente. Remova o vínculo antes de mudar o acesso.');
    }
  });
export type Plan = z.infer<typeof planSchema>;
export function cyclic(members: Member[], id: string, parent: string) {
  const seen = new Set([id]);
  while (parent) {
    if (seen.has(parent)) return true;
    seen.add(parent);
    parent = members.find((m) => m.id === parent)?.manager || '';
  }
  return false;
}
export function canAssign(item: Skill, id: string) {
  const owner = latest(item).owner;
  return !owner || owner === id;
}
export const latest = (item: Skill) => item.versions[item.versions.length - 1];
export const emptyMember = (id: string): Member => ({
  id,
  manager: '',
  level: 0,
  limit: 1,
  skills: [],
  responsibilities: '',
  approval: '',
  feedback: [],
});
export const templates: [string, string, string, ToolName[]][] = [
  [
    'Marketing',
    'Construir funil',
    'Mapeie origem, oferta, etapas e evento de conversão. Entregue o funil em rascunho e registre as hipóteses.',
    ['funnel.create_draft'],
  ],
  [
    'Produtos',
    'Definir público',
    'Separe evidências de suposições. Registre perfil, problema, objeções e critérios de validação no ICP.',
    ['icp.create_draft'],
  ],
  [
    'Conteúdo',
    'Roteiro editorial',
    'Prepare título, gancho, argumento, fontes e chamada para ação. Destaque afirmações que exigem validação.',
    [],
  ],
  [
    'Desenvolvimento',
    'Revisar implementação',
    'Reproduza o problema, proponha uma alteração mínima no espaço isolado e valide com testes. Descreva os riscos antes da publicação.',
    ['coding.workspace'],
  ],
  [
    'Design',
    'Página de vendas',
    'Estruture proposta, provas, oferta, objeções e ação principal. Verifique legibilidade em telas pequenas e salve o rascunho.',
    ['page.create_draft'],
  ],
  [
    'Financeiro',
    'Analisar margem',
    'Use apenas dados empresariais autorizados. Detalhe impostos, comissão, custo, devoluções e margem por canal. Aponte custos ausentes.',
    [],
  ],
  [
    'Comercial',
    'Revisar atendimento',
    'Agrupe objeções por estágio. Prepare respostas para revisão sem enviar mensagens.',
    [],
  ],
  [
    'Analytics',
    'Revisar atribuição',
    'Compare origem, visitas e pedidos no mesmo período. Separe tráfego sem origem e registre limitações da análise.',
    [],
  ],
  [
    'Estratégia',
    'Comparar alternativas',
    'Liste as opções, premissas, evidências, riscos e critérios de reversão. Registre a decisão recomendada e o motivo.',
    [],
  ],
  [
    'E-commerce',
    'Planejar reposição',
    'Compare vendas, estoque disponível e prazo dos fornecedores por SKU. Proponha quantidades sem efetuar compras.',
    [],
  ],
];
export function initialPlan(): Plan {
  return {
    profile: {
      lead: '',
      tone: 'Direto e cordial',
      goals: '',
      style: 'Responda em português. Mostre as fontes, incertezas e próximos passos.',
      report: '',
    },
    members: [],
    skills: templates.map(([category, title, body, tools], index) => ({
      id: 'base-' + index,
      versions: [{ category, title, body, tools, owner: '', approved: false, at: 0 }],
    })),
  };
}
export function recordRevision(
  plan: Plan,
  id: string,
  content: SkillContent,
  approved: boolean,
  at: number,
): Plan {
  const prior = plan.skills.find((s) => s.id === id);
  const versions = [...(prior?.versions || []), { ...skillContent.parse(content), approved, at }];
  return planSchema.parse({
    ...plan,
    skills: prior
      ? plan.skills.map((s) => (s.id === id ? { id, versions } : s))
      : [{ id, versions }, ...plan.skills],
  });
}
export function asContent(value: Revision): SkillContent {
  const { title, category, body, tools, owner } = value;
  return { title, category, body, tools, owner };
}
export function missingTools(agent: Agent, skill: SkillContent) {
  return skill.tools.filter((t) => !agent.tools.includes(t) || !allowsTool(pilotFor(agent).level, t));
}

// The generated section is intentionally separate from the existing journal and server policy.
export function teamInstructions(plan: Plan, agent: Agent, agents: Agent[]) {
  const old = agent.instructions;
  const start = old.indexOf(begin);
  const stop = old.indexOf(end);
  if (
    (start >= 0 && start !== 0) ||
    (start < 0 && stop >= 0) ||
    stop < start ||
    old.lastIndexOf(begin) !== start ||
    old.lastIndexOf(end) !== stop
  )
    throw new Error('Revise os marcadores do perfil em Agentes.');
  const original = start < 0 ? old : old.slice(0, start) + old.slice(stop + end.length).replace(/^\n\n/, '');
  const member = plan.members.find((m) => m.id === agent.id);
  const profile = plan.profile;
  const parts: string[] = [];
  if (profile.lead === agent.id) {
    parts.push(
      'DaVinci · coordenação',
      'Planeje por etapas. Confirme dependências e revise entregas. Delegue apenas se autorizado. Explique decisões e aguarde aprovação para gastos, mensagens externas e publicações.',
      profile.tone,
      profile.style,
      profile.goals,
      profile.report,
    );
  }
  if (member) {
    const manager = agents.find((a) => a.id === member.manager);
    if (manager) parts.push('Coordenação por ' + text(80).parse(manager.name));
    parts.push(member.responsibilities, member.approval);
    for (const skill of plan.skills) {
      const v = latest(skill);
      if (
        member.skills.includes(skill.id) &&
        v.approved &&
        canAssign(skill, agent.id) &&
        !missingTools(agent, v).length
      ) {
        parts.push('Habilidade · ' + v.title + '\n' + v.body);
      }
    }
  }
  const body = parts.filter(Boolean).join('\n');
  return body ? [begin, body, end].join('\n') + '\n\n' + original : original;
}
export function storageKey(orgId: string, uid: string) {
  return 'hub.team.v1:' + JSON.stringify([orgId, uid]);
}
