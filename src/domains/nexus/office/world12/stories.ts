import type { Pocket } from './pocket17';
import { lifeSeed } from '../lifeProfile';
import type { calendar } from './calendar';
type Day = ReturnType<typeof calendar>;
type Room = { key: string; level: number; outside: boolean };
type Person = {
  pocket?: Pocket;
  hunger?: number;
  fatigue?: number;
  company?: number;
  room: number;
  next: number;
  remaining: number;
  friends: { peer: number; strength: number }[];
};
type Beat = [string, string];
type Script = { title: string; beats: Beat[]; bands?: string[]; festive?: boolean; wet?: boolean };
// Serial indices follow the standalone catalog to preserve old saves.
const serials: Script[][] = [
  [
    {
      title: 'Dois cafés',
      beats: [
        ['cafe', 'greet'],
        ['cafe', 'coffee'],
        ['cafe', 'chat'],
      ],
    },
    {
      title: 'A revanche',
      beats: [
        ['bowling', 'play'],
        ['bowling', 'cheer'],
        ['cafe', 'chat'],
      ],
    },
    {
      title: 'Sessão entre amigos',
      beats: [
        ['foodcourt', 'meal'],
        ['cinema', 'greet'],
        ['cinema', 'rest'],
      ],
    },
  ],
  [
    {
      title: 'O primeiro ensaio',
      beats: [
        ['music', 'greet'],
        ['music', 'play'],
        ['cafe', 'chat'],
      ],
    },
    {
      title: 'Retrato da dupla',
      beats: [
        ['photo', 'greet'],
        ['photo', 'work'],
        ['music', 'play'],
      ],
    },
    {
      title: 'A grande estreia',
      beats: [
        ['auditorium', 'greet'],
        ['auditorium', 'play'],
        ['auditorium', 'cheer'],
      ],
    },
  ],
  [
    {
      title: 'Um peixe raro',
      beats: [
        ['aquarium', 'search'],
        ['aquarium', 'chat'],
        ['photo', 'work'],
      ],
    },
    {
      title: 'Álbum de viagem',
      beats: [
        ['photo', 'work'],
        ['workshop', 'work'],
        ['workshop', 'gift'],
      ],
    },
    {
      title: 'Exposição de fotos',
      beats: [
        ['auditorium', 'work'],
        ['auditorium', 'cheer'],
        ['foodcourt', 'meal'],
      ],
    },
  ],
  [
    {
      title: 'A encomenda sem etiqueta',
      beats: [
        ['warehouse', 'search'],
        ['warehouse', 'phone'],
        ['atelier', 'brief'],
      ],
    },
    {
      title: 'O desenho na embalagem',
      beats: [
        ['atelier', 'work'],
        ['innovation', 'work'],
        ['innovation', 'gift'],
      ],
    },
    {
      title: 'O protótipo ganha o palco',
      beats: [
        ['innovation', 'work'],
        ['auditorium', 'greet'],
        ['auditorium', 'cheer'],
      ],
    },
  ],
  [
    {
      title: 'Conexão na estação',
      beats: [
        ['railway', 'search'],
        ['railway', 'greet'],
        ['hotel', 'chat'],
      ],
    },
    {
      title: 'A entrevista da dupla',
      beats: [
        ['hotel', 'phone'],
        ['newsroom', 'interview'],
        ['newsroom', 'work'],
      ],
    },
    {
      title: 'Um pedido no bis',
      beats: [
        ['music', 'play'],
        ['auditorium', 'play'],
        ['auditorium', 'cheer'],
      ],
    },
  ],
  [
    {
      title: 'Uma receita de família',
      beats: [
        ['cafe', 'coffee'],
        ['cafe', 'brief'],
        ['foodcourt', 'meal'],
      ],
    },
    {
      title: 'O teste de sabores',
      beats: [
        ['foodcourt', 'work'],
        ['foodcourt', 'meal'],
        ['cafe', 'gift'],
      ],
    },
    {
      title: 'Pré-estreia com sobremesa',
      beats: [
        ['cafe', 'gift'],
        ['cinema', 'rest'],
        ['cinema', 'cheer'],
      ],
    },
  ],
];
const standalone: Script[] = [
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
    beats: [
      ['aquarium', 'chat'],
      ['photo', 'greet'],
      ['photo', 'cheer'],
      ['foodcourt', 'meal'],
    ],
  },
  {
    title: 'Chegada para o congresso',
    beats: [
      ['railway', 'phone'],
      ['hotel', 'greet'],
      ['auditorium', 'chat'],
      ['auditorium', 'cheer'],
    ],
  },
  {
    title: 'Estreia do protótipo',
    beats: [
      ['workshop', 'work'],
      ['auditorium', 'greet'],
      ['fair', 'play'],
    ],
  },
  {
    title: 'Dupla de treino',
    beats: [
      ['courts', 'exercise'],
      ['courts', 'cheer'],
      ['foodcourt', 'meal'],
    ],
  },
  {
    title: 'Visita após o plantão',
    beats: [
      ['hospital', 'greet'],
      ['hospital', 'chat'],
      ['cafe', 'coffee'],
    ],
  },
];
// Append alternatives after the original episodes so a saved story resumes unchanged.
const wetFinales: Script[] = [
  {
    title: 'Demonstração no laboratório',
    beats: [
      ['innovation', 'greet'],
      ['innovation', 'work'],
      ['innovation', 'cheer'],
    ],
  },
  {
    title: 'Acústico debaixo de chuva',
    beats: [
      ['hotel', 'phone'],
      ['music', 'play'],
      ['music', 'cheer'],
    ],
  },
  {
    title: 'Sessão de chocolate quente',
    beats: [
      ['cafe', 'toast'],
      ['cafe', 'gift'],
      ['cinema', 'rest'],
    ],
  },
];
// Only record a script index; its trigger is evaluated once, so weather and mood
// can change without rewriting an ongoing encounter or its saved continuation.
type Outcome = Script & { when: (lead: Person, peer: Person, bond: number, rain: boolean) => boolean };
const encounters: Outcome[] = [
  {
    title: 'Um convite por conta da casa',
    when: (a, b, bond) => (a.pocket?.balance ?? 0) >= 7 && (b.pocket?.balance ?? 99) < 3 && bond >= 6,
    beats: [
      ['konbini', 'gift'],
      ['sushi', 'meal'],
      ['sushi', 'toast'],
    ],
  },
  {
    title: 'A revanche prometida',
    when: (a, b, bond) => bond >= 10 && !!a.pocket?.log.some((i) => i === 6 || i === 7),
    beats: [
      ['bowling', 'greet'],
      ['bowling', 'play'],
      ['bowling', 'cheer'],
    ],
  },
  {
    title: 'Do quintal para o balcão',
    when: (a, b) => (a.hunger ?? 0) + (b.hunger ?? 0) > 95,
    beats: [
      ['greenhouse', 'work'],
      ['sushi', 'deliver'],
      ['sushi', 'meal'],
    ],
  },
  {
    title: 'Estrelas em dia de chuva',
    when: (a, b, bond, rain) => rain && bond >= 2,
    beats: [
      ['reception', 'rain'],
      ['planetarium', 'rest'],
      ['planetarium', 'chat'],
    ],
  },
  {
    title: 'Uma pausa para a dupla',
    when: (a, b) => (a.fatigue ?? 0) + (b.fatigue ?? 0) > 110,
    beats: [
      ['sauna', 'rest'],
      ['cafe', 'coffee'],
      ['cafe', 'toast'],
    ],
  },
  {
    title: 'Uma peça para o robô',
    when: (a, b, bond) => bond >= 4 && (a.company ?? 0) > 25,
    beats: [
      ['workshop', 'search'],
      ['robotics', 'gift'],
      ['robotics', 'work'],
      ['robotics', 'cheer'],
    ],
  },
  {
    title: 'O último retrato',
    when: (a, b, bond) => bond >= 15,
    beats: [
      ['photo', 'greet'],
      ['photo', 'work'],
      ['atelier', 'gift'],
    ],
  },
];
const legacy = [...standalone, ...serials.flat(), ...wetFinales];
const scripts: Script[] = [...legacy, ...encounters];
export type Series = { lead: number; peer: number; serial: number; chapter: number; day: number };
export function dayNumber(t: number) {
  return Math.floor((t * 5000 - 10800000) / 86400000);
}
export function validSeries(value: Series | undefined, count: number, t: number): value is Series {
  return (
    !!value &&
    [value.lead, value.peer, value.serial, value.chapter, value.day].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) &&
    value.lead < count &&
    value.peer < count &&
    value.lead !== value.peer &&
    value.serial < serials.length &&
    value.chapter < serials[value.serial].length &&
    value.day <= dayNumber(t)
  );
}
export type Episode = { lead: number; peer: number; script: number; start: number };
export function stories(rooms: Room[]) {
  const available = scripts
    .map((s, i) => ({ ...s, i, route: s.beats.map(([k]) => rooms.findIndex((r) => r.key === k)) }))
    .filter((s) => !s.route.includes(-1));
  const lobby = rooms.findIndex((r) => r.key === 'reception');
  function begin(step: number, day: Day, rain: boolean, cast: Person[], last: number[], reserve?: Series) {
    if (lobby < 0 || cast.length < 12) return;
    const candidates = available.filter(
      (s) =>
        s.i < standalone.length &&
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
      if (p.next >= 0 || reserve?.lead === i || reserve?.peer === i) return [];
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
    const bond = cast[lead].friends.find((b) => b.peer === peer)?.strength ?? 0;
    const alternatives = available.filter(
      (s) =>
        s.i >= legacy.length &&
        !last.includes(s.i) &&
        s.route.every((j) => !rooms[j].outside) &&
        encounters[s.i - legacy.length].when(cast[lead], cast[peer], bond, rain),
    );
    const match = alternatives[(seed >>> 6) % alternatives.length];
    return { script: match && seed % 3 !== 0 ? match.i : script.i, lead, peer, start: step };
  }
  function play(ep: Episode, step: number) {
    if (!Number.isSafeInteger(ep.start) || ep.start > step || !Number.isSafeInteger(ep.script) || ep.script < 0)
      return;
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
  function chapter(step: number, pair: Pick<Episode, 'lead' | 'peer'>, previous?: Series, rain = false) {
    const day = dayNumber(step);
    if (previous && previous.day >= day) return;
    const next = previous && previous.chapter + 1 < serials[previous.serial].length;
    const serial = next ? previous.serial : previous ? (previous.serial + 1) % serials.length : 0;
    const index = next ? previous.chapter + 1 : 0;
    const route = serials[serial].map((script) => scripts.indexOf(script));
    if (!route.every((id) => available.some((s) => s.i === id))) return;
    const alternate = wetFinales[serial - 3];
    if (
      rain &&
      alternate &&
      index === route.length - 1 &&
      available.some((s) => s.i === scripts.indexOf(alternate))
    )
      route[index] = scripts.indexOf(alternate);
    const { lead, peer } = next ? previous : pair;
    const series = { lead, peer, chapter: index, serial, day };
    return { series, episode: { lead, peer, start: step, script: route[index] } };
  }
  return { begin, play, chapter };
}
