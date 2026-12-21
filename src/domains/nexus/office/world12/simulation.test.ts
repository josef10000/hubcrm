import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { campusFloor } from '../campus';
import type { OfficeFloor } from '../officeModel';
import { createSimulation } from './simulation';

const rooms = ['cafe', 'nap', 'garden', 'music', 'trucks', 'lake'].map((key): OfficeFloor => ({
  id: key,
  operationId: 'viewer',
  floorStyle: 'oak',
  floorColor: '#ffeecc',
  name: key,
  areas: [{ id: 'club-' + key + '-area', name: key, x: 50, y: 50, color: '#abcdef' }],
}));
const floors = [...rooms, campusFloor('viewer', 'reception', 'lobby')];
const start = 720000 * 2400000;
let saved: string;

beforeEach(() => {
  saved = '';
  vi.stubGlobal('localStorage', {
    getItem: () => saved,
    setItem: (_key: string, value: string) => {
      saved = value;
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('local residents', () => {
  it('keeps each floor occupied and routes indoor/outdoor moves through reception', () => {
    const sim = createSimulation(floors);
    const outdoor = new Set(['lake', 'trucks']);
    let previous = sim.tick(start);
    let trips = 0;
    for (let i = 1; i <= 120; i++) {
      const cast = sim.tick(start + i * 5000);
      expect(new Set(cast.map((p) => p.floorId)).size).toBe(floors.length);
      expect(new Set(cast.map((p) => p.id)).size).toBe(cast.length);
      for (const [j, person] of cast.entries()) {
        const a = previous[j].floorId;
        const b = person.floorId;
        if (a !== b) trips++;
        if (outdoor.has(a) !== outdoor.has(b)) expect([a, b]).toContain('lobby');
        expect(floors.find((f) => f.id === b)?.areas.some((r) => r.id === person.areaId)).toBe(true);
      }
      previous = cast;
    }
    expect(trips).toBeGreaterThan(10);
  });

  it('restores relationships and advances an unattended world like a continuously viewed one', () => {
    const sim = createSimulation(floors);
    sim.tick(start);
    sim.tick(start + 60000);
    sim.save();
    const checkpoint = saved;
    const friends = JSON.parse(saved).residents.map((p: { friends: unknown[] }) => p.friends);
    expect(friends.flat().length).toBeGreaterThan(0);
    for (let i = 1; i <= 60; i++) sim.tick(start + 60000 + i * 5000);
    sim.save();
    const expected = saved;
    saved = checkpoint;
    const resumed = createSimulation(floors);
    resumed.tick(start + 360000);
    resumed.save();
    expect(saved).toBe(expected);
    expect(JSON.parse(saved).residents.map((p: { friends: unknown[] }) => p.friends)).not.toEqual(friends);
  });

  it('rotates events, expires them and survives corrupt or disabled storage', () => {
    saved = '{';
    const sim = createSimulation(floors);
    sim.tick(start);
    expect(sim.event()).toMatchObject({ floorId: 'cafe', until: start + 120000 });
    sim.tick(start + 120000);
    expect(sim.event()).toBeUndefined();
    vi.stubGlobal('localStorage', undefined);
    sim.tick(start + 720000);
    expect(sim.event()?.floorId).toBe('garden');
    expect(sim.tick(start + 10 * 365 * 86400000).length).toBeGreaterThan(0);
    expect(createSimulation([]).tick(start)).toEqual([]);
  });
});
