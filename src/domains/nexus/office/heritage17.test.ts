import { it, expect } from 'vitest';
import { personalEvents,mergeArchive, observeCity, revenueBadges } from './heritage17';
import { RoomVisits } from './roomVisits';
import { starterAgents } from './officeModel';
import { kits, installClubs, kitKey } from './floorKit';
import { extraFloors } from './world12/venues';
import { placeKeys17 } from './world12/places17';

const day = '2027-04-22';
it('stores only dated evidence from city observations and preserves earliest recorded achievement', () => {
  const actual = observeCity({
    period: day,
    sales: 3,
    products: [
      { name: 'private', id: 'secret', active: true, kind: 'saas', revenue: 850 },
      { name: 'secret', id: 'hidden', active: false, kind: 'course', revenue: 150 },
    ],
  });
  expect(actual).toEqual({ portfolio: day, software: day, sale: day, thousand: day });
  expect(
    mergeArchive({ sale: '2027-04-24', million: 'invalid', name: 'PII' }, actual, { software: '2027-01-01' }),
  ).toEqual({ ...actual, software: '2027-01-01' });
  expect(observeCity()).toEqual({});
  expect(observeCity({ period: '2027-02-31', products: [], sales: 10 })).toEqual({});
});
it('does not aggregate unrelated windows, duplicate grants, or accept unsafe totals', () => {
  expect(revenueBadges(1e8, day)).toHaveProperty('million');
  expect(mergeArchive(revenueBadges(90000, day), revenueBadges(90000, day))).toEqual({ sale: day });
  expect(revenueBadges(Number.MAX_SAFE_INTEGER + 1, day)).toEqual({});
});
it('installs every new venue only once in both modes', () => {
  const first = installClubs([], 'op');
  const all = [...installClubs(first, 'op'), ...extraFloors('op')];
  for (const key of placeKeys17) expect(all.filter((f) => kitKey(f.areas) === key)).toHaveLength(1);
});
it('does not serve sushi to an empty table or a busy agent', () => {
  const crew = Array.from({ length: 10 }, (_, i) => ({
    ...starterAgents[0],
    id: 'chef' + i,
    status: 'idle' as const,
    walking: false,
    look: i,
  }));
  const visits = new RoomVisits();
  const plan = (now: number) =>
    visits.plan(
      'sushi',
      kits.sushi,
      [...crew, { ...crew[0], id: 'busy', status: 'working' as const }],
      [],
      now,
    )!;
  const initial = plan(1000);
  expect(initial.size).toBe(4);
  expect(plan(9000).size).toBe(4);
  for (const id of initial.keys()) visits.arrive(id, 10000);
  const next = plan(16000);
  expect(next.has('busy')).toBe(false);
  expect(next.size).toBe(8);
  for (const id of initial.keys()) expect(next.get(id)?.seated).toBe(true);
});

it('validates owner statements separately from system evidence',()=>{
 expect(personalEvents({founding:day,million:day,international:'2033-02-01',brand:'2026-02-30'},day)).toEqual({founding:day})
})
