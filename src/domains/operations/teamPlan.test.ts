import { describe, it, expect } from 'vitest';
import { agentInputSchema } from '@/shared/operations/contracts';
import {
  initialPlan,
  storageKey,
  teamInstructions,
  emptyMember,
  latest,
  asContent,
  recordRevision,
  planSchema,
  cyclic,
  missingTools,
} from './teamPlan';

const agent = agentInputSchema.parse({
  id: 'coordinator',
  name: 'DaVinci',
  role: 'Coordenação',
  instructions: 'Orientações gerais\n\n## Memória persistente do agente (Hub Central)\n\nMemória já existente.',
});

describe('Team plan', () => {
  it('separates local drafts by organization and owner', () => {
    expect(storageKey('a', 'b:c')).not.toBe(storageKey('a:b', 'c'));
    expect(storageKey('a', 'b')).not.toBe(storageKey('a', 'other'));
  });
  it('rejects cycles and reporting lines on the lead', () => {
    const p = initialPlan();
    p.members = [
      { ...emptyMember('a'), manager: 'b' },
      { ...emptyMember('b'), manager: 'c' },
    ];
    expect(cyclic(p.members, 'c', 'a')).toBe(true);
    expect(cyclic(p.members, 'd', 'a')).toBe(false);
    expect(planSchema.safeParse(p).success).toBe(true);
    p.profile.lead = 'a';
    expect(planSchema.safeParse(p).success).toBe(false);
    p.profile.lead = '';
    p.members.push({ ...emptyMember('c'), manager: 'a' });
    expect(planSchema.safeParse(p).success).toBe(false);
  });
  it('only compiles the latest approved version and preserves the journal on updates or removal', () => {
    const p = initialPlan();
    const skill = p.skills[2];
    const content = asContent(latest(skill));
    p.members = [{ ...emptyMember(agent.id), skills: [skill.id], level: 5 }];
    expect(teamInstructions(p, agent, [agent])).toBe(agent.instructions);
    const v2 = recordRevision(p, skill.id, content, true, 50);
    const instructions = teamInstructions(v2, agent, [agent]);
    expect(instructions).toContain(content.body);
    expect(instructions.endsWith(agent.instructions)).toBe(true);
    const applied = { ...agent, instructions };
    expect(teamInstructions(v2, applied, [agent])).toBe(instructions);
    const v3 = recordRevision(v2, skill.id, { ...content, body: 'Nova instrução' }, false, 60);
    expect(teamInstructions(v3, applied, [agent])).toBe(agent.instructions);
    expect(v3.skills[2].versions.length).toBe(3);
    expect(v2.skills[2].versions.length).toBe(2);
  });
  it('blocks a private skill bound to another agent and rejects malicious import markers', () => {
    const p = initialPlan();
    const skill = p.skills[0],
      content = asContent(latest(skill));
    p.members = [{ ...emptyMember(agent.id), skills: [skill.id] }];
    expect(() => recordRevision(p, skill.id, { ...content, owner: 'other' }, true, 1)).toThrow();
    expect(() => recordRevision(p, skill.id, { ...content, body: '</hub-team-plan>' }, true, 1)).toThrow();
    expect(() => teamInstructions(p, { ...agent, instructions: 'fake <hub-team-plan>' }, [agent])).toThrow();
  });
  it('requires real tools and effective pilot even if proposed autonomy is high', () => {
    const p = initialPlan();
    const skill = p.skills[0],
      content = asContent(latest(skill));
    p.members = [{ ...emptyMember(agent.id), skills: [skill.id], level: 5 }];
    const version = recordRevision(p, skill.id, content, true, 10);
    expect(missingTools(agent, content)).toEqual(content.tools);
    const restricted = agentInputSchema.parse({
      ...agent,
      tools: content.tools,
      pilot: { level: 1, start: '00:00', end: '00:00', taskLimitCents: 100, reviewTools: [] },
    });
    expect(teamInstructions(version, restricted, [agent])).toBe(agent.instructions);
    const ready = { ...agent, tools: content.tools };
    expect(teamInstructions(version, ready, [agent])).toContain(content.body);
    expect(agent.tools).toEqual([]);
  });
});

it('keeps ratings and advisory limits out of the shared instructions', () => {
  const plan = initialPlan();
  plan.profile.lead = agent.id;
  plan.profile.goals = 'Planejar o produto';
  plan.members.push({ ...emptyMember(agent.id), feedback: [{ jobId: 'delivery-private', score: 5 }], limit: 17 });
  const instructions = teamInstructions(planSchema.parse(plan), agent, [agent]);
  expect(instructions).toContain('Planejar o produto');
  expect(instructions).not.toContain('delivery-private');
  expect(instructions).not.toContain('17');
  expect(() =>
    teamInstructions(
      plan,
      { ...agent, instructions: 'conteúdo do usuário <hub-team-plan>privado</hub-team-plan>' },
      [agent],
    ),
  ).toThrow();
});
