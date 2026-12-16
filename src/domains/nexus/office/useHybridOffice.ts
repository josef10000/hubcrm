import { useEffect, useMemo, useState } from 'react';
import type { OfficeAgent, OfficeFloor } from './officeModel';

type Pause = { floor: string; area: string; since: number };
type Clock = { now: number; pauses: Map<string, Pause> };

function available(agent: OfficeAgent) {
  return !agent.walking && (agent.status === 'idle' || agent.status === 'break');
}

// Heartbeats refresh the task data, but must not restart a free agent's clock.
export function advanceClock(previous: Clock, agents: OfficeAgent[], now: number): Clock {
  const pauses = new Map<string, Pause>();
  for (const agent of agents) {
    if (!available(agent)) continue;
    const pause = previous.pauses.get(agent.id);
    pauses.set(agent.id, pause?.floor === agent.floorId && pause.area === agent.areaId
      ? pause : { floor: agent.floorId, area: agent.areaId, since: now });
  }
  return { now, pauses };
}

function phase(id: string) {
  let seed = 0;
  for (const char of id) seed = (seed * 31 + char.charCodeAt(0)) >>> 0;
  return seed;
}

// Project only the location used by Phaser. Operational fields belong to the gateway.
export function hybridAgent(agent: OfficeAgent, floors: OfficeFloor[], clock: Clock): OfficeAgent {
  const pause = clock.pauses.get(agent.id);
  if (!available(agent) || !pause || pause.floor !== agent.floorId || pause.area !== agent.areaId) return agent;
  const home = floors.find(f => f.id === agent.floorId);
  if (!home || home.areas.some(a => a.openPlan)) return agent;
  const seed = phase(agent.id);
  const cycle = 110000 + seed % 20000;
  const elapsed = clock.now - pause.since;
  const quiet = (agent.personality === 'calm' ? 42000 : 20000) + seed % 12000;
  if (elapsed % cycle < quiet) return agent;
  const destinations = floors.filter(f => f.operationId === home.operationId && f.areas.some(a => a.openPlan)
    && f.props?.some(p => !p.hidden && p.kind !== 'stairs' && p.kind !== 'elevator'));
  if (!destinations.length) return agent;
  const preferred = agent.personality === 'active' ? destinations.findIndex(f => f.areas.some(a => a.kind === 'gym')) : -1;
  const floor = destinations[((preferred < 0 ? seed : preferred) + Math.floor(elapsed / cycle)) % destinations.length];
  const area = floor.areas.find(a => a.kind === 'shop') ?? floor.areas[0];
  return { ...agent, floorId: floor.id, areaId: area.id, activity: area.kind === 'shop' ? 'meal' : undefined };
}

export function useHybridOffice(agents: OfficeAgent[], floors: OfficeFloor[]) {
  const [clock, setClock] = useState<Clock>({ now: 0, pauses: new Map() });
  useEffect(() => {
    const sync = () => {
      const now = Date.now();
      setClock(previous => advanceClock(previous, agents, now));
    };
    sync();
    if (!agents.some(available)) return;
    const timer = window.setInterval(() => { if (!document.hidden) sync(); }, 5000);
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [agents]);
  return useMemo(() => agents.map(agent => hybridAgent(agent, floors, clock)), [agents, floors, clock]);
}
