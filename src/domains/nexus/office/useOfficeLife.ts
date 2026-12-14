import { useEffect, useState } from "react";
import type { OfficeAgent, OfficeArea, OfficeProp } from "./officeModel";

export interface OfficeLifePose {
  x: number;
  y: number;
  moving: boolean;
  label: string;
  seated: boolean;
  social: boolean;
  partner?: string;
  facing?: "up" | "down" | "left" | "right";
  propId?: string;
}
const hash = (id: string) =>
  [...id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value));

/** Decorative presence only: never changes runtime status, tasks, or event history. */
export function useOfficeLife(
  agents: OfficeAgent[],
  areas: OfficeArea[],
  props: OfficeProp[],
  enabled: boolean,
) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [enabled]);
  return planOfficeLife(agents, areas, props, enabled, now);
}

export function planOfficeLife(
  agents: OfficeAgent[],
  areas: OfficeArea[],
  props: OfficeProp[],
  enabled: boolean,
  now: number,
) {
  const poses = new Map<string, OfficeLifePose>();
  const socialAgents = agents
    .filter(
      (agent) =>
        !agent.walking && (agent.status === "idle" || agent.status === "break"),
    )
    .sort((a, b) => a.id.localeCompare(b.id));
  const lounge = areas.find((room) => room.kind === "lounge");
  const nearLounge = (point: {x:number; y:number}) =>
    !!lounge && Math.abs(point.x - lounge.x) < 14 && Math.abs(point.y - lounge.y) < 18;
  const otherRooms = areas.filter(room => !nearLounge(room));
  const canChat = (a: OfficeAgent, b: OfficeAgent) => {
    const phase = Math.floor(now / 45000) % 3;
    return phase !== 2 && (phase === 1 || a.personality === "social" || b.personality === "social");
  };
  // Reserve the café before assigning independent breaks, regardless of agent order.
  let loungeVisitors = socialAgents.length >= 2 && canChat(socialAgents[0], socialAgents[1]) ? 2 : 0;
  const occupied = new Map<string, number>();
  for (const agent of [...agents].sort((a, b) => a.id.localeCompare(b.id))) {
    if (
      !enabled ||
      agent.status === "offline" ||
      agent.status === "blocked" ||
      agent.status === "review" ||
      agent.walking
    )
      continue;
    const seed = hash(agent.id);
    const period =
      (agent.personality === "active"
        ? 50000
        : agent.personality === "calm"
          ? 95000
          : 70000) +
      (seed % 17000);
    const cycle = Math.floor((now + (seed % period)) / period);
    const elapsed = (now + (seed % period)) % period;
    const home = areas.find((area) => area.id === agent.areaId) ??
      areas[0] ?? { x: 50, y: 55 };
    const station = props.find(
      (prop) =>
        !prop.hidden &&
        prop.agentId === agent.id &&
        prop.kind === "workstation",
    );
    // Active tasks retain their truthful badge while the character takes occasional walks.
    const atDesk =
      agent.status === "working" && (cycle % 3 !== 1 || elapsed > 30000);
    const socialIndex = socialAgents.findIndex((item) => item.id === agent.id);
    const partner =
      socialIndex >= 0
        ? socialAgents[socialIndex % 2 ? socialIndex - 1 : socialIndex + 1]
        : undefined;
    const social = Boolean(partner && canChat(agent, partner));
    const choices = props.filter(
      (prop) =>
        !prop.hidden &&
        (loungeVisitors < 2 || !nearLounge(prop)) &&
        [
          "coffee-table",
          "pool-table",
          "pouf",
          "sofa",
          "bookshelf",
          "kitchen-counter",
          "whiteboard",
          "chair",
          "elevator",
        ].includes(prop.kind) &&
        (occupied.get(prop.id) || 0) <
          (prop.kind === "pool-table" || prop.kind === "sofa" ? 2 : 1),
    );
    const furniture =
      !atDesk && !social && choices.length && cycle % 4 !== 0
        ? choices[(seed + cycle) % choices.length]
        : undefined;
    const slot = furniture ? (occupied.get(furniture.id) ?? 0) : 0;
    if (furniture) occupied.set(furniture.id, slot + 1);
    const rooms = loungeVisitors >= 2 && otherRooms.length ? otherRooms : areas;
    const area = rooms[(seed + cycle) % Math.max(rooms.length, 1)] ?? home;
    if (!social && !atDesk && nearLounge(furniture ?? area)) loungeVisitors++;
    const item = atDesk ? station : furniture;
    const kind = furniture?.kind;
    const seated =
      atDesk || kind === "pouf" || kind === "sofa" || kind === "chair";
    const rotation = item?.rotation ?? 0;
    const angle = (rotation * Math.PI) / 180;
    const side =
      kind === "pool-table"
        ? (slot ? 1 : -1) * (furniture!.size / 2 + 18)
        : kind === "sofa"
          ? (slot ? 1 : -1) * furniture!.size * 0.22
          : 0;
    const offset = kind === "pool-table" ? 0 : seated && !atDesk ? 32 : 38;
    const dx = side * Math.cos(angle) - offset * Math.sin(angle);
    const dy = side * Math.sin(angle) + offset * Math.cos(angle);
    const pair = Math.floor(socialIndex / 2);
    const socialRoom =
      pair === 0 && lounge ? lounge : (otherRooms[pair % otherRooms.length] ?? home);
    const x = item
      ? item.x + dx / 10
      : social
        ? socialRoom.x + (socialIndex % 2 ? 4 : -4)
        : (atDesk ? home.x : area.x) + ((seed % 3) - 1) * 7;
    const y = item
      ? item.y + dy / 6.4
      : social
        ? socialRoom.y + 10
        : (atDesk ? home.y : area.y) + 8;
    const facing = !item
      ? undefined
      : seated && !atDesk
        ? "down"
        : Math.abs(dx) > Math.abs(dy)
          ? dx > 0
            ? "left"
            : "right"
          : dy > 0
            ? "up"
            : "down";
    const label = atDesk
      ? station
        ? "Na estação"
        : "Lendo"
      : social
        ? "Conversando · ambiente"
        : kind === "coffee-table" || kind === "kitchen-counter"
          ? "Pausa para café"
          : kind === "pool-table"
            ? (Math.floor(now / 8000) + slot) % 2
              ? "Observando a jogada"
              : "Preparando a tacada"
            : seated
              ? "Descansando"
              : kind === "bookshelf"
                ? "Lendo"
                : kind === "whiteboard"
                  ? "No quadro de ideias"
                  : kind === "elevator"
                    ? "Aguardando elevador"
                    : "Passeando";
    poses.set(agent.id, {
      x: clamp(x, 9, 88),
      y: clamp(y, item ? 17 : 31, item ? 94 : 86),
      moving: !atDesk && elapsed < 6500,
      label,
      seated: seated && !!item,
      social,
      partner: social ? partner?.id : undefined,
      facing,
      propId: item?.id,
    });
  }
  return poses;
}
