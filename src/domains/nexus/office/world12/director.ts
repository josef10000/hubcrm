import type { OfficeAgent, OfficeFloor } from '../officeModel';
import { outdoorKey } from '../outside45';

export const modes = {
  cinema: 'Cinema',
  city: 'Cidade',
  office: 'Office',
  tower: 'Torre',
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
): Shot {
  if (mode === 'city' || (mode === 'cinema' && index % 7 === 0)) return { id: 'city' };
  if (mode === 'tower' || (mode === 'cinema' && index % 7 === 3)) return { id: 'tower' };
  const candidates = floors.flatMap((f) => {
    const visitors = agents.filter((a) => a.floorId === f.id);
    if (!visitors.length) return [];
    const outside = !!outdoorKey(f.areas);
    const key = f.areas[0]?.id ?? '';
    const job =
      /^(club-(warehouse|newsroom|innovation|atelier|servers)|campus-reception|life-studio)-/.test(key) ||
      (!/^(club|campus|life)-/.test(key) &&
        f.areas.some((a) => ['bay', 'private-office', 'team-office', 'meeting'].includes(a.kind ?? '')));
    if ((mode === 'office' && outside) || (mode === 'work' && !job) || (mode === 'relax' && job)) return [];
    const featured = event?.floorId === f.id && visitors.find((v) => v.areaId === event.areaId);
    const past = recent.indexOf(f.id);
    const score =
      // Visit even quiet rooms before cycling back to a busy one.
      (past >= 0 ? past - floors.length - 20 : 0) +
      (index % 7 === 1 && f.id.startsWith('world12-') ? 6 : 0) +
      (featured ? 14 : 0) +
      Math.min(3, visitors.length) * 0.7 +
      Math.random() * 4;
    return [
      {
        score,
        id: f.id,
        title: featured ? event?.title : undefined,
        follow: featured ? featured.id : index % 3 === 2 ? visitors[0].id : undefined,
      },
    ];
  });
  return candidates.sort((a, b) => b.score - a.score)[0] ?? { id: 'tower' };
}
