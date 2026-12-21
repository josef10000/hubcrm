import { lifeSeed } from '../lifeProfile';
import type { calendar } from './calendar';
type Day = ReturnType<typeof calendar>;
type Room = { key: string; level: number; outside: boolean };
type Person = { room: number; next: number; remaining: number; friends: { peer: number; strength: number }[] };
type Beat = [string, string];
type Script = { title: string; beats: Beat[]; bands?: string[]; festive?: boolean; wet?: boolean };
const scripts: Script[] = [
  {
    title: 'Pausa entre colegas',
    beats: [
      ['bay', 'phone'],
      ['cafe', 'greet'],
      ['cafe', 'coffee'],
      ['bay', 'work'],
    ],
    bands: ['morning', 'afternoon'],
  },
  {
    title: 'Aniversário surpresa',
    beats: [
      ['atelier', 'gift'],
      ['dining', 'greet'],
      ['dining', 'cheer'],
    ],
    festive: true,
  },
  {
    title: 'Desempate na sinuca',
    beats: [
      ['cafe', 'chat'],
      ['game', 'play'],
      ['game', 'cheer'],
    ],
    bands: ['evening', 'late'],
  },
  {
    title: 'Primeiro dia',
    beats: [
      ['reception', 'lost'],
      ['reception', 'greet'],
      ['innovation', 'work'],
    ],
    bands: ['arrival'],
  },
  {
    title: 'Entrega especial',
    beats: [
      ['warehouse', 'work'],
      ['reception', 'deliver'],
      ['newsroom', 'gift'],
    ],
    bands: ['dawn', 'arrival', 'night'],
  },
  {
    title: 'A mochila esquecida',
    beats: [
      ['library', 'read'],
      ['cafe', 'search'],
      ['library', 'find'],
      ['library', 'cheer'],
    ],
  },
  {
    title: 'Um gato na recepção',
    beats: [
      ['reception', 'cat'],
      ['reception', 'chat'],
      ['petpark', 'cat'],
    ],
  },
  {
    title: 'Ensaio improvisado',
    beats: [
      ['studio', 'phone'],
      ['music', 'music'],
      ['music', 'cheer'],
    ],
    festive: true,
  },
  {
    title: 'Depois do expediente',
    beats: [
      ['bay', 'work'],
      ['gym', 'exercise'],
      ['spa', 'rest'],
      ['dining', 'meal'],
      ['game', 'play'],
    ],
    bands: ['evening'],
  },
  {
    title: 'Sessão da noite',
    beats: [
      ['dining', 'meal'],
      ['cinema', 'rest'],
      ['cinema', 'chat'],
    ],
    bands: ['late'],
  },
  {
    title: 'Almoço em dupla',
    beats: [
      ['shop', 'greet'],
      ['dining', 'meal'],
      ['cafe', 'coffee'],
    ],
    bands: ['lunch'],
  },
  {
    title: 'Esperando a chuva passar',
    beats: [
      ['reception', 'rain'],
      ['cafe', 'coffee'],
      ['cafe', 'chat'],
      ['reception', 'phone'],
    ],
    wet: true,
  },
  {
    title: 'Treino ao amanhecer',
    beats: [
      ['track', 'exercise'],
      ['reception', 'greet'],
      ['cafe', 'coffee'],
    ],
    bands: ['dawn'],
  },
  {
    title: 'Plantão da madrugada',
    beats: [
      ['servers', 'work'],
      ['reception', 'phone'],
      ['observatory', 'rest'],
    ],
    bands: ['night'],
  },
  {
    title: 'Final da liga',
    beats: [
      ['arena', 'play'],
      ['arena', 'cheer'],
      ['dining', 'meal'],
    ],
    festive: true,
  },
  {
    title: 'Piquenique',
    beats: [
      ['market', 'gift'],
      ['lake', 'meal'],
      ['garden', 'chat'],
    ],
  },
  {
    title: 'Uma foto de lembrança',
    beats: [['aquarium', 'chat'], ['photo', 'greet'], ['photo', 'cheer'], ['foodcourt', 'meal']],
  },
  {
    title: 'Chegada para o congresso',
    beats: [['railway', 'phone'], ['hotel', 'greet'], ['auditorium', 'chat'], ['auditorium', 'cheer']],
  },
  {
    title: 'Estreia do protótipo',
    beats: [['workshop', 'work'], ['auditorium', 'greet'], ['fair', 'play']],
  },
  {
    title: 'Dupla de treino',
    beats: [['courts', 'exercise'], ['courts', 'cheer'], ['foodcourt', 'meal']],
  },
  {
    title: 'Visita após o plantão',
    beats: [['hospital', 'greet'], ['hospital', 'chat'], ['cafe', 'coffee']],
  },
];
export type Episode = { lead: number; peer: number; script: number; start: number };
export function stories(rooms: Room[]) {
  const available = scripts
    .map((s, i) => ({ ...s, i, route: s.beats.map(([k]) => rooms.findIndex((r) => r.key === k)) }))
    .filter((s) => !s.route.includes(-1));
  const lobby = rooms.findIndex((r) => r.key === 'reception');
  function begin(step: number, day: Day, rain: boolean, cast: Person[], last: number[]) {
    if (lobby < 0 || cast.length < 12) return;
    const candidates = available.filter(
      (s) =>
        (!s.bands || s.bands.includes(day.band)) &&
        (!s.wet || rain) &&
        (!(rain || day.band === 'night' || day.band === 'late') || s.route.every((j) => !rooms[j].outside)),
    );
    if (!candidates.length) return;
    // A short memory prevents favourite stories from crowding the others out.
    const fresh = candidates.filter((s) => !last.includes(s.i));
    const seed = Math.imul(lifeSeed('tv/' + step), 0x9e3779b1) >>> 0;
    const preferred = fresh.filter((s) => s.wet || s.bands?.includes(day.band) || (s.festive && day.season));
    const pool =
      preferred.length && seed % 3
        ? preferred
        : fresh.length
          ? fresh
          : [candidates.sort((a, b) => last.indexOf(b.i) - last.indexOf(a.i))[0]];
    const script = pool[seed % pool.length];
    if (!script) return;
    // A host stays on each floor. Only uncommitted visitors can join the story.
    const hosts = new Set<number>();
    const free = cast.flatMap((p, i) => {
      const room = rooms[p.room];
      if (p.next >= 0) return [];
      if (!hosts.has(room.level)) {
        hosts.add(room.level);
        return [];
      }
      return !room.outside ? [i] : [];
    });
    if (free.length < 2) return;
    const lead = free.splice((seed >>> 5) % free.length, 1)[0];
    const peer =
      cast[lead].friends.find((b) => free.includes(b.peer))?.peer ?? free[(seed >>> 9) % free.length];
    return { script: script.i, lead, peer, start: step };
  }
  function play(ep: Episode, step: number) {
    const script = available.find((s) => s.i === ep.script);
    if (!script) return;
    let from = ep.start;
    for (let i = 0; i < script.route.length; i++) {
      const room = script.route[i];
      const prior = script.route[i - 1] ?? lobby;
      if (rooms[prior].outside !== rooms[room].outside && (i === 0 || prior !== lobby) && room !== lobby) {
        if (step < from + 3)
          return { room: lobby, action: 'greet', from, until: from + 3, title: script.title };
        from += 3;
      }
      const action = script.beats[i][1];
      const until = from + (['phone', 'greet', 'lost', 'cheer', 'search'].includes(action) ? 4 : 6);
      if (step < until) return { room, action, from, until, title: script.title };
      from = until;
    }
  }
  return { begin, play };
}
