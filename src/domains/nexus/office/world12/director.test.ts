import { it, expect } from 'vitest';
import { choose } from './director';
import { extraFloors } from './venues';
import { starterAgents } from '../officeModel';
import { kitFloor } from '../floorKit';
const floors = [...extraFloors(), kitFloor('arena', 'world12', 'world12-arena')];
const people = floors.map((f, i) => ({
  ...starterAgents[0],
  id: 'visitor' + i,
  floorId: f.id,
  areaId: f.areas[0].id,
}));
it('frames the gathering once, then finds a different occupied location', () => {
  const event = { floorId: people[0].floorId, areaId: people[0].areaId!, title: 'Visita' };
  expect(choose('cinema', 0, floors, people, [], event).id).toBe('city');
  expect(choose('cinema', 1, floors, people, [], event)).toMatchObject({
    id: event.floorId,
    follow: 'visitor0',
  });
  expect(choose('cinema', 2, floors, people, [event.floorId], event).id).not.toBe(event.floorId);
  expect(floors.map((f) => f.id)).toContain(choose('cinema', 3, floors, people, [], event).id);
  expect(choose('cinema', 4, floors, people.slice(1), [], event).id).not.toBe(event.floorId);
});
it('keeps panoramic shots fixed and distinguishes open studios from leisure areas', () => {
  expect(choose('city', 5, floors, people, []).id).toBe('city');
  expect(choose('office', 1, floors, [], []).id).toBe('city');
  const pair = people.filter((a) => /warehouse|arena/.test(a.floorId));
  expect(choose('work', 1, floors, pair, []).id).toBe('world12-warehouse');
  expect(choose('relax', 1, floors, pair, []).id).toBe('world12-arena');
});
it('visits quiet venues even when other destinations stay crowded', () => {
  const history: string[] = [];
  const crowd = people.concat(people.slice(1), people.slice(1));
  for (let i = 0; i < floors.length; i++) history.unshift(choose('office', i, floors, crowd, history).id);
  expect(new Set(history).size).toEqual(floors.length);
});

it('frames local sunset at a cut only with fresh weather and preserves the chosen view', () => {
  const now = Date.UTC(2027, 0, 1, 21);
  const sky = { sunrise: now - 43200000, sunset: now, rain: false, clouds: 0.1, updated: now };
  expect(choose('cinema', 3, floors, people, [], undefined, sky, now).title).toMatch(/Pôr do sol/);
  expect(choose('office', 3, floors, people, [], undefined, sky, now).id).not.toBe('city');
  expect(
    choose('cinema', 3, floors, people, [], undefined, { ...sky, updated: now - 3600000 }, now).id,
  ).not.toBe('city');
});

it('follows lunch partners in the same room without interrupting fixed camera views', () => {
  const cast = [
    { ...people[0], id: 'a', name: 'Luz', activity: 'meal' as const, status: 'break' as const, walking: false },
    {
      ...people[0],
      id: 'b',
      name: 'José',
      activity: 'meal' as const,
      status: 'break' as const,
      walking: false,
    },
  ];
  expect(choose('cinema', 2, floors, cast, [])).toMatchObject({ title: 'À mesa · Luz e José', follow: 'a' });
  expect(choose('city', 2, floors, cast, [])).toEqual({ id: 'city' });
  cast[1].areaId = 'other';
  expect(choose('cinema', 2, floors, cast, []).title).toBeUndefined();
});
