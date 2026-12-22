import { nextStamp, disposeCredits, restorePocket, price, type Pocket } from './pocket17';
import { stories, dayNumber, validSeries, type Series, type Episode } from './stories';
import { calendar } from './calendar';
import type { OfficeAgent, OfficeFloor } from '../officeModel';
import { affinity, lifeProfile, lifeSeed } from '../lifeProfile';
import { outdoorKey } from '../outside45';

const storageKey = 'nexus.world12.residents.v1';
const stepMs = 5000;
const catchUpSteps = 120;
const first =
  'Lia Rui Bia André Nara Caio Lara Tom Dora Gil Mara Ivo Isa João Flora Léo Ana Davi Nina Teo'.split(' ');
const surnames = 'Luz Dias Reis Melo Silva Cruz Paz Leal'.split(' ');
const colors = ['#c76044', '#518cb7', '#af638f', '#6870bc', '#289581', '#c59235', '#788943'];

type Bond = { peer: number; strength: number };
type Resident = {
  room: number;
  next: number;
  remaining: number;
  hunger: number;
  fatigue: number;
  company: number;
  friends: Bond[];
  pocket?: Pocket;
  arrived?: number;
};

function roomsOf(floor: OfficeFloor, level: number) {
  return floor.areas.map((area) => {
    const key = area.id.match(/^(?:club|campus|life)-([^-]+)-/)?.[1] ?? area.kind ?? 'bay';
    const food = ['cafe', 'foodcourt', 'trucks', 'dining', 'kitchen', 'market', 'sushi', 'konbini'].includes(
      key,
    );
    const quiet = ['nap', 'library', 'zen', 'garden', 'lounge', 'spa', 'sauna', 'planetarium'].includes(key);
    const titles: Record<string, string> = {
      sushi: 'Menu de degustação',
      sauna: 'Sessão de relaxamento',
      planetarium: 'Noite de constelações',
      robotics: 'Mostra de robótica',
      konbini: 'Festival de sabores',
      cinema: 'Sessão de estreia',
      music: 'Ensaio aberto',
      library: 'Clube de leitura',
      game: 'Torneio de jogos',
      bowling: 'Final de boliche',
      garden: 'Mutirão de jardinagem',
      arena: 'Final da liga',
      greenhouse: 'Dia da colheita',
      atelier: 'Exposição coletiva',
      cafe: 'Degustação de cafés',
      sport: 'Jogo amistoso',
      aquarium: 'Hora de alimentar os peixes',
      workshop: 'Oficina aberta',
      photo: 'Retratos da equipe',
      auditorium: 'Encontro de criadores',
      courts: 'Treino em duplas',
      fair: 'Festival de bairro',
      plaza: 'Feira da praça',
    };
    return {
      level,
      floor,
      area,
      key,
      food,
      quiet,
      title: titles[key],
      outside: !!outdoorKey(floor.areas),
      objects: (floor.props ?? []).filter(
        (p) =>
          !p.hidden &&
          !['elevator', 'stairs'].includes(p.kind) &&
          Math.abs(p.x - area.x) < 18 &&
          Math.abs(p.y - area.y) < 18,
      ),
    };
  });
}

function remember(person: Resident, peer: number, gain: number) {
  const bond = person.friends.find((b) => b.peer === peer);
  if (bond) bond.strength = Math.min(100, bond.strength + gain);
  else person.friends.push({ peer, strength: gain });
  person.friends.sort((a, b) => b.strength - a.strength);
  person.friends.length = Math.min(4, person.friends.length);
}

const inRange = (n: number, max: number) => Number.isSafeInteger(n) && n >= 0 && n <= max;

