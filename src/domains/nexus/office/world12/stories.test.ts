import { furnish, shifts } from './stations';
import { describe, it, expect, vi } from 'vitest';
import { calendar } from './calendar';
import { stories } from './stories';
import { createSimulation } from './simulation';
import { initialOfficeConfiguration } from '../officeConfiguration';
import { installLifeFloors } from '../lifeFloors';
import { installCampus } from '../installCampus';
import { installClubs } from '../floorKit';
import { openSpaces, outdoorKey } from '../outside45';
import { MAIN_OPERATION_ID as op } from '../officeModel';
import { extraFloors } from './venues';

const starter = initialOfficeConfiguration.floors.filter((f) => f.operationId === op);
const floors = [
  ...openSpaces(installClubs(installCampus(installLifeFloors(starter, op), op), op), op),
  ...extraFloors(op),
];
const start = Date.UTC(2027, 6, 7, 12);
describe('Hub City TV 14', () => {
  it('keeps the civil clock and Brazilian calendar independent of the computer timezone', () => {
    expect(calendar(Date.UTC(2027, 0, 1, 2, 59)).season).toBe('Réveillon');
    expect(calendar(Date.UTC(2027, 0, 1, 3))).toMatchObject({ hour: 0, season: 'Ano-Novo', off: true });
    expect(calendar(Date.UTC(2027, 2, 26, 14)).holiday).toBe('Sexta-feira Santa');
    expect(calendar(Date.UTC(2027, 5, 24, 15))).toMatchObject({ band: 'lunch', season: 'Festa Junina' });
    expect(calendar(Date.UTC(2027, 6, 11, 13)).off).toBe(true);
    expect(calendar(start)).toMatchObject({ band: 'morning', off: false });
  });
  it('directs the same two visitors along a valid, changing itinerary with no extra residents', () => {
    const sim = createSimulation(floors);
    const titles = new Set<string>();
    const outside = new Set(floors.filter((f) => outdoorKey(f.areas)).map((f) => f.id));
    const lobby = floors.find((f) => f.id.startsWith('campus-reception'))!.id;
    let before = sim.tick(start);
    let prev = sim.story();
    for (let i = 1; i <= 660; i++) {
      const cast = sim.tick(start + i * 5000);
      const part = sim.story();
      if (part) {
        titles.add(part.title);
        expect(part.until).toBeGreaterThan(start + i * 5000);
        expect(cast.length).toBe(84);
        expect(new Set(cast.map((a) => a.floorId)).size).toBe(52);
        expect(part.lead).not.toBe(part.peer);
        if (part.episode === prev?.episode) expect([part.lead, part.peer]).toEqual([prev.lead, prev.peer]);
        for (const id of [part.lead, part.peer]) {
          const old = before.find((a) => a.id === id)!.floorId;
          expect(cast.find((a) => a.id === id)?.floorId).toBe(part.floorId);
          if (outside.has(old) !== outside.has(part.floorId)) expect([old, part.floorId]).toContain(lobby);
        }
      }
      prev = part;
      before = cast;
    }
    expect(titles.size).toBeGreaterThan(4);
  });
  it('retains social bonds when expanding the TV map and seats visitors in all new venues', () => {
    let value = '';
    vi.stubGlobal('localStorage', {
      getItem: () => value,
      setItem: (_k: string, v: string) => {
        value = v;
      },
    });
    try {
      const previous = createSimulation(floors.slice(0, 42));
      previous.tick(start);
      previous.save();
      const save = JSON.parse(value);
      save.residents[0].friends = [{ peer: 8, strength: 92 }];
      value = JSON.stringify(save);
      const expanded = createSimulation(floors);
      expect(new Set(expanded.tick(start).map((a) => a.floorId)).size).toBe(52);
      expanded.save();
      expect(JSON.parse(value).residents[0].friends).toEqual(save.residents[0].friends);
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it('recovers an active episode on reload', () => {
    let value = '';
    vi.stubGlobal('localStorage', {
      getItem: () => value,
      setItem: (_k: string, v: string) => {
        value = v;
      },
    });
    try {
      const sim = createSimulation(floors);
      sim.tick(start);
      sim.tick(start + 25000);
      sim.save();
      expect(sim.story()).toBeDefined();
      const copy = createSimulation(floors);
      copy.tick(start + 25000);
      expect(copy.story()).toEqual(sim.story());
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it('avoids open-air story destinations during rain', () => {
    const rooms = ['reception', 'cafe', 'lake', 'garden', 'market'].map((key, level) => ({
      key,
      level,
      outside: level > 1,
    }));
    const director = stories(rooms);
    const cast = Array.from({ length: 14 }, () => ({ room: 0, next: -1, remaining: 1, friends: [] }));
    const episode = director.begin(10, calendar(start), true, cast, [])!;
    expect(director.play(episode, 10)?.action).toBe('rain');
    for (let step = 10; step < 40; step++) expect(director.play(episode, step)?.room ?? 0).toBeLessThan(2);
  });
});
it('fits the four TV workstations and releases the lead to take a call', () => {
  const floor = furnish(floors.find((f) => f.id === 'floor-main')!);
  const desks = floor.props!.filter((p) => p.kind === 'workstation' && !p.hidden);
  expect(desks.length).toBe(4);
  const agent = { ...initialOfficeConfiguration.agents[0], areaId: 'ops', status: 'idle' as const };
  const active = shifts(floor, [agent], true);
  expect(active.agents[0].status).toBe('working');
  expect(active.props.filter((p) => p.agentId === agent.id)).toHaveLength(1);
  expect(shifts(floor, [agent], true, { action: 'phone', lead: agent.id, peer: 'b' }).agents[0].status).toBe(
    'idle',
  );
});

it('keeps the night shift out of daytime and picnic scenes out of rain', () => {
  const sim = createSimulation(floors);
  sim.weather(true);
  for (let j = 0; j < 720; j++) {
    sim.tick(start + j * 5000);
    expect(sim.story()?.title ?? '').not.toMatch(/madrugada|Piquenique|Sessão da noite|amanhecer/);
  }
});

it('continues each serial on distinct local days after closing the TV and preserves every host', () => {
  let value = '';
  vi.stubGlobal('localStorage', {
    getItem: () => value,
    setItem: (_key: string, v: string) => {
      value = v;
    },
  });
  try {
    let protagonists: string[] = [];
    const titles = new Set<string>();
    for (let day = 0; day < 9; day++) {
      const sim = createSimulation(floors);
      const today = start + day * 86400000;
      let seen = false;
      for (let i = 0; i < 120; i++) {
        const cast = sim.tick(today + i * 5000);
        expect(new Set(cast.map((a) => a.floorId)).size).toBe(52);
        const scene = sim.story();
        if (!scene?.chapter) continue;
        expect(scene.chapter).toBe((day % 3) + 1);
        if (day % 3 === 0) protagonists = [scene.lead, scene.peer];
        expect([scene.lead, scene.peer]).toEqual(protagonists);
        titles.add(scene.title);
        seen = true;
      }
      expect(seen).toBe(true);
      sim.save();
    }
    expect(titles.size).toBe(9);
  } finally {
    vi.unstubAllGlobals();
  }
});
