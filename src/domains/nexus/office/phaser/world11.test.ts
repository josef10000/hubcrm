import { expect, it } from 'vitest';
import { gamesFloor } from '../gamesFloor';
import { starterAgents } from '../officeModel';
import { planOfficeLife } from '../useOfficeLife';
import { RoomVisits } from '../roomVisits';
import { campusFloor, campusWalls } from '../campus';
import { officeRoute } from '../officeNavigation';
import { Matches } from './matches';
import { swimFrame } from './swimming';
import { servicePosts } from './serviceTeam';

it('leaves the deck through the ladder, stays inside the lower lane and returns in wide layouts', () => {
  const props = campusFloor('test', 'pool', 'floor').props!;
  const guests = starterAgents.map((a) => ({ ...a, status: 'break' as const, walking: false }));
  const visits = new RoomVisits();
  const plans = visits.plan('pool', undefined, guests, props, 0)!;
  const swimmers = [...plans].filter(([, p]) => p.label === 'Nadando');
  expect(swimmers).toHaveLength(1);
  const [id, pose] = swimmers[0];
  const ladder = { x: pose.x * 10, y: pose.y * 6.4 };
  expect(officeRoute({ x: 500, y: 535 }, ladder, campusWalls('pool')).length).toBeGreaterThan(0);
  visits.arrive(id, 5000);
  for (const stretch of [1, 1.6, 2.5]) {
    const frame = (t: number) => swimFrame(t, ladder.x * stretch, ladder.y, stretch);
    for (const t of [0, 24000]) {
      expect(frame(t).depth).toBe(0);
      expect(frame(t).x).toBeCloseTo(ladder.x * stretch);
      expect(frame(t).y).toBeCloseTo(ladder.y);
    }
    for (let t = 2800; t < 21200; t += 700) {
      expect(frame(t).x / stretch).toBeGreaterThan(160);
      expect(frame(t).x / stretch).toBeLessThan(590);
      expect(frame(t).y - 18).toBeGreaterThan(301);
      expect(frame(t).y - 18).toBeLessThan(365);
    }
  }
  expect(visits.plan('pool', undefined, guests, props, 28999)?.get(id)?.label).toBe('Nadando');
  expect(visits.plan('pool', undefined, guests, props, 29000)?.get(id)?.label).not.toBe('Nadando');
});

it('only starts a match once both players arrive and clears the table on interruption', () => {
  const floor = gamesFloor('demo');
  const players = starterAgents
    .slice(0, 2)
    .map((a) => ({ ...a, status: 'break' as const, activity: 'pool' as const }));
  const matches = new Matches();
  const plans = planOfficeLife(players, floor.areas, floor.props!, true, 1000);
  const play = (t: number, ready = true) => {
    matches.play(plans, floor.props!, () => ready, t);
    return [...plans].filter(([, p]) => p.turn);
  };
  expect(play(0, false)).toHaveLength(0);
  const start = play(12000);
  expect(start).toHaveLength(1);
  expect(start[0][1].label).toBe('Organizando as bolas');
  expect(play(20000)[0][0]).not.toBe(start[0][0]);
  expect(play(42000)[0][1].label).toBe('Vitória na sinuca');
  expect(play(43000, false)).toHaveLength(0);
  expect(play(44000)[0][1].turnTime).toBe(0);
});

it('does not create unsupported jobs at removed or hidden furniture', () => {
  expect(servicePosts('library', [])).toEqual([]);
  expect(servicePosts('dining', [])).toEqual([]);
  expect(
    servicePosts('garden', [
      { id: 'herbs', name: 'Ervas', kind: 'plant', x: 40, y: 30, size: 65, hidden: true },
    ]),
  ).toEqual([]);
});

it('keeps technicians and projectionists clear of the seats, server racks and routes', async () => {
  const { kits } = await import('../floorKit');
  const { officeSpot } = await import('../officeNavigation');
  for (const key of ['cinema', 'servers', 'market']) {
    const { stations, walls } = kits[key];
    const [post] = servicePosts(key, []);
    const spot = officeSpot(post, walls, stations)!;
    expect(Math.hypot(spot.x - post.x, spot.y - post.y), key).toBeLessThanOrEqual(31);
    const updated = [...walls, { ...spot, w: 19, h: 18 }];
    for (const s of stations) {
      const goal = officeSpot(s, updated, [])!;
      expect(Math.hypot(goal.x - s.x, goal.y - s.y), key).toBeLessThan(18);
      expect(officeRoute({ x: 500, y: 580 }, goal, updated).at(-1), s.label).toEqual(goal);
    }
  }
});
