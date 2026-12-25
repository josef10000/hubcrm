import type { OfficeAgent } from './officeModel';

// Pick a subject already present in this shot, never infer a shared activity across rooms.
export function localMoment(cast: OfficeAgent[]) {
  const here = cast.filter((a) => !a.walking && a.status !== 'offline' && a.areaId);
  for (const activity of ['pool', 'meal'] as const) {
    const first = new Map<string, OfficeAgent>();
    for (const person of here) {
      if (person.activity !== activity) continue;
      const friend = first.get(person.areaId);
      if (friend)
        return {
          follow: friend.id,
          title: (activity === 'pool' ? 'Sinuca' : 'À mesa') + ' · ' + friend.name + ' e ' + person.name,
          weight: activity === 'pool' ? 6 : 4,
        };
      first.set(person.areaId, person);
    }
  }
  const coffee = here.find((a) => /caf[eé]/i.test(a.task));
  if (coffee) return { follow: coffee.id, title: 'Café · ' + coffee.name, weight: 2 };
}
