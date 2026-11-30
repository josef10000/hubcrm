import { describe, expect, it } from 'vitest';
import { planOfficeLife } from './useOfficeLife';
import { starterAgents } from './officeModel';

describe('Decorative office presence', () => {
  it('keeps live tasks and statuses intact through several routines', () => {
    const agents = starterAgents.map(agent => ({ ...agent, status: 'working' as const }));
    const before = JSON.stringify(agents);
    const locations = new Set<string>();
    for (let time = 0; time < 400000; time += 10000) {
      const poses = planOfficeLife(agents, [], [], true, time);
      for (const pose of poses.values()) {
        expect(pose.x).toBeGreaterThanOrEqual(9);
        expect(pose.x).toBeLessThanOrEqual(88);
        expect(pose.y).toBeGreaterThanOrEqual(31);
        expect(pose.y).toBeLessThanOrEqual(86);
        locations.add(`${pose.x}:${pose.y}`);
      }
    }
    expect(locations.size).toBeGreaterThan(1);
    expect(JSON.stringify(agents)).toBe(before);
  });
  it('leaves offline, blocked, review and explicitly moving agents to runtime control', () => {
    const agents = starterAgents.slice(0, 4).map((agent, index) => ({ ...agent, status: ['offline', 'blocked', 'review', 'working'][index] as typeof agent.status, walking: index === 3 }));
    expect(planOfficeLife(agents, [], [], true, 1000).size).toBe(0);
    expect(planOfficeLife(starterAgents, [], [], false, 1000).size).toBe(0);
  });
  it('gives conversation partners separate places and identifies decorative conversation', () => {
    const agents = starterAgents.slice(0, 2).map(agent => ({ ...agent, status: 'idle' as const }));
    const poses = [...planOfficeLife(agents, [], [], true, 50000).values()];
    expect(poses.every(pose => pose.social && pose.label.includes('ambiente'))).toBe(true);
    expect(poses[0].x).not.toBe(poses[1].x);
  });
});
