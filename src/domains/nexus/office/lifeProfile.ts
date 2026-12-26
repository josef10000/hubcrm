import type { OfficeAgent } from './officeModel';

const snacks = ['Hambúrguer', 'Café', 'Sorvete'] as const;
export const circles = {
  library: 'Clube de leitura',
  music: 'Grupo de música',
  game: 'Turma dos jogos',
  garden: 'Grupo de jardinagem',
  cinema: 'Cineclube',
} as const;

// Recompute from the immutable ID. Renames, appearance edits, roster order and
// reconnects do not require a profile migration or any shared storage.
export function lifeSeed(id: string) {
  return [...id].reduce((sum, char) => (sum * 31 + char.codePointAt(0)!) >>> 0, 7);
}

export function lifeProfile(agent: OfficeAgent) {
  const seed = lifeSeed(agent.id);
  // Spread consecutive IDs across the different traits, including short IDs.
  const mixed = Math.imul(seed, 0x9e3779b1) >>> 0;
  const pick = <T,>(items: readonly T[], shift: number) => items[(mixed >>> shift) % items.length];
  const truck = pick([0, 1, 2] as const, 20);
  const circle = pick(['library', 'music', 'game', 'garden', 'cinema'] as const, 10);
  return {
    truck, circle,
    rhythm: pick(['early','day','evening'] as const, 23),
    interest: pick(['aquarium','photo','workshop','courts','auditorium','railway','sushi','planetarium','robotics','atelier','greenhouse','sauna','konbini'] as const, 5),
    temperament: pick(['curious','methodical','competitive','reserved'] as const, 18),
    food: snacks[truck],
    sport: pick(['gym', 'sport', 'track', 'bowling', 'pool'] as const, 14),
    reading: pick(['Ficção', 'Biografias', 'Ciência', 'Poesia', 'História'] as const, 26),
    favorite: pick(['terrace', 'museum', 'lake', 'zen', 'pets', 'library', 'cafe', 'observatory'] as const, 3),
    breakDelay: (seed % 5) * 5,
    pace: agent.pace ?? (['normal', 'slow', 'fast'] as const)[seed % 3],
    gesture: agent.appearance?.gesture ?? pick(['normal', 'subtle', 'lively'] as const, 7),
    topStyle: agent.appearance?.topStyle ?? pick(['hoodie', 'polo', 'jacket', 'tshirt', 'sweater'] as const, 17),
  };
}

export type LifeProfile = ReturnType<typeof lifeProfile>;

export function affinity(a: LifeProfile, b: LifeProfile) {
  return Number(a.circle === b.circle) * 4 + Number(a.sport === b.sport) * 2 +
    Number(a.reading === b.reading) + Number(a.food === b.food) + Number(a.favorite === b.favorite);
}
export const clubSchedule = {library:1, music:2, game:3, garden:4, cinema:5} as const;
