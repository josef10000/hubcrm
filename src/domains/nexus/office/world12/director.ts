import {currentCue,matchesCue} from './media16';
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
export type Shot = { id: string; title?: string; follow?: string };
export function choose(
  mode: Mode,
  index: number,
  floors: OfficeFloor[],
  agents: OfficeAgent[],
  recent: string[],
  event?: { title?: string; floorId: string; areaId: string },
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
  const cue=currentCue();
  const candidates = floors.flatMap((f) => {
    const visitors = cast.get(f.id) ?? [];
    if (!visitors.length) return [];
    const outside = !!outdoorKey(f.areas);
    const key = f.areas[0]?.id ?? '';
    const job =
      /^(club-(warehouse|newsroom|innovation|atelier|photo|workshop|auditorium|servers)|campus-reception|life-studio)-/.test(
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
    const score =
      // Visit even quiet rooms before cycling back to a busy one.
      (past >= 0 ? past - floors.length - 20 : 0) +
      (index % 7 === 1 && f.id.startsWith('world12-') ? 6 : 0) +
      (mode==='cinema' && matchesCue(cue,key.split('-')[1]) ? 8 : 0)+
      (featured ? 14 : reunion ? 4 : 0) +
      Math.min(3, visitors.length) * 0.7 +
      Math.random() * 4;
    return [
      {
        score,
        id: f.id,
        title: featured ? event?.title : reunion ? reunion.name + ' · ' + reunion.update : undefined,
        follow: featured ? featured.id : reunion ? reunion.id : index % 3 === 2 ? visitors[0].id : undefined,
      },
    ];
  });
  return candidates.sort((a, b) => b.score - a.score)[0] ?? { id: 'city' };
}
