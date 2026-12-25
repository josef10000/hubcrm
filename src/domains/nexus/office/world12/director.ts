import { localMoment } from '../moments19';
import { currentCue, matchesCue } from './media16';
import type { Conditions } from '../phaser/sky';
import type { OfficeAgent, OfficeFloor } from '../officeModel';
import { outdoorKey } from '../outside45';

export const modes = {
  cinema: 'Cinema',
  city: 'Cidade',
  office: 'Office',
  work: 'Trabalho',
  relax: 'Passeio',
};
export type Mode = keyof typeof modes;
export type Shot = { id: string; title?: string; follow?: string; hold?: number; starts?: number };
type Spotlight = { title?: string; floorId: string; areaId: string; starts?: number; until?: number };
const competition = new Set(['game', 'bowling', 'courts', 'arena', 'sport', 'arcade']);
export function interest(key: string, visitors: OfficeAgent[]) {
  let score = 0;
  const areas = new Set<string | undefined>();
  let paired = false;
  for (const visitor of visitors) {
    if (areas.has(visitor.areaId)) paired = true;
    areas.add(visitor.areaId);
    if (visitor.walking || visitor.status === 'working') score = Math.max(score, 1);
    if (visitor.activity === 'pool') score = Math.max(score, 3);
  }
  return score + (paired ? (competition.has(key) ? 5 : 2) : 0);
}
export function choose(
  mode: Mode,
  index: number,
  floors: OfficeFloor[],
  agents: OfficeAgent[],
  recent: string[],
  event?: Spotlight,
  weather?: Conditions | null,
  now = Date.now(),
): Shot {
  // Cut only at a normal edit point. A weather refresh never interrupts a story or the fixed view.
  if (mode === 'cinema' && index % 7 === 3 && weather && Math.abs(now - weather.updated) < 1800000) {
    const title = weather.storm
      ? 'Trovoada em Carapicuíba'
      : Math.abs(now - weather.sunset) < 600000
        ? 'Pôr do sol em Carapicuíba'
        : Math.abs(now - weather.sunrise) < 600000
          ? 'Amanhecer em Carapicuíba'
          : undefined;
    if (title) return { id: 'city', title };
  }
  if (mode === 'city' || (mode === 'cinema' && index % 7 === 0)) return { id: 'city' };
  // Build the cast index once per cut. Prefer a reunion over an empty establishing shot.
  const cast = new Map<string, OfficeAgent[]>();
  for (const person of agents) {
    const list = cast.get(person.floorId);
    if (list) list.push(person);
    else cast.set(person.floorId, [person]);
  }
  const cue = currentCue();
  const candidates = floors.flatMap((f) => {
    const visitors = cast.get(f.id) ?? [];
    if (!visitors.length) return [];
    const outside = !!outdoorKey(f.areas);
    const key = f.areas[0]?.id ?? '';
    const job =
      /^(club-(warehouse|newsroom|robotics|innovation|atelier|photo|workshop|auditorium|servers)|campus-reception|life-studio)-/.test(
        key,
      ) ||
      (!/^(club|campus|life)-/.test(key) &&
        f.areas.some((a) => ['bay', 'private-office', 'team-office', 'meeting'].includes(a.kind ?? '')));
    if ((mode === 'office' && outside) || (mode === 'work' && !job) || (mode === 'relax' && job)) return [];
    const featured = event?.floorId === f.id && visitors.find((v) => v.areaId === event.areaId);
    const reunion =
      mode === 'cinema' &&
      visitors.find((a) =>
        visitors.some((b) => b !== a && b.areaId === a.areaId && a.update === 'Com ' + b.name),
      );
    const past = recent.indexOf(f.id);
    const stage = key.split('-')[1] ?? '';
    const moment = mode === 'cinema' || mode === 'relax' ? localMoment(visitors) : undefined;
    const attention = interest(stage, visitors) + (moment?.weight ?? 0);
    const arriving = !!event?.starts && event.starts > now;
    const hold =
      featured && event?.until
        ? Math.max(8000, Math.min(arriving ? 46000 : 36000, event.until - now))
        : attention >= 5
          ? 32000
          : undefined;
    const score =
      // Visit even quiet rooms before cycling back to a busy one.
      (past >= 0 ? past - floors.length - 60 : 0) +
      (index % 7 === 1 && f.id.startsWith('world12-') ? 6 : 0) +
      (mode === 'cinema' && matchesCue(cue, key.split('-')[1]) ? 8 : 0) +
      (featured ? 24 : reunion ? 4 : 0) +
      attention +
      Math.min(3, visitors.length) * 0.7 +
      Math.random() * 4;
    return [
      {
        score,
        id: f.id,
        hold,
        starts: featured ? event?.starts : undefined,
        title: featured ? event?.title : reunion ? reunion.name + ' · ' + reunion.update : moment?.title,
        follow: featured
          ? featured.id
          : reunion
            ? reunion.id
            : moment
              ? moment.follow
              : attention >= 5 || index % 3 === 2
                ? (visitors.find((v) => v.activity === 'pool') ?? visitors[0]).id
                : undefined,
      },
    ];
  });
  return candidates.sort((a, b) => b.score - a.score)[0] ?? { id: 'city' };
}
