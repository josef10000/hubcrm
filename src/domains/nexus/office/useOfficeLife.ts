import { useEffect, useState } from 'react';
import type { OfficeAgent, OfficeArea, OfficeProp } from './officeModel';

export interface OfficeLifePose { x: number; y: number; moving: boolean; label: string; seated: boolean; social: boolean }
const hash = (id: string) => [...id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Decorative presence only: never changes runtime status, tasks, or event history. */
export function useOfficeLife(agents: OfficeAgent[], areas: OfficeArea[], props: OfficeProp[], enabled: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return;
    const timer = window.setInterval(() => { if (!document.hidden) setNow(Date.now()); }, 1000);
    return () => window.clearInterval(timer);
  }, [enabled]);
  return planOfficeLife(agents, areas, props, enabled, now);
}

export function planOfficeLife(agents: OfficeAgent[], areas: OfficeArea[], props: OfficeProp[], enabled: boolean, now: number) {
  const poses = new Map<string, OfficeLifePose>();
  const socialAgents = agents.filter(agent => agent.status === 'idle' || agent.status === 'break').sort((a, b) => a.id.localeCompare(b.id));
  const occupied = new Map<string, number>();
  for (const agent of [...agents].sort((a, b) => a.id.localeCompare(b.id))) {
    if (!enabled || agent.status === 'offline' || agent.status === 'blocked' || agent.status === 'review' || agent.walking) continue;
    const seed = hash(agent.id);
    const period = (agent.personality === 'active' ? 50000 : agent.personality === 'calm' ? 95000 : 70000) + seed % 17000;
    const cycle = Math.floor((now + seed % period) / period);
    const elapsed = (now + seed % period) % period;
    const home = areas.find(area => area.id === agent.areaId) ?? areas[0] ?? { x: 50, y: 55 };
    const station = props.find(prop => prop.agentId === agent.id && prop.kind === 'workstation');
    // Active tasks retain their truthful badge while the character takes occasional walks.
    const atDesk = agent.status === 'working' && cycle % 3 !== 1;
    const socialIndex = socialAgents.findIndex(item => item.id === agent.id);
    const partner = socialIndex >= 0 ? socialAgents[socialIndex % 2 ? socialIndex - 1 : socialIndex + 1] : undefined;
    const social = Boolean(partner && (partner.personality === 'social' || agent.personality === 'social' || Math.floor(now / 45000) % 3 === 1));
    const preferred = ['coffee-table', 'pool-table', 'pouf', 'bookshelf', 'kitchen-counter', 'whiteboard'][(seed + cycle) % 6];
    const furniture = props.find(prop => !prop.hidden && prop.kind === preferred && (occupied.get(prop.id) || 0) < (prop.kind === 'pool-table' ? 2 : 1));
    if (furniture && !atDesk && !social) occupied.set(furniture.id, (occupied.get(furniture.id) || 0) + 1);
    const area = areas[(seed + cycle) % Math.max(areas.length, 1)] ?? home;
    let x = atDesk ? station?.x ?? home.x : social ? 43 + (socialIndex % 2) * 10 : furniture?.x ?? area.x;
    let y = atDesk ? (station?.y ?? home.y) + 5 : social ? 65 + Math.floor(socialIndex / 2) * 9 : (furniture?.y ?? area.y) + 9;
    if (!atDesk && !social) {
      x += furniture?.kind === 'pool-table' ? ((occupied.get(furniture.id) || 1) === 1 ? -8 : 8) : (seed % 3 - 1) * 7;
      // Pick an unoccupied standing spot around furniture instead of standing inside it.
      for (let attempt = 0; attempt < 8 && props.some(prop => Math.abs(prop.x - x) < 5 && Math.abs(prop.y - y) < 6); attempt++) {
        x += attempt % 2 ? -9 : 7; y += 3;
      }
    }
    const waitingForShot = furniture?.kind === 'pool-table' && ((Math.floor(now / 8000) + (occupied.get(furniture.id) ?? 1)) % 2 === 0);
    const label = atDesk ? 'Na estação' : social ? 'Conversando · ambiente' : preferred === 'coffee-table' || preferred === 'kitchen-counter' ? (elapsed < 13000 ? 'Preparando café' : 'Tomando café') : preferred === 'pool-table' ? (waitingForShot ? 'Observando a jogada' : 'Preparando a tacada') : preferred === 'pouf' ? 'Descansando' : preferred === 'bookshelf' ? 'Lendo' : preferred === 'whiteboard' ? 'No quadro de ideias' : 'Passeando';
    poses.set(agent.id, { x: clamp(x, 9, 88), y: clamp(y, 31, 86), moving: !atDesk && elapsed < 6500, label: !atDesk && !social && !furniture ? 'Passeando' : label, seated: atDesk || preferred === 'pouf' && Boolean(furniture) && !social, social });
  }
  return poses;
}
