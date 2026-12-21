import { it, describe, expect } from 'vitest';
import { RoomVisits } from './roomVisits';
import { starterAgents } from './officeModel';
import { campusFloor, campusKeys } from './campus';
import { lifeFloor, venueIds } from './lifeFloors';
import { kits } from './floorKit';

const guests = starterAgents.map((a, look) => ({ ...a, look, status: 'idle' as const, walking: false }));
const first = guests[0];
describe('Office visits', () => {
  it('starts the clock on arrival, reads seated, returns the book and releases for work', () => {
    const visits = new RoomVisits();
    const props = lifeFloor('demo', 'library').props!;
    const plan = (t: number) => visits.plan('library', undefined, [first], props, t)!.get(first.id);
    expect(plan(0)?.label).toBe('Escolhendo livro');
    expect(plan(30000)?.label).toBe('Escolhendo livro');
    visits.arrive(first.id, 30000);
    visits.arrive(first.id, 33999);
    expect(plan(34000)).toMatchObject({ label: 'Lendo', seated: true });
    visits.arrive(first.id, 35000);
    expect(plan(54000)?.label).toBe('Devolvendo livro');
    expect(visits.plan('library', undefined, [{ ...first, status: 'working' }], props, 55500)?.size).toBe(0);
    expect(plan(56000)?.label).toBe('Escolhendo livro');
  });
  it('follows rotation and drops hidden furniture immediately', () => {
    const visits = new RoomVisits();
    const props = lifeFloor('demo', 'spa').props!.map((p) => ({ ...p, rotation: 90 as const }));
    const pose = visits.plan('spa', undefined, [first], props, 0)!.get(first.id)!;
    const p = props.find((p) => p.id === pose.propId)!;
    expect(pose.x).toBeLessThan(p.x);
    expect(pose.y).toBe(p.y);
    p.hidden = true;
    expect(visits.plan('spa', undefined, [first], props, 100)!.get(first.id)?.propId).not.toBe(p.id);
  });
  it('uses recording desks before mixing and the editing island afterwards', () => {
    const visits = new RoomVisits();
    const props = lifeFloor('demo', 'studio').props!;
    const next = (t: number) => {
      const pose = visits.plan('studio', undefined, [first], props, t)!.get(first.id)!;
      visits.arrive(first.id, t);
      return props.find((p) => p.id === pose.propId)?.name;
    };
    expect(next(0)).toBe('Mesa de gravação');
    expect(next(14000)).toMatch(/Acervo|Mesa de mixagem/);
    expect(next(23000)).toBe('Edição de áudio');
  });
  it('greets two guests at separate counters before validating their badges', () => {
    const visits = new RoomVisits();
    const props = campusFloor('demo', 'reception', 'test').props!;
    const pair = guests.slice(0, 2);
    const plan = (time: number) => [...visits.plan('reception', undefined, pair, props, time)!.values()];
    expect(plan(0).map((p) => p.label)).toEqual(['Na recepção', 'Na recepção']);
    for (const a of pair) visits.arrive(a.id, 5000);
    expect(plan(12000).map((p) => p.label)).toEqual(['Validando crachá', 'Validando crachá']);
    expect(new Set(plan(12000).map((p) => p.x)).size).toBe(2);
  });
  for (const key of [
    ...Object.keys(kits).filter((k) => k !== 'cafe'),
    ...campusKeys,
    ...venueIds.filter((k) => k !== 'cinema'),
    'museum',
  ]) {
    it(key + ' keeps unique places through changes in roster order', () => {
      const props = campusKeys.includes(key as (typeof campusKeys)[number])
        ? campusFloor('demo', key as (typeof campusKeys)[number], 'test').props!
        : venueIds.includes(key as (typeof venueIds)[number])
          ? lifeFloor('demo', key as (typeof venueIds)[number]).props!
          : [];
      const visits = new RoomVisits();
      for (let t = 0; t < 120000; t += 6000) {
        const plans = visits.plan(key, kits[key], guests, props, t)!;
        const ids = [...plans.values()].map((p) => p.propId ?? p.stationIndex ?? [p.x, p.y].join('/'));
        expect(plans.size).toBeGreaterThan(0);
        expect(new Set(ids).size).toBe(ids.length);
        expect(visits.plan(key, kits[key], [...guests].reverse(), props, t)).toEqual(plans);
        for (const id of plans.keys()) visits.arrive(id, t);
      }
    });
  }
});

it('leaves the auditorium after a full film and releases the seat', () => {
  const visits = new RoomVisits();
  const plan = (time:number) => visits.plan('cinema', kits.cinema, [first], [], time)!.get(first.id)!;
  const seat = plan(0);
  expect(seat.seated).toBe(true);
  visits.arrive(first.id, 8000);
  expect(plan(39999)).toEqual(seat);
  expect(plan(40000)).toMatchObject({label:'Saindo da sessão',seated:false});
  expect(plan(40000).stationIndex).toBeUndefined();
});

it('walks the dog between feeding and play stations', () => {
  const visits = new RoomVisits();
  const plan = (time:number) => visits.plan('pets', kits.pets, [first], [], time)!.get(first.id)!;
  expect(plan(0).label).toBe('Jogando a bolinha');
  visits.arrive(first.id, 0);
  expect(plan(16000).label).toBe('Cuidando do cão');
  visits.arrive(first.id, 17000);
  const start = plan(33000);
  expect(start.label).toBe('Passeando com o cão');
  visits.arrive(first.id, 35000);
  expect(plan(37000).x).toBeGreaterThan(start.x);
});
