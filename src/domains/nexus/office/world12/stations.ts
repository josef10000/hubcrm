import { fitFurniture } from '../furnitureLayout';
import { MAIN_FLOOR_ID, type OfficeAgent, type OfficeFloor } from '../officeModel';
import { reserveLobby } from '../phaser/liftTraffic';

// Fixed furniture coordinates survive shift changes and never refer to real users.
export function furnish(floor: OfficeFloor): OfficeFloor {
  if (floor.id !== MAIN_FLOOR_ID) return floor;
  const areas = reserveLobby(floor.areas);
  const desks = areas
    .filter((a) => a.kind === 'bay')
    .map((a) => ({
      id: 'tv-seat-' + a.id,
      name: a.name,
      kind: 'workstation' as const,
      workstationModel: a.id === 'development' ? ('dual-monitor' as const) : ('desktop' as const),
      x: a.x,
      y: a.y + 1,
      size: 94,
    }));
  return { ...floor, areas, props: fitFurniture(areas, [...(floor.props ?? []), ...desks]) };
}
export function shifts(
  floor: OfficeFloor | undefined,
  locals: OfficeAgent[],
  working: boolean,
  story?: { lead: string; peer: string; action: string },
) {
  const props = floor?.props ?? [];
  if (floor?.id !== MAIN_FLOOR_ID) return { props, agents: locals };
  const assigned = new Map<string, string>();
  const layout = props.map((p) => {
    if (p.kind !== 'workstation' || p.hidden) return p;
    const star = (a: OfficeAgent) => a.id === story?.lead || a.id === story?.peer;
    const seated = locals.find(
      (a) => p.id === 'tv-seat-' + a.areaId && (star(a) ? story?.action === 'work' : working),
    );
    if (!seated) return p;
    assigned.set(seated.id, p.name);
    return { ...p, agentId: seated.id };
  });
  return {
    props: layout,
    agents: locals.map((a) =>
      assigned.has(a.id) ? { ...a, status: 'working' as const, role: assigned.get(a.id)! } : a,
    ),
  };
}
