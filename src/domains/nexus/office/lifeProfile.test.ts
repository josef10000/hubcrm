import { expect, it } from 'vitest';
import { starterAgents, starterFloors } from './officeModel';
import { clubSchedule, affinity, lifeProfile } from './lifeProfile';
import { evolve, gather, initial, projectTeam, type Lives } from './lifeCycle';
import { planOfficeLife } from './useOfficeLife';

const agent = { ...starterAgents[0], status: 'idle' as const };
const now = new Date(2027, 6, 8, 10).getTime();

it('derives stable preferences from identity while honoring wardrobe and pace edits', () => {
  const profile = lifeProfile(agent);
  expect(lifeProfile({ ...agent, name: 'Outra pessoa', look: 47 })).toEqual(profile);
  const custom = { ...agent, pace: 'slow' as const, appearance: { gesture: 'lively' as const, topStyle: 'blouse' as const } };
  const busy = { ...agent, id: 'busy', status: 'working' as const };
  const lives = { [custom.id]: initial(custom, now), busy: initial(busy, now) };
  const displayed = projectTeam([custom, busy], lives, starterFloors, true);
  expect(displayed[0]).toMatchObject(custom);
  expect(displayed[1]).toBe(busy);
  expect(projectTeam([agent], lives, starterFloors, true)[0]).toMatchObject({
    pace: profile.pace, appearance: { gesture: profile.gesture, topStyle: profile.topStyle },
  });
  expect(agent.appearance).toBeUndefined();
});

it('returns to a preferred place without repeating a recent visit or delaying work', () => {
  const { favorite } = lifeProfile(agent);
  const options = new Set([favorite, 'base' as const, 'game' as const]);
  const ready = { ...initial(agent, now - 120000), round: 1 };
  expect(evolve(agent, ready, now, options).stop).toBe(favorite);
  expect(evolve(agent, { ...ready, recent: [favorite] }, now, options).stop).toBe('game');
  expect(evolve({ ...agent, status: 'working' }, ready, now, options).stop).toBe('base');
});

it('joins a shared interest group and gives established friendships priority', () => {
  const profile = lifeProfile(agent);
  const peers = Array.from({ length: 20 }, (_, i) => ({ ...agent, id: 'peer-' + i }));
  const peer = peers.find(b => lifeProfile(b).circle === profile.circle)!;
  const friend = peers.find(b => lifeProfile(b).circle !== profile.circle)!;
  const previous = { [agent.id]: initial(agent, now - 90000) };
  const visit = (contacts: Record<string, number>) => {
    const next: Lives = {
      [agent.id]: { ...initial(agent, now), stop: 'library', contacts },
      [peer.id]: { ...initial(peer, now - 5000), stop: 'game' },
      [friend.id]: { ...initial(friend, now - 5000), stop: 'music' },
    };
    gather([agent, friend, peer], previous, next, starterFloors, now);
    return next[agent.id].stop;
  };
  expect(visit({})).toBe('game');
  expect(visit({ [friend.id]: 4 })).toBe('music');
});

it('chooses compatible conversation partners independently of roster order', () => {
  const roster = starterAgents.map(a => ({ ...a, status: 'idle' as const })).sort((a,b) => a.id.localeCompare(b.id));
  const first = roster[2];
  const scores = roster.filter(a => a !== first).map(a => affinity(lifeProfile(first), lifeProfile(a)));
  const poses = planOfficeLife([...roster].reverse(), [], [], true, 320000);
  const partner = roster.find(a => a.id === poses.get(first.id)?.partner)!;
  expect(affinity(lifeProfile(first), lifeProfile(partner))).toEqual(Math.max(...scores));
  expect(poses.get(partner.id)?.partner).toBe(first.id);
});

it('schedules a weekly club outing but interrupts it for real work', () => {
  const { circle } = lifeProfile(agent);
  const time = new Date(2027, 0, 3 + clubSchedule[circle], 19).getTime();
  const options = new Set([circle, 'base' as const, 'openCinema' as const]);
  const ready = { ...initial(agent, time - 180000), round: 1 };
  const outing = evolve(agent, ready, time, options);
  expect(outing.stop).toBe(circle);
  expect(evolve({ ...agent, status: 'working' }, outing, time + 1, options).stop).toBe('base');
});