export function createSimulation(floors: OfficeFloor[]) {
  const rooms = floors.flatMap(roomsOf);
  const reception = rooms.findIndex((r) => r.key === 'reception');
  const theatre = stories(rooms);
  let series: Series | undefined;
  let episode: Episode | undefined,
    nextStory = 0,
    last: number[] = [],
    rain = false;
  const venues = rooms.filter((r) => r.title);
  // Seed each floor before distributing additional residents among its rooms.
  const homes = rooms
    .map((_, i) => i)
    .sort((a, b) => rooms[a].floor.areas.indexOf(rooms[a].area) - rooms[b].floor.areas.indexOf(rooms[b].area));
  const count = Math.min(84, Math.max(homes.length, floors.length * 2, 6), homes.length * 4);
  const people = Array.from({ length: count }, (_, i) => {
    const id = 'resident12/' + i;
    const seed = lifeSeed(id);
    const agent: OfficeAgent = {
      id,
      name: first[i % first.length] + ' ' + surnames[Math.floor(i / first.length)],
      role: 'Morador',
      look: i + 11,
      color: colors[i % colors.length],
      personality: (['social', 'active', 'calm', 'balanced'] as const)[seed % 4],
      floorId: '',
      areaId: '',
      status: 'idle',
      task: '',
      update: '',
    };
    return { agent, seed, home: homes[i % homes.length], profile: lifeProfile(agent) };
  });
  const layout = JSON.stringify(rooms.map((r) => [r.floor.id, r.area.id]));
  let residents: Resident[] = people.map(({ home, seed }) => ({
    room: home,
    next: -1,
    remaining: 1 + (seed % 16),
    hunger: seed % 71,
    fatigue: seed % 47,
    company: seed % 59,
    friends: [],
  }));
  let step: number | undefined;
  let snapshot: OfficeAgent[] = [];
  let savedAt = 0;

  function restore(now: number) {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw || raw.length > 64000) return;
      const data = JSON.parse(raw);
      if (!inRange(data.step, now) || !Array.isArray(data.residents) || data.residents.length !== count) return;
      // A larger campus changes room indices. Keep personal history but reseed
      // seats so new places also have visitors from the first frame.
      const expanded = data.layout !== layout;
      if (expanded) {
        const old = JSON.parse(data.layout);
        // The atelier, arena and greenhouse were promoted from TV-only rooms into Office.
        const identity = (pair: [string, string]) => {
          const promoted = /^club-(atelier|arena|greenhouse)-/.exec(pair[1]);
          return promoted ? promoted[1] : JSON.stringify(pair);
        };
        const ids = new Set(rooms.map((r) => identity([r.floor.id, r.area.id])));
        if (
          !Array.isArray(old) ||
          !old.length ||
          old.length >= rooms.length ||
          old.some((pair) => !ids.delete(identity(pair)))
        )
          return;
      }
      const valid = data.residents.every(
        (p: Resident, i: number) =>
          inRange(p.room, rooms.length - 1) &&
          (p.next === -1 || inRange(p.next, rooms.length - 1)) &&
          inRange(p.remaining, 32) &&
          [p.hunger, p.fatigue, p.company].every((n) => inRange(n, 100)) &&
          Array.isArray(p.friends) &&
          p.friends.length <= 4 &&
          p.friends.every((b: Bond) => inRange(b.peer, count - 1) && b.peer !== i && inRange(b.strength, 100)),
      );
      if (valid) {
        residents = expanded
          ? residents.map((seat, i) => ({
              ...data.residents[i],
              room: seat.room,
              next: -1,
              remaining: seat.remaining,
            }))
          : data.residents;
        for (const p of residents) {
          p.pocket = restorePocket(p.pocket, data.step * stepMs);
          p.arrived = !expanded && inRange(p.arrived ?? -1, data.step) ? p.arrived : data.step;
        }
        step = data.step;
        if (!expanded && validSeries(data.series, count, data.step)) series = data.series;
        const e = !expanded && data.episode;
        if (
          e &&
          inRange(e.start, step!) &&
          inRange(e.lead, count - 1) &&
          inRange(e.peer, count - 1) &&
          e.peer !== e.lead &&
          theatre.play(e, step!)
        )
          episode = e;
        if (inRange(data.nextStory, step! + 60)) nextStory = data.nextStory;
        if (
          Array.isArray(data.last) &&
          data.last.length <= 5 &&
          data.last.every((id: number) => inRange(id, 100))
        )
          last = data.last;
      }
    } catch {
      /* Corrupt saves and restricted storage start a fresh local world. */
    }
  }

  function save() {
    if (step === undefined) return;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ layout, step, residents, episode, nextStory, last, series }),
      );
    } catch {
      /* Continue in memory if the browser disallows storage. */
    }
    savedAt = step;
  }

  // Two-minute gatherings every twelve minutes, rotating through real venues.
  function gathering(t: number) {
    if (!venues.length || t % 144 >= 24) return;
    const slot = Math.floor(t / 144);
    for (let i = 0; i < venues.length; i++) {
      const venue = venues[(slot + i) % venues.length];
      if (!rain || !venue.outside) return venue;
    }
  }

  function advance(t: number, live: boolean) {
    const day = calendar(t * stepMs);
    const { hour } = day;
    if (t >= nextStory) {
      episode = theatre.begin(t, day, rain, residents, last, series);
      // Never consume tomorrow's chapter while catching up a hidden tab.
      if (live && episode && (!series || series.day < dayNumber(t))) {
        const part = theatre.chapter(t, episode, series, rain);
        if (part) {
          series = part.series;
          episode = part.episode;
        }
      }
      if (episode) last = [episode.script, ...last.filter((i) => i !== episode?.script)].slice(0, 5);
      nextStory = t + 44 + (t % 9);
    }
    const scene = episode && theatre.play(episode, t);
    if (!scene) episode = undefined;
    if (scene && episode) {
      for (const i of [episode.lead, episode.peer]) {
        const p = residents[i];
        if (p.room !== scene.room) p.arrived = t;
        p.room = scene.room;
        p.remaining = 2;
        p.next = -1;
      }
      if (scene.from === t) {
        remember(residents[episode.lead], episode.peer, 6);
        remember(residents[episode.peer], episode.lead, 6);
      }
    }
    const lunch = hour === 12 || hour === 19;
    const night = hour >= 22 || hour < 6;
    const special = gathering(t);
    const occupancy = floors.map(() => 0);
    const hosts = floors.map(() => 0);
    const groups = rooms.map((): number[] => []);
    residents.forEach((p, i) => {
      groups[p.room].push(i);
      occupancy[rooms[p.room].level]++;
      if (
        p.next === -1 &&
        i !== episode?.lead &&
        i !== episode?.peer &&
        i !== series?.lead &&
        i !== series?.peer
      )
        hosts[rooms[p.room].level]++;
    });
    residents.forEach((p, i) => {
      const { seed, agent, home, profile } = people[i];
      const here = rooms[p.room];
      const together = groups[p.room];
      p.arrived ??= t;
      p.pocket = disposeCredits(p.pocket, t * stepMs, p.arrived * stepMs, here.key);
      const peer = together[(together.indexOf(i) + 1) % together.length];
      p.hunger = Math.max(0, Math.min(100, p.hunger + (here.food ? -8 : lunch ? 4 : 2)));
      p.fatigue = Math.max(0, Math.min(100, p.fatigue + (here.quiet ? -8 : night ? 3 : 1)));
      p.company = Math.max(
        0,
        Math.min(100, p.company + (peer !== i ? -6 : agent.personality === 'social' ? 5 : 3)),
      );
      if (t % 60 === 0) p.friends = p.friends.filter((b) => --b.strength > 0);
      if (peer !== i && t % 4 === 0) {
        const gain = 2 + affinity(profile, people[peer].profile);
        remember(p, peer, gain);
        remember(residents[peer], i, gain);
      }
      if (--p.remaining > 0) return;
      // Recurring protagonists remain visitors, so a sequel never empties a floor.
      const guest = i === series?.lead || i === series?.peer;
      const wasHost = p.next === -1 && !guest;
      const active =
        profile.rhythm === 'early'
          ? hour >= 6 && hour < 11
          : profile.rhythm === 'day'
            ? hour >= 11 && hour < 18
            : hour >= 18 && hour < 23;
      let target = p.next;
      p.next = -1;
      if (target === -1) {
        let best = -Infinity;
        const credits = p.pocket.balance;
        const goal = nextStamp(seed, p.pocket);
        rooms.forEach((room, j) => {
          // Leave a host on quiet floors until a visitor can take over.
          if (wasHost && room.level !== here.level && hosts[here.level] <= 1) return;
          if (guest && room.outside) return;
          const crowd = occupancy[room.level];
          const friend = p.friends.find((b) => residents[b.peer].room === j);
          const favorite = [profile.favorite, profile.circle, profile.sport].some((key) => key === room.key);
          const score =
            (lifeSeed(seed + '/' + t + '/' + j) % 37) +
            (room.food ? p.hunger : 0) +
            // Free venues attract residents while they save for a paid outing.
            (price(room.key) > credits && !room.food ? -95 : 0) +
            (room.key === goal?.[0] && goal[1] <= credits ? 24 : 0) +
            (room.quiet ? p.fatigue : 0) +
            (groups[j].length && p.room !== j ? p.company / 2 : 0) +
            (friend ? 10 + friend.strength / 3 : 0) +
            (favorite ? 24 : 0) +
            (room.key === profile.interest ? (active ? 48 : 18) : 0) +
            (profile.temperament === 'curious' && !crowd ? 20 : 0) +
            (profile.temperament === 'reserved' && room.quiet ? 14 : 0) +
            (profile.temperament === 'competitive' && ['game', 'bowling', 'courts', 'arena'].includes(room.key)
              ? 23
              : 0) +
            (profile.temperament === 'methodical' && j === home ? 17 : 0) +
            (j === home && !day.off && hour >= 8 && hour < 18 ? 18 : 0) +
            (day.popular.includes(room.key) ? 43 : 0) -
            (room.outside && (rain || night) ? 50 : 0) +
            (special === room ? 70 : 0) -
            (p.room === j ? 40 : 0) -
            Math.max(0, crowd - 1) * 22 -
            (crowd >= 5 ? 160 : 0);
          if (score > best) {
            best = score;
            target = j;
          }
        });
        if (
          reception >= 0 &&
          here.key !== 'reception' &&
          rooms[target].key !== 'reception' &&
          here.outside !== rooms[target].outside
        ) {
          if (occupancy[rooms[reception].level] >= 5) {
            p.remaining = 3;
            return;
          }
          p.next = target;
          target = reception;
        }
      }
      // Phaser owns physical departure, lift queue and arrival for each change of floor.
      if (wasHost) hosts[here.level]--;
      if (p.next === -1 && !guest) hosts[rooms[target].level]++;
      occupancy[here.level]--;
      occupancy[rooms[target].level]++;
      if (p.room !== target) p.arrived = t;
      p.room = target;
      p.remaining = p.next >= 0 ? 5 : 10 + ((seed + t) % 13);
    });
  }

  function tick(now: number): OfficeAgent[] {
    const current = Math.floor(now / stepMs);
    if (step === undefined) restore(current);
    if (!nextStory) nextStory = current + 3;
    if (step === current && snapshot.length) return snapshot;
    step = Math.max(Math.min(current, step ?? current), current - catchUpSteps);
    while (step < current) advance(++step, step === current);
    if (series && series.day < dayNumber(current) && !episode) nextStory = Math.min(nextStory, current + 2);
    const special = gathering(current);
    snapshot = residents.map((p, i) => {
      const { agent, profile } = people[i];
      const room = rooms[p.room];
      const object = room.objects[(i + Math.floor(current / 5)) % room.objects.length];
      const task =
        p.next >= 0 ? 'Na recepção' : room === special ? special.title! : (object?.name ?? room.area.name);
      const friend = p.friends.find((b) => residents[b.peer].room === p.room);
      return {
        ...agent,
        floorId: room.floor.id,
        areaId: room.area.id,
        task,
        pace: profile.pace,
        update: friend ? 'Com ' + people[friend.peer].agent.name : room.floor.name,
        status: room.food || room.quiet ? 'break' : 'idle',
        activity: room.food ? 'meal' : room.quiet ? 'rest' : undefined,
      };
    });
    if (current - savedAt >= 6) save();
    return snapshot;
  }

  function event() {
    if (step === undefined) return;
    const room = gathering(step);
    if (room)
      return {
        title: room.title,
        floorId: room.floor.id,
        areaId: room.area.id,
        until: (step - (step % 144) + 24) * stepMs,
      };
  }

  // Let the director establish a location shortly before guests arrive.
  function feature() {
    const current = event();
    if (current || step === undefined) return current;
    const remaining = 144 - (step % 144);
    if (remaining > 3) return;
    const room = gathering(step + remaining);
    if (room)
      return {
        title: room.title,
        floorId: room.floor.id,
        areaId: room.area.id,
        starts: (step + remaining) * stepMs,
        until: (step + remaining + 24) * stepMs,
      };
  }
  function story() {
    if (!episode || step === undefined) return;
    const part = theatre.play(episode, step);
    if (!part) return;
    return {
      lead: people[episode.lead].agent.id,
      peer: people[episode.peer].agent.id,
      floorId: rooms[part.room].floor.id,
      action: part.action,
      start: part.from * stepMs,
      episode: episode.start,
      until: part.until * stepMs,
      title: part.title,
      chapter:
        series && series.lead === episode.lead && series.peer === episode.peer ? series.chapter + 1 : undefined,
      names: people[episode.lead].agent.name + ' e ' + people[episode.peer].agent.name,
    };
  }
  return {
    tick,
    save,
    event,
    feature,
    story,
    spotlight(id: string) {
      const i = people.findIndex((p) => p.agent.id === id);
      const person = residents[i];
      if (!person) return;
      return {
        name: people[i].agent.name,
        profile: people[i].profile,
        goal: person.pocket && nextStamp(people[i].seed, person.pocket)?.[2],
        friend: people[person.friends[0]?.peer]?.agent.name,
        pocket: person.pocket,
      };
    },
    weather(wet: boolean) {
      rain = wet;
    },
  };
}
