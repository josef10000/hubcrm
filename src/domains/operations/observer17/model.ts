import { z } from 'zod';
import { agentBalance, reservation } from '@/shared/operations/agentBudget';
import { pilotFor } from '@/shared/operations/pilot';
import type { Overview } from '@/shared/operations/contracts';
import { formatMoney } from '../operationsMeta';

export const decisions = ['Em análise', 'Aprovada', 'Adiada', 'Rejeitada', 'Pedir análise'] as const;
export type Decision = (typeof decisions)[number];
export const decisionSchema = z.object({
  id: z.string().max(256),
  at: z.number().positive(),
  title: z.string().max(180),
  evidence: z.string().max(500),
  state: z.enum(decisions),
  note: z.string().max(500),
});
export type Log = z.infer<typeof decisionSchema>;
export const limitSchema = z
  .object({
    agentId: z.string().regex(/^[\w-]{1,80}$/),
    minutes: z.number().int().min(1).max(60),
    tools: z.number().int().min(0).max(250),
    parallel: z.number().int().min(1).max(5),
  })
  .strict();
export type Limit = z.infer<typeof limitSchema>;
export const historySchema = z.object({
  log: z.array(decisionSchema).max(300),
  limits: z.array(limitSchema).max(250),
});
export type Book = z.infer<typeof historySchema>;
export type Signal = {
  id: string;
  title: string;
  evidence: string;
  risk: 'Alto' | 'Moderado' | 'Baixo';
  benefit: string;
  owner: string;
  path: string;
};
export function allowances(data: Overview) {
  return data.agents.map((agent) => {
    const pilot = pilotFor(agent);
    const limit = pilot.monthlyLimitCents ?? data.policy.monthlyBudgetCents;
    const balance = agentBalance(data.usage.agents, agent.id);
    const used = balance.spentCents + balance.reservedCents;
    const plan = reservation(data.policy, data.usage, pilot, agent.id);
    return { agent, limit, balance, used, plan };
  });
}
export function observe(data: Overview, now: number): Signal[] {
  const rows: Signal[] = [];
  for (const c of data.connections) {
    if (c.enabled && c.status === 'error')
      rows.push({
        id: 'conn:' + c.id + ':' + (c.lastCheckedAtMs ?? 0),
        title: 'Rever ' + c.label,
        evidence: 'Falha no último teste de conexão. Verifique o serviço antes de retomar integrações.',
        risk: 'Alto',
        benefit: 'Restabelecer o fluxo de dados',
        owner: 'Infraestrutura',
        path: 'connections',
      });
  }
  const { usage, policy } = data;
  const spent = usage.monthlySpentCents + usage.monthlyReservedCents;
  if (policy.monthlyBudgetCents > 0 && spent >= policy.monthlyBudgetCents * 0.8)
    rows.push({
      id: 'total:' + usage.month + ':' + (spent >= policy.monthlyBudgetCents ? 'limit' : 'warning'),
      title: 'Revisar o teto mensal da operação',
      evidence:
        formatMoney(spent) + ' contabilizados ou reservados de ' + formatMoney(policy.monthlyBudgetCents),
      risk: 'Alto',
      benefit: 'Evitar bloqueios por falta de saldo',
      owner: 'Finanças',
      path: 'policies',
    });
  for (const { agent, limit, used } of allowances(data)) {
    if (!agent.enabled) continue;
    if (limit > 0 && used >= limit * 0.8)
      rows.push({
        id: 'cost:' + agent.id + ':' + usage.month + ':' + (used >= limit ? 'limit' : 'warning'),
        title: 'Analisar o consumo de ' + agent.name,
        evidence: formatMoney(used) + ' de ' + formatMoney(limit) + ' no mês, incluindo reservas.',
        risk: used >= limit ? 'Alto' : 'Moderado',
        benefit: 'Evitar esgotamento do orçamento',
        owner: agent.name,
        path: 'models',
      });
    const recent = data.executions.filter(
      (e) => e.agentId === agent.id && e.updatedAtMs >= now - 7 * 86400000 && e.updatedAtMs <= now,
    );
    const failed = recent.filter((e) => e.status === 'failed');
    if (failed.length >= 2)
      rows.push({
        id: 'failed:' + agent.id + ':' + Math.max(...failed.map((e) => e.updatedAtMs)),
        title: 'Investigar falhas de ' + agent.name,
        evidence: failed.length + ' falhas em ' + recent.length + ' pedidos da amostra nos últimos sete dias.',
        risk: 'Alto',
        benefit: 'Reduzir retrabalho',
        owner: agent.name,
        path: 'executions',
      });
    const late = recent.filter((e) => e.status === 'awaiting_review' && e.updatedAtMs <= now - 86400000);
    if (late.length)
      rows.push({
        id: 'review:' + agent.id + ':' + Math.min(...late.map((e) => e.updatedAtMs)),
        title: 'Destravar revisões de ' + agent.name,
        evidence: late.length + ' entregas da última semana aguardam decisão há pelo menos 24 horas.',
        risk: 'Baixo',
        benefit: 'Liberar próximos passos da missão',
        owner: agent.name,
        path: 'executions',
      });
  }
  return rows.sort(
    (a, b) => ['Alto', 'Moderado', 'Baixo'].indexOf(a.risk) - ['Alto', 'Moderado', 'Baixo'].indexOf(b.risk),
  );
}
export function pending(s: Signal, log: Log[], now: number) {
  const latest = log.find((l) => l.id === s.id);
  return !latest || latest.state === 'Em análise' || (latest.state === 'Adiada' && now - latest.at >= 86400000);
}
