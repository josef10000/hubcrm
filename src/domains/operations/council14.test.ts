import { describe, expect, it } from 'vitest';
import { assess, buildCouncil, goalSchema, monthWindow } from './council14';
import { agentInputSchema } from '@/shared/operations/contracts';
import { blocked, records } from './missions/model';

describe('Conselho e metas', () => {
  const now = Date.parse('2027-08-01T02:59:00Z');
  const goal = { revenue: 100, margin: 35 };
  const receipt = { date: now, amount: 80.25, status: 'PAID', type: 'INCOME' } as const;
  it('usa competência do recebimento em Brasília e ignora pendências, lançamentos futuros e de outro mês', () => {
    expect(monthWindow(now).remaining).toBe(1);
    expect(monthWindow(now + 60000).remaining).toBe(31);
    expect(
      assess(
        goal,
        [
          { ...receipt, date: 0, paymentDate: now },
          { ...receipt, paymentDate: 1 },
          { ...receipt, status: 'PENDING' },
          { ...receipt, date: now + 60000 },
          { ...receipt, type: 'EXPENSE', amount: 71 },
        ],
        now,
      ),
    ).toMatchObject({ income: 8025, gap: 1975, expenses: 7100, pace: 1975, room: -600 });
  });
  it('não inventa margem sem receitas nem exige vendas adicionais após superar a meta', () => {
    expect(assess(goal, [], now).margin).toBeNull();
    expect(assess(goal, [receipt, receipt], now)).toMatchObject({ gap: 0, pace: 0, room: 10432 });
    expect(goalSchema.safeParse({ ...goal, margin: 101 }).success).toBe(false);
  });
  it('piloto seleciona três especialistas distintos e DaVinci em uma missão sem envio', () => {
    const agents = ['DaVinci', 'Finanças', 'Marketing', 'Tecnologia'].map((role, i) =>
      agentInputSchema.parse({
        id: 'agent' + i,
        role,
        name: role,
        enabled: true,
        provider: 'auxiliary',
        model: 'demo',
      }),
    );
    const [mission] = records.parse([buildCouncil(agents, 'Avaliar?', '', true)]);
    expect(mission.steps.map((s) => s.agentId)).toEqual(['agent1', 'agent2', 'agent3', 'agent0']);
    expect(mission.steps.every((s) => !s.submitted)).toBe(true);
    expect(mission.steps.at(-1)?.requires).toEqual(mission.steps.slice(0, 3).map((s) => s.id));
  });
  it('gera uma missão humana sem envios e exige todos os pareceres antes da síntese', () => {
    const [plan] = records.parse([buildCouncil([], 'Investir?', 'Verificar despesas')]);
    expect(plan.steps.every((s) => !s.agentId && !s.submitted)).toBe(true);
    expect(plan.steps).toHaveLength(8);
    const final = plan.steps.at(-1)!;
    expect(blocked(plan, final)).toBe(true);
    for (const s of plan.steps.slice(0, -1)) {
      s.acceptedAt = now;
      s.evidence = 'Parecer validado';
    }
    expect(blocked(plan, final)).toBe(false);
  });
});
