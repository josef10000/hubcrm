import { z } from 'zod';
import type { Transaction } from '@/types';
import type { Overview } from '@/shared/operations/contracts';
import { draft, logged, newStep } from './missions/model';

export const goalSchema = z.object({
  revenue: z.number().positive().max(1e12).multipleOf(0.01),
  margin: z.number().min(0).max(100),
});
export const savedGoal = goalSchema.extend({
  checkpoint: z
    .object({
      at: z.number().positive(),
      income: z.number().int(),
      expenses: z.number().int(),
      pace: z.number().int(),
    })
    .optional(),
});
type Goal = z.infer<typeof goalSchema>;
const clock = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo', dateStyle: 'short' });
export function monthWindow(now: number) {
  const [year, month, day] = clock.format(now).split('-').map(Number);
  const start = Date.parse(clock.format(now).slice(0, 7) + '-01T00:00:00-03:00');
  return { start, remaining: new Date(Date.UTC(year, month, 0)).getUTCDate() - day + 1 };
}
type Entry = Pick<Transaction, 'type' | 'status' | 'date' | 'paymentDate' | 'amount'>;

export function assess(goal: Goal, entries: Entry[], now: number) {
  const { start, remaining } = monthWindow(now);
  let income = 0,
    expenses = 0;
  for (const entry of entries) {
    const at = entry.paymentDate ?? entry.date;
    if (entry.status !== 'PAID' || !(at >= start && at <= now) || !Number.isFinite(entry.amount)) continue;
    const cents = Math.round(entry.amount * 100);
    if (entry.type === 'INCOME') income += cents;
    if (entry.type === 'EXPENSE') expenses += cents;
  }
  const target = Math.round(goal.revenue * 100);
  const gap = Math.max(0, target - income);
  const room = Math.floor((Math.max(income, target) * (100 - goal.margin)) / 100) - expenses;
  const days = Math.min(7, remaining);
  const pace = Math.ceil((gap * days) / remaining);
  const margin = income > 0 ? ((income - expenses) * 100) / income : null;
  const action =
    room < 0
      ? 'Rever despesas já pagas e recalcular a meta antes de investir.'
      : gap
        ? 'Priorizar recebimentos pendentes e testar o canal com melhor retorno comprovado.'
        : 'Confirmar a conciliação dos valores e proteger a margem atingida.';
  return { income, expenses, gap, margin, days, pace, room, action };
}

export const seats = [
  ['Finanças', /finan|contáb|custos/i, 'Conferir caixa e limites de investimento'],
  ['Comercial', /vendas|comercial|sales/i, 'Localizar perdas de conversão e oportunidades de venda'],
  ['Marketing', /marketing|tráfego|mídia|growth/i, 'Comparar canais e propor um teste de baixo risco'],
  ['Dados', /dados|analista|analytics/i, 'Verificar a qualidade das fontes e as lacunas de atribuição'],
  [
    'Tecnologia',
    /tecnolog|engenh|desenvolv|infraestrutur|cto/i,
    'Enumerar dependências, riscos técnicos e custo de reversão',
  ],
  ['Operações', /operaç|logíst|atendimento/i, 'Estimar a capacidade de entrega, prazo e gargalos'],
  [
    'Crítica independente',
    /crític|critic|audito|contraponto/i,
    'Desafiar a hipótese, buscar evidência contrária e definir critérios de parada',
  ],
  ['DaVinci', /da\s*vinci|orquestra/i, 'Consolidar pareceres e recomendar o plano semanal'],
] as const;
export function seatAssignments(agents: Overview['agents']) {
  // Keep the chair and the independent reviewer distinct even for multi-role agents.
  const used = new Set<string>();
  const roster = new Map<string, Overview['agents'][number]>();
  for (const [label, pattern] of [...seats].reverse()) {
    const agent = agents.find(
      (a) =>
        a.enabled && a.provider !== 'opencode-go' && !used.has(a.id) && pattern.test(a.name + ' ' + a.role),
    );
    if (agent) {
      roster.set(label, agent);
      used.add(agent.id);
    }
  }
  return seats.map(([label, , title]) => ({ label, title, agent: roster.get(label) }));
}
export function councilSeats(agents: Overview['agents'], pilot: boolean) {
  const all = seatAssignments(agents);
  if (!pilot) return all;
  const specialists = all.slice(0, -1);
  return [...specialists.filter((s) => s.agent), ...specialists.filter((s) => !s.agent)]
    .slice(0, 3)
    .concat(all.slice(-1));
}
export function buildCouncil(agents: Overview['agents'], question: string, objective: string, pilot = false) {
  const roster = councilSeats(agents, pilot);
  const steps = roster.map(({ agent, title }, i) => ({
    ...newStep(title),
    agentId: agent?.id ?? '',
    instructions: [
      question.trim(),
      objective,
      title,
      'Apenas análise. Cite fontes, incertezas e riscos. Sem dados suficientes, solicite evidências.',
      i === roster.length - 1
        ? 'Use apenas os pareceres aprovados anexados pelo responsável. Registre a tese e a objeção mais forte, evidências, alternativas, custo, benefício esperado, riscos, grau de confiança, condições de parada e reversão, responsáveis, prazos e indicadores. Compare com o resultado na próxima revisão.'
        : 'Registre uma hipótese verificável e o impacto esperado. Não execute ações externas.',
    ]
      .filter(Boolean)
      .join('\n'),
  }));
  steps[steps.length - 1].requires = steps.slice(0, -1).map((s) => s.id);
  return logged(
    { ...draft('blank', pilot ? 'Piloto · DaVinci e três especialistas' : 'Conselho · Plano semanal'), steps },
    'Plano proposto localmente para revisão',
  );
}
